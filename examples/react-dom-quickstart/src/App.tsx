import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { z } from 'zod';
import { defineFlow, type AgentPolicy, type AgentProposal } from '@fluidshift/contracts/runtime';
import { createFluidAgentBridge, createFluidRuntime, defineAgentLocalAction } from '@fluidshift/core';
import { exportAgentToolDefinitions } from '@fluidshift/core/agent-tools';
import { registerFluidWebMcpTools } from '@fluidshift/core/webmcp';
import { createContextualBanditGate, createLocalIntentGateStorage } from '@fluidshift/intelligence/bandit';
import { createLexicalToolRouter, routeMatchToIntentCandidate } from '@fluidshift/intelligence/semantic';
import { createComparisonDetector, createIntentSignalEngine } from '@fluidshift/intelligence/signals';
import { FluidDomProvider, useFluidDom, useFluidDomInputGuard } from '@fluidshift/react/dom';
import { useFluidIntentEngine } from '@fluidshift/react/intent';

const catalogFlow = defineFlow({
  id: 'laptop-catalog',
  name: 'Laptop Catalog',
  initial: 'browse',
  fields: [
    { id: 'notes', type: 'text', initial: '', sensitive: true },
    { id: 'compareIds', type: 'keys', initial: [] },
  ],
  collections: [
    {
      id: 'models',
      field: 'compareIds',
      items: [
        { id: 'air-14', label: 'Air 14' },
        { id: 'pro-16', label: 'Pro 16' },
      ],
    },
  ],
  states: {
    browse: {
      label: 'Browse',
      nodes: [],
      on: {
        'view.compare': { target: 'compare', reversible: true, aiAllowed: true, duration: 300 },
      },
    },
    compare: {
      label: 'Compare',
      nodes: [],
      on: {
        'view.browse': { target: 'browse', reversible: true, aiAllowed: true, duration: 300 },
      },
    },
  },
});

const openCompareAction = defineAgentLocalAction({
  id: 'open-compare',
  componentId: 'catalog',
  description: 'Compare laptop models Air 14 and Pro 16 side by side.',
  parameters: z.strictObject({ ids: z.array(z.enum(['air-14', 'pro-16'])).min(2).max(2) }),
  commands: ({ ids }) => [
    { type: 'collection', collectionId: 'models', keys: ids },
    { type: 'event', eventType: 'view.compare', payload: {} },
  ],
});

const backToBrowseAction = defineAgentLocalAction({
  id: 'back-to-browse',
  componentId: 'catalog',
  description: 'Return to browse view and reset comparison layout.',
  parameters: z.strictObject({}),
  commands: () => [{ type: 'event', eventType: 'view.browse', payload: {} }],
});

