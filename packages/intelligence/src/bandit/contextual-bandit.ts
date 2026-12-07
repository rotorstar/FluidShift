import { z } from 'zod';
import type { IntentCandidate } from '../signals/types';
import {
  BanditPersistedStateSchema,
  IntentFeedbackOutcomeSchema,
  type BanditArmState,
  type BanditPersistedState,
  type GateContext,
  type GateDecision,
  type IntentFeedbackOutcome,
  type IntentGateStorage,
} from './types';

const BanditOptionsSchema = z.strictObject({
  strategy: z.enum(['ucb', 'thompson']).default('ucb'),
  seed: z.number().int().nonnegative().default(42),
  priorAlpha: z.number().finite().positive().max(20).default(1),
  priorBeta: z.number().finite().positive().max(20).default(3),
  discountGamma: z.number().finite().min(0.8).max(1).default(0.98),
  explorationCoeff: z.number().finite().min(0).max(2).default(0.35),
  cooldownMs: z.number().int().nonnegative().max(86_400_000).default(120_000),
  minScore: z.number().finite().min(0).max(1).default(0.4),
  prewarmThreshold: z.number().finite().min(0).max(1).default(0.5),
  ambientThreshold: z.number().finite().min(0).max(1).default(0.6),
  proposeThreshold: z.number().finite().min(0).max(1).default(0.76),
  autoScoreFloor: z.number().finite().min(0.5).max(1).default(0.9),
  maxContexts: z.number().int().min(4).max(512).default(128),
});

export type ContextualBanditOptions = z.input<typeof BanditOptionsSchema> & {
  storage?: IntentGateStorage;
};

/** Deterministic Mulberry32 PRNG for replayable Thompson Sampling. */
function createSeededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}

/** Marsaglia-Tsang Gamma sampler using a caller-supplied PRNG. */
function sampleGamma(shape: number, rand: () => number): number {
  if (shape < 1) {
    const u = Math.max(rand(), 1e-12);
    return sampleGamma(shape + 1, rand) * Math.pow(u, 1 / shape);
  }
  const d = shape - 1 / 3;
  const c = 1 / Math.sqrt(9 * d);
  for (let attempt = 0; attempt < 64; attempt++) {
    const u1 = Math.max(rand(), 1e-12);
    const u2 = rand();
    const zVal = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
    const v = Math.pow(1 + c * zVal, 3);
    if (v <= 0) continue;
    const u = Math.max(rand(), 1e-12);
    if (u < 1 - 0.0331 * Math.pow(zVal, 4)) return d * v;
    if (Math.log(u) < 0.5 * zVal * zVal + d * (1 - v + Math.log(v))) return d * v;
  }
  return Math.max(d, 1e-6);
}

function sampleBeta(alpha: number, beta: number, rand: () => number): number {
  const x = sampleGamma(alpha, rand);
  const y = sampleGamma(beta, rand);
  const sum = x + y;
  return sum > 0 ? x / sum : alpha / (alpha + beta);
}

function round6(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round(value * 1_000_000) / 1_000_000;
}

export interface ContextualBanditGate {
  decide(candidate: IntentCandidate, context: GateContext): GateDecision;
  recordFeedback(contextKey: string, outcome: IntentFeedbackOutcome, at: number): BanditArmState;
  getArm(contextKey: string): BanditArmState;
  exportState(): BanditPersistedState;
  clearState(): void;
}

/**
 * Tier 1 Online Contextual Bandit Interruption Gate.
 * Solves the exploration-disruption ("Clippy") dilemma locally in <0.2ms:
 * - Starts with a conservative Beta(1, 3) prior so uncalibrated intents stay gentle.
 * - Hard-enforces Focus/IME input protection and FluidAgentBridge controlMode caps.
 * - Supports deterministic UCB1 or seeded Thompson Sampling for 100% reproducible replay.
 */
