'use client';
import {
  createContext,
  useCallback,
  useContext,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import type { AgentExecution, AgentPolicy, AgentProposal, AgentScope, InteractionSnapshot } from '@fluidshift/contracts/runtime';
import type { FluidRuntime } from '@fluidshift/core';
import type { FluidAgentBridge } from '@fluidshift/core/agent-tools';
import type { ContextualBanditGate, GateDecision } from '@fluidshift/intelligence/bandit';
import type { IntentCandidate, IntentSignalEngine, SignalObservationInput } from '@fluidshift/intelligence/signals';

export interface IntentBridgeStep {
  readonly componentId: string;
  readonly actionId: string;
  readonly parameters: Record<string, unknown>;
  readonly kind?: 'local' | 'external';
}

export interface FluidIntentCue {
  readonly candidate: IntentCandidate;
  readonly gate: GateDecision;
  readonly proposal: AgentProposal | null;
  readonly alternatives?: readonly IntentCandidate[];
}

export interface UseFluidIntentEngineOptions {
  readonly runtime: FluidRuntime;
  readonly engine: IntentSignalEngine;
  readonly bandit: ContextualBanditGate;
  readonly bridge?: FluidAgentBridge;
  readonly scope?: AgentScope;
  readonly getPolicy?: () => AgentPolicy | null;
  readonly mapCandidateToStep?: (candidate: IntentCandidate) => IntentBridgeStep | null;
  readonly onPrewarm?: (candidate: IntentCandidate) => void;
  readonly undoWindowMs?: number;
  readonly proposalTtlMs?: number;
  readonly now?: () => number;
}

export interface FluidIntentController {
  readonly cue: FluidIntentCue | null;
  readonly lastDecision: GateDecision | null;
  readonly userActive: boolean;
  readonly observe: (event: SignalObservationInput) => Promise<GateDecision | null>;
  readonly submitCommandCandidate: (
    candidate: IntentCandidate,
    alternatives?: readonly IntentCandidate[],
  ) => Promise<GateDecision>;
  readonly acceptCue: () => Promise<AgentExecution | AgentProposal | null>;
  readonly dismissCue: () => void;
  readonly notifyUndo: () => boolean;
  readonly resetIntelligence: () => void;
}

export function isHostUserActive(interaction: InteractionSnapshot): boolean {
  return Boolean(interaction.focusedId || interaction.composingId || interaction.pressedId);
}

function isActionAutoAllowed(policy: AgentPolicy | null, step: IntentBridgeStep | null): boolean {
  if (!policy || !step || step.kind === 'external') return false;
  return policy.autoActions.some(
    ref => ref.componentId === step.componentId && ref.actionId === step.actionId,
  );
}

/**
 * Connects Tier 0 behavioral/kinematic signals + Tier 1 Contextual Bandit gate
 * directly to FluidRuntime and FluidAgentBridge with zero WebGPU dependencies.
 *
 * Guarantees:
 * - Active input/focus/IME (`isHostUserActive`) hard-blocks any visible cue or bridge proposal.
 * - Implicit `propose` decisions always respect `controlMode` (`manual` blocks, `hybrid` awaits human approval).
 * - Tracks a post-acceptance undo window (default 10s) to strongly penalize unwanted interventions.
 */
export function useFluidIntentEngine(options: UseFluidIntentEngineOptions): FluidIntentController {
  const {
    runtime,
    engine,
    bandit,
    bridge,
    scope,
    getPolicy,
    mapCandidateToStep,
    onPrewarm,
    undoWindowMs = 10_000,
    proposalTtlMs = 30_000,
    now = Date.now,
  } = options;

  const interaction = useSyncExternalStore(
    runtime.subscribeInteraction,
    runtime.getInteraction,
    runtime.getInteraction,
  );
  const userActive = isHostUserActive(interaction);

  const [cue, setCue] = useState<FluidIntentCue | null>(null);
  const [lastDecision, setLastDecision] = useState<GateDecision | null>(null);
  const reqCounter = useRef(0);
  const lastAccepted = useRef<{ contextKey: string; at: number } | null>(null);

  const proposeViaBridge = useCallback(
    async (candidate: IntentCandidate, step: IntentBridgeStep): Promise<AgentProposal | AgentExecution | null> => {
      if (!bridge || !scope || !getPolicy) return null;
      const policy = getPolicy();
      if (!policy) return null;
      const snapshot = runtime.getSnapshot();
      const result = await bridge.propose({
        schemaVersion: 1,
        id: `intent-prop-${++reqCounter.current}`,
        scope,
        snapshotRevision: snapshot.revision,
        policyVersion: policy.version,
        expiresAt: now() + proposalTtlMs,
        mode: step.kind === 'external' ? 'ordered' : 'atomic-local',
        steps: [{ componentId: step.componentId, actionId: step.actionId, parameters: step.parameters }],
      });
      return result;
    },
    [bridge, scope, getPolicy, runtime, now, proposalTtlMs],
  );

  const evaluateCandidate = useCallback(
    async (
      candidate: IntentCandidate,
      explicitUserSubmit: boolean,
      alternatives?: readonly IntentCandidate[],
    ): Promise<GateDecision> => {
      const snapshot = runtime.getSnapshot();
      const liveInteraction = runtime.getInteraction();
      const activeInput = isHostUserActive(liveInteraction);
      const step = mapCandidateToStep ? mapCandidateToStep(candidate) : null;
      const policy = getPolicy ? getPolicy() : null;
      const allowAuto = isActionAutoAllowed(policy, step);
      const at = explicitUserSubmit ? now() : candidate.at;

      const gate = bandit.decide(candidate, {
        at,
        controlMode: snapshot.mode,
        userActive: activeInput,
        allowAuto,
        explicitUserSubmit,
      });
      setLastDecision(gate);

      if (gate.decision === 'abstain') {
        setCue(null);
        return gate;
      }

      if (gate.decision === 'prewarm') {
        onPrewarm?.(candidate);
        return gate;
      }

      if (gate.decision === 'ambient' || gate.decision === 'disambiguate') {
        setCue({ candidate, gate, proposal: null, alternatives });
        return gate;
      }

      // Hard defense-in-depth: never call bridge while an implicit signal sees active user input or manual mode.
      if ((!explicitUserSubmit && activeInput) || snapshot.mode === 'manual' || !step || !bridge) {
        setCue({ candidate, gate, proposal: null, alternatives });
        return gate;
      }

      try {
        const outcome = await proposeViaBridge(candidate, step);
        if (outcome && 'requestId' in outcome && outcome.status === 'pending') {
          setCue({ candidate, gate, proposal: outcome, alternatives });
        } else if (outcome && 'status' in outcome && outcome.status === 'succeeded') {
          lastAccepted.current = { contextKey: candidate.contextKey, at: now() };
          setCue(null);
        } else {
          setCue({ candidate, gate, proposal: null, alternatives });
        }
      } catch {
        // Fail closed: policy/revision/active-input rejections from FluidAgentBridge never throw uncaught errors.
        setCue(null);
      }

      return gate;
    },
    [runtime, mapCandidateToStep, getPolicy, now, bandit, onPrewarm, bridge, proposeViaBridge],
  );

  const observe = useCallback(
    async (event: SignalObservationInput): Promise<GateDecision | null> => {
      const candidates = engine.observe(event);
      const top = candidates[0];
      if (!top) return null;
      return evaluateCandidate(top, false, candidates.slice(1, 3));
    },
    [engine, evaluateCandidate],
  );

  const submitCommandCandidate = useCallback(
    async (candidate: IntentCandidate, alternatives?: readonly IntentCandidate[]): Promise<GateDecision> =>
      evaluateCandidate(candidate, true, alternatives),
    [evaluateCandidate],
  );

  const acceptCue = useCallback(async (): Promise<AgentExecution | AgentProposal | null> => {
    if (!cue) return null;
    const timestamp = now();
    if (cue.proposal && bridge) {
      bridge.approve(cue.proposal.requestId);
      const execution = await bridge.executeApproved(cue.proposal.requestId);
      bandit.recordFeedback(cue.candidate.contextKey, 'accepted', timestamp);
      lastAccepted.current = { contextKey: cue.candidate.contextKey, at: timestamp };
      setCue(null);
      return execution;
    }

    const step = mapCandidateToStep ? mapCandidateToStep(cue.candidate) : null;
    if (step && bridge) {
      const result = await proposeViaBridge(cue.candidate, step);
      if (result && 'requestId' in result && result.status === 'pending') {
        bridge.approve(result.requestId);
        const execution = await bridge.executeApproved(result.requestId);
        bandit.recordFeedback(cue.candidate.contextKey, 'accepted', timestamp);
        lastAccepted.current = { contextKey: cue.candidate.contextKey, at: timestamp };
        setCue(null);
        return execution;
      }
      bandit.recordFeedback(cue.candidate.contextKey, 'accepted', timestamp);
      lastAccepted.current = { contextKey: cue.candidate.contextKey, at: timestamp };
      setCue(null);
      return result;
    }

    bandit.recordFeedback(cue.candidate.contextKey, 'accepted', timestamp);
    lastAccepted.current = { contextKey: cue.candidate.contextKey, at: timestamp };
    setCue(null);
    return null;
  }, [cue, now, bridge, bandit, mapCandidateToStep, proposeViaBridge]);

  const dismissCue = useCallback(() => {
    if (!cue) return;
    if (cue.proposal && bridge) {
      try {
        bridge.reject(cue.proposal.requestId);
      } catch {
        // Proposal may already be expired/settled.
      }
    }
    bandit.recordFeedback(cue.candidate.contextKey, 'dismissed', now());
    setCue(null);
  }, [cue, bridge, bandit, now]);

  const notifyUndo = useCallback((): boolean => {
    const recent = lastAccepted.current;
    if (!recent) return false;
    const timestamp = now();
    if (timestamp - recent.at <= undoWindowMs) {
      bandit.recordFeedback(recent.contextKey, 'reverted', timestamp);
      lastAccepted.current = null;
      return true;
    }
    return false;
  }, [now, undoWindowMs, bandit]);

  const resetIntelligence = useCallback(() => {
    engine.reset();
    bandit.clearState();
    lastAccepted.current = null;
    setCue(null);
    setLastDecision(null);
  }, [engine, bandit]);

  return {
    cue,
    lastDecision,
    userActive,
    observe,
    submitCommandCandidate,
    acceptCue,
    dismissCue,
    notifyUndo,
    resetIntelligence,
  };
}

const IntentContext = createContext<FluidIntentController | null>(null);

export function FluidIntentProvider({
  controller,
  children,
}: {
  controller: FluidIntentController;
  children: ReactNode;
}) {
  return <IntentContext.Provider value={controller}>{children}</IntentContext.Provider>;
}

export function useFluidProactiveCue(): FluidIntentController {
  const ctx = useContext(IntentContext);
  if (!ctx) throw new Error('useFluidProactiveCue requires FluidIntentProvider');
  return ctx;
}