function CatalogView() {
  const { runtime, snapshot, interaction, transition, send } = useFluidDom();
  const noteGuard = useFluidDomInputGuard('private-note');
  const [proposal, setProposal] = useState<AgentProposal | null>(null);
  const [commandQuery, setCommandQuery] = useState('');
  const [webMcpStatus, setWebMcpStatus] = useState('checking…');
  const [status, setStatus] = useState('Ready — zero WebGPU, zero API keys, local Intent Engine + AgentBridge.');

  const policy = useMemo<AgentPolicy>(() => ({
    version: 'policy-v1',
    read: { state: true, fields: ['compareIds'], components: [], queries: [] },
    actions: [
      { componentId: 'catalog', actionId: 'open-compare' },
      { componentId: 'catalog', actionId: 'back-to-browse' },
    ],
    autoActions: [{ componentId: 'catalog', actionId: 'open-compare' }],
  }), []);

  const scope = useMemo(() => ({ projectId: 'quickstart', flowId: catalogFlow.id }), []);
  const actions = useMemo(() => [openCompareAction, backToBrowseAction] as const, []);

  const bridge = useMemo(
    () => createFluidAgentBridge({
      runtime,
      scope,
      principalId: 'demo-user',
      getPolicy: () => policy,
      actions,
    }),
    [runtime, scope, policy, actions],
  );
  useEffect(() => () => bridge.dispose(), [bridge]);

  // Progressive W3C WebMCP (`document.modelContext.registerTool`) integration
  useEffect(() => {
    let active = true;
    let disposeHandle = () => {};
    void registerFluidWebMcpTools({
      runtime,
      bridge,
      scope,
      getPolicy: () => policy,
      actions,
    }).then(handle => {
      if (!active) {
        handle.dispose();
        return;
      }
      disposeHandle = () => handle.dispose();
      setWebMcpStatus(
        handle.supported
          ? `active (${handle.registeredTools.length} tools registered)`
          : 'inactive (browser has no document.modelContext)',
      );
    });
    return () => {
      active = false;
      disposeHandle();
    };
  }, [runtime, bridge, scope, policy, actions]);

  // Tier 0 Behavioral Signals + Tier 1 Contextual Bandit Gate
  const signalEngine = useMemo(
    () => createIntentSignalEngine({ detectors: [createComparisonDetector(['air-14', 'pro-16'])] }),
    [],
  );
  const bandit = useMemo(
    () => createContextualBanditGate({ strategy: 'ucb', storage: createLocalIntentGateStorage() }),
    [],
  );

  // Tier 2a Zero-dependency local bilingual semantic router over policy-allowed tools
  const tools = useMemo(
    () => exportAgentToolDefinitions({ runtime, bridge, scope, getPolicy: () => policy, actions }),
    [runtime, bridge, scope, policy, actions],
  );
  const semanticRouter = useMemo(() => createLexicalToolRouter(tools), [tools]);

  const intent = useFluidIntentEngine({
    runtime,
    bridge,
    scope,
    getPolicy: () => policy,
    engine: signalEngine,
    bandit,
    onPrewarm: candidate => setStatus(`Silent prewarm (zero disruption): ${candidate.intent}`),
    mapCandidateToStep: candidate => {
      if (candidate.intent === 'compare' || candidate.intent === 'command:fluid_action_catalog_open-compare') {
        return { componentId: 'catalog', actionId: 'open-compare', parameters: { ids: ['air-14', 'pro-16'] } };
      }
      if (candidate.intent === 'command:fluid_action_catalog_back-to-browse') {
        return { componentId: 'catalog', actionId: 'back-to-browse', parameters: {} };
      }
      return null;
    },
  });

  async function inspectModel(modelId: 'air-14' | 'pro-16') {
    const decision = await intent.observe({
      kind: 'detail.open',
      targetId: modelId,
      surfaceState: snapshot.state,
      at: Date.now(),
    });
    setStatus(
      decision
        ? `Inspected ${modelId} -> Bandit gate: ${decision.decision} (${decision.reason}, p=${decision.posteriorMean.toFixed(2)})`
        : `Inspected ${modelId} (observing interaction pattern…)`,
    );
  }

  async function handleCommandSubmit(event: FormEvent) {
    event.preventDefault();
    const routed = semanticRouter.route(commandQuery);
    if (!routed.top) {
      setStatus(`No policy-allowed tool matched "${commandQuery}".`);
      return;
    }
    const candidate = routeMatchToIntentCandidate(routed.top, Date.now(), snapshot.state);
    const gate = await intent.submitCommandCandidate(candidate);
    setStatus(
      `Local semantic router (${routed.latencyMs.toFixed(1)}ms) -> ${routed.top.tool.name} (${gate.decision})`,
    );
    setCommandQuery('');
  }

  async function triggerAgentProposal() {
    try {
      const result = await bridge.propose({
        schemaVersion: 1,
        id: `agent-req-${Date.now()}`,
        scope,
        snapshotRevision: runtime.getSnapshot().revision,
        policyVersion: policy.version,
        expiresAt: Date.now() + 30_000,
        mode: 'atomic-local',
        steps: [{ componentId: 'catalog', actionId: 'open-compare', parameters: { ids: ['air-14', 'pro-16'] } }],
      });
      if ('status' in result && result.status === 'pending') {
        setProposal(result);
        setStatus('Agent proposed switching to Compare (awaiting your approval).');
      } else {
        setProposal(null);
        setStatus(`Agent executed automatically (mode=${runtime.getSnapshot().mode}).`);
      }
    } catch (error) {
      setStatus(`Blocked by policy guard: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  async function approveProposal() {
    if (!proposal) return;
    try {
      bridge.approve(proposal.requestId);
      const execution = await bridge.executeApproved(proposal.requestId);
      setProposal(null);
      setStatus(`Approved & committed (status=${execution.status}).`);
    } catch (error) {
      setStatus(`Approval rejected: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  const compareArm = bandit.getArm(`compare:${snapshot.state}`);

  return (
    <main style={{ fontFamily: 'system-ui, sans-serif', maxWidth: 720, margin: '2rem auto', padding: '0 1rem' }}>
      <h1>FluidShift · React DOM + Intent Engine Quickstart</h1>
      <p>
        State: <strong>{snapshot.state}</strong> · Revision: <code>r{snapshot.revision}</code> · Mode:{' '}
        <select
          aria-label="Control mode"
          value={snapshot.mode}
          onChange={event => send('mode.set', { mode: event.target.value })}
        >
          <option value="manual">manual (agents blocked)</option>
          <option value="hybrid">hybrid (human approval)</option>
          <option value="auto">auto (safe local transitions)</option>
        </select>
      </p>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
        <button type="button" onClick={() => void inspectModel('air-14')}>Inspect Air 14</button>
        <button type="button" onClick={() => void inspectModel('pro-16')}>Inspect Pro 16</button>
        <button
          type="button"
          onClick={() => {
            transition('view.browse');
            if (intent.notifyUndo()) setStatus('Quick undo detected — Bandit recorded strong penalty.');
          }}
          disabled={snapshot.state === 'browse'}
        >
          Back / Undo Compare
        </button>
        <button type="button" onClick={() => void triggerAgentProposal()}>Simulate AI Proposal</button>
        <button
          type="button"
          onClick={() => {
            intent.resetIntelligence();
            setStatus('Local Bandit weights and signal history reset.');
          }}
        >
          Reset Bandit
        </button>
      </div>

      <form onSubmit={event => void handleCommandSubmit(event)} style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
        <input
          type="text"
          aria-label="Local semantic command palette"
          placeholder='Cmd+K local command (e.g. "Vergleiche air-14 und pro-16" or "browse")'
          value={commandQuery}
          onChange={event => setCommandQuery(event.target.value)}
          style={{ flex: 1, padding: 8 }}
        />
        <button type="submit">Route Locally</button>
      </form>

      <label style={{ display: 'block', marginBottom: 16 }}>
        Sensitive private note (focus here to test active-input protection; never exposed to AgentBridge or Bandit):
        <input
          type="text"
          value={String(snapshot.fields.notes ?? '')}
          onChange={event => send('field.change', { fieldId: 'notes', value: event.target.value }, 'user', 'input')}
          {...noteGuard}
          style={{ display: 'block', width: '100%', padding: 8, marginTop: 4 }}
        />
      </label>

      {intent.cue && (
        <section role="region" aria-label="Intent suggestion" style={{ border: '1px solid #0f766e', padding: 12, marginBottom: 16 }}>
          <p>
            <strong>Proactive Cue ({intent.cue.gate.decision}):</strong> {intent.cue.candidate.explanation}
          </p>
          <button
            type="button"
            onClick={() => void intent.acceptCue().then(() => setStatus('Intent cue accepted via FluidAgentBridge.'))}
          >
            Accept
          </button>{' '}
          <button
            type="button"
            onClick={() => {
              intent.dismissCue();
              setStatus('Cue dismissed — Contextual Bandit updated & cooldown active.');
            }}
          >
            Dismiss
          </button>
        </section>
      )}

      {proposal && (
        <section role="region" aria-label="Agent proposal" style={{ border: '1px solid #334155', padding: 12, marginBottom: 16 }}>
          <p>Pending AI proposal <code>{proposal.requestId}</code> for revision r{proposal.revision}.</p>
          <button type="button" onClick={() => void approveProposal()}>Approve & Apply</button>{' '}
          <button type="button" onClick={() => { bridge.reject(proposal.requestId); setProposal(null); setStatus('Proposal dismissed.'); }}>
            Dismiss
          </button>
        </section>
      )}

      <p role="status">{status}</p>
      <small style={{ display: 'block' }}>
        Active input guard: <code>{interaction.focusedId ?? 'none'}</code> · Bandit prior ({`compare:${snapshot.state}`}):{' '}
        <code>Beta({compareArm.alpha.toFixed(2)}, {compareArm.beta.toFixed(2)})</code> · WebMCP: <code>{webMcpStatus}</code>
      </small>
    </main>
  );
}

export function App() {
  const [runtime] = useState(() => createFluidRuntime({ flow: catalogFlow, mode: 'hybrid' }));
  useEffect(() => () => runtime.dispose(), [runtime]);
  return (
    <FluidDomProvider runtime={runtime} locale="en">
      <CatalogView />
    </FluidDomProvider>
  );
}