export function createContextualBanditGate(options: ContextualBanditOptions = {}): ContextualBanditGate {
  const { storage, ...rawConfig } = options;
  const config = BanditOptionsSchema.parse(rawConfig);
  const rand = createSeededRandom(config.seed);

  let totalPulls = 0;
  const arms = new Map<string, BanditArmState>();

  function loadInitial() {
    if (!storage) return;
    const loaded = storage.load();
    if (!loaded) return;
    const parsed = BanditPersistedStateSchema.safeParse(loaded);
    if (!parsed.success) return;
    totalPulls = parsed.data.totalPulls;
    for (const [key, arm] of Object.entries(parsed.data.arms)) {
      if (arms.size < config.maxContexts) arms.set(key, { ...arm });
    }
  }
  loadInitial();

  function getOrCreateArm(contextKey: string): BanditArmState {
    const existing = arms.get(contextKey);
    if (existing) return existing;
    if (arms.size >= config.maxContexts) {
      let oldestKey: string | null = null;
      let oldestTime = Infinity;
      for (const [key, value] of arms.entries()) {
        if (value.lastUpdatedAt < oldestTime) {
          oldestTime = value.lastUpdatedAt;
          oldestKey = key;
        }
      }
      if (oldestKey) arms.delete(oldestKey);
    }
    const created: BanditArmState = {
      alpha: config.priorAlpha,
      beta: config.priorBeta,
      pulls: 0,
      cooldownUntil: 0,
      lastUpdatedAt: 0,
    };
    arms.set(contextKey, created);
    return created;
  }

  function snapshotState(): BanditPersistedState {
    const record: Record<string, BanditArmState> = {};
    for (const [key, value] of arms.entries()) record[key] = { ...value };
    return { schemaVersion: 1, totalPulls, arms: record };
  }

  function persist() {
    if (storage) storage.save(snapshotState());
  }

  function estimateArm(arm: BanditArmState): { mean: number; estimate: number } {
    const mean = arm.alpha / (arm.alpha + arm.beta);
    if (config.strategy === 'thompson') {
      return { mean, estimate: sampleBeta(arm.alpha, arm.beta, rand) };
    }
    const bonus = config.explorationCoeff * Math.sqrt(Math.log(totalPulls + 2) / (arm.pulls + 1));
    return { mean, estimate: Math.min(1, mean + bonus) };
  }

  return {
    decide(candidate: IntentCandidate, context: GateContext): GateDecision {
      const at = z.number().finite().nonnegative().parse(context.at);
      const arm = getOrCreateArm(candidate.contextKey);
      const { mean, estimate } = estimateArm(arm);
      const posteriorMean = round6(mean);
      const utility = round6(0.45 * candidate.score + 0.55 * estimate);

      // Decision Table Row 1: Low-confidence floor (except explicit commands in disambiguation band).
      const floor = context.explicitUserSubmit ? 0.35 : config.minScore;
      if (candidate.score < floor) {
        return {
          decision: 'abstain',
          reason: 'low-score',
          traceEvent: 'intent.abstain',
          contextKey: candidate.contextKey,
          candidateScore: candidate.score,
          posteriorMean,
          effectiveUtility: utility,
        };
      }

      // Decision Table Row 9: Passive cooldown suppression (explicit Cmd+K submits bypass passive cooldown).
      if (!context.explicitUserSubmit && at < arm.cooldownUntil) {
        return {
          decision: 'abstain',
          reason: 'cooldown-active',
          traceEvent: 'intent.suppressed',
          contextKey: candidate.contextKey,
          candidateScore: candidate.score,
          posteriorMean,
          effectiveUtility: utility,
        };
      }

      // Decision Table Row 2: Kinematic pointer predictions may ONLY trigger zero-disruption prewarm.
      if (candidate.channel === 'kinematic') {
        if (candidate.score >= 0.65) {
          return {
            decision: 'prewarm',
            reason: 'kinematic-prefetch',
            traceEvent: 'intent.prewarm',
            contextKey: candidate.contextKey,
            candidateScore: candidate.score,
            posteriorMean,
            effectiveUtility: utility,
          };
        }
        return {
          decision: 'abstain',
          reason: 'kinematic-below-threshold',
          traceEvent: 'intent.abstain',
          contextKey: candidate.contextKey,
          candidateScore: candidate.score,
          posteriorMean,
          effectiveUtility: utility,
        };
      }

      // Decision Table Rows 7 & 8: Explicit user command submit (e.g. Cmd+K / semantic search).
      if (context.explicitUserSubmit) {
        if (candidate.score >= 0.75) {
          if (context.controlMode === 'manual') {
            return {
              decision: 'ambient',
              reason: 'manual-mode-command',
              traceEvent: 'intent.cue',
              contextKey: candidate.contextKey,
              candidateScore: candidate.score,
              posteriorMean,
              effectiveUtility: utility,
            };
          }
          return {
            decision: 'propose',
            reason: 'explicit-command',
            traceEvent: 'intent.command',
            contextKey: candidate.contextKey,
            candidateScore: candidate.score,
            posteriorMean,
            effectiveUtility: utility,
          };
        }
        return {
          decision: 'disambiguate',
          reason: 'ambiguous-command',
          traceEvent: 'intent.disambiguate',
          contextKey: candidate.contextKey,
          candidateScore: candidate.score,
          posteriorMean,
          effectiveUtility: utility,
        };
      }

      // Decision Table Row 3: Hard Focus / IME / Pointer Guard for implicit signals.
      if (context.userActive) {
        if (candidate.score >= 0.65) {
          return {
            decision: 'prewarm',
            reason: 'user-active-deferred',
            traceEvent: 'intent.deferred',
            contextKey: candidate.contextKey,
            candidateScore: candidate.score,
            posteriorMean,
            effectiveUtility: utility,
          };
        }
        return {
          decision: 'abstain',
          reason: 'user-active-suppressed',
          traceEvent: 'intent.deferred',
          contextKey: candidate.contextKey,
          candidateScore: candidate.score,
          posteriorMean,
          effectiveUtility: utility,
        };
      }

      // Decision Table Rows 4, 5, 6: Bandit-calibrated implicit intervention.
      if (utility >= config.proposeThreshold && candidate.score >= 0.75) {
        if (context.controlMode === 'manual') {
          return {
            decision: 'ambient',
            reason: 'manual-mode-capped',
            traceEvent: 'intent.cue',
            contextKey: candidate.contextKey,
            candidateScore: candidate.score,
            posteriorMean,
            effectiveUtility: utility,
          };
        }
        if (context.controlMode === 'auto' && context.allowAuto && candidate.score >= config.autoScoreFloor) {
          return {
            decision: 'auto-execute',
            reason: 'auto-allowlisted-high-confidence',
            traceEvent: 'intent.executed',
            contextKey: candidate.contextKey,
            candidateScore: candidate.score,
            posteriorMean,
            effectiveUtility: utility,
          };
        }
        return {
          decision: 'propose',
          reason: 'bandit-propose-hybrid',
          traceEvent: 'intent.proposed',
          contextKey: candidate.contextKey,
          candidateScore: candidate.score,
          posteriorMean,
          effectiveUtility: utility,
        };
      }

      if (utility >= config.ambientThreshold && candidate.score >= 0.7) {
        return {
          decision: 'ambient',
          reason: 'bandit-ambient-cue',
          traceEvent: 'intent.cue',
          contextKey: candidate.contextKey,
          candidateScore: candidate.score,
          posteriorMean,
          effectiveUtility: utility,
        };
      }

      if (utility >= config.prewarmThreshold && candidate.score >= 0.65) {
        return {
          decision: 'prewarm',
          reason: 'bandit-silent-prewarm',
          traceEvent: 'intent.prewarm',
          contextKey: candidate.contextKey,
          candidateScore: candidate.score,
          posteriorMean,
          effectiveUtility: utility,
        };
      }

      return {
        decision: 'abstain',
        reason: 'bandit-abstain',
        traceEvent: 'intent.abstain',
        contextKey: candidate.contextKey,
        candidateScore: candidate.score,
        posteriorMean,
        effectiveUtility: utility,
      };
    },

    recordFeedback(contextKey: string, rawOutcome: IntentFeedbackOutcome, rawAt: number): BanditArmState {
      const outcome = IntentFeedbackOutcomeSchema.parse(rawOutcome);
      const at = z.number().finite().nonnegative().parse(rawAt);
      const arm = getOrCreateArm(contextKey);

      // Exponential discounting prevents stale history from locking the gate forever.
      const decayedAlpha = Math.max(0.25, arm.alpha * config.discountGamma);
      const decayedBeta = Math.max(0.25, arm.beta * config.discountGamma);

      let nextAlpha = decayedAlpha;
      let nextBeta = decayedBeta;
      let nextCooldown = arm.cooldownUntil;

      switch (outcome) {
        case 'accepted':
          nextAlpha += 1.5;
          nextCooldown = Math.min(arm.cooldownUntil, at);
          break;
        case 'ignored':
          nextBeta += 0.4;
          break;
        case 'dismissed':
          nextBeta += 2.0;
          nextCooldown = Math.max(arm.cooldownUntil, at + config.cooldownMs);
          break;
        case 'reverted':
          nextBeta += 4.0;
          nextCooldown = Math.max(arm.cooldownUntil, at + config.cooldownMs * 2);
          break;
      }

      const updated: BanditArmState = {
        alpha: round6(nextAlpha),
        beta: round6(nextBeta),
        pulls: arm.pulls + 1,
        cooldownUntil: nextCooldown,
        lastUpdatedAt: Math.max(arm.lastUpdatedAt, at),
      };
      arms.set(contextKey, updated);
      totalPulls += 1;
      persist();
      return { ...updated };
    },

    getArm(contextKey: string): BanditArmState {
      return { ...getOrCreateArm(contextKey) };
    },

    exportState(): BanditPersistedState {
      return snapshotState();
    },

    clearState() {
      arms.clear();
      totalPulls = 0;
      if (storage) storage.clear();
    },
  };
}
