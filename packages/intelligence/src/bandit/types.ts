import { z } from 'zod';
import type { ControlMode } from '@fluidshift/contracts/runtime';

export const InterventionLevelSchema = z.enum([
  'abstain',
  'prewarm',
  'ambient',
  'propose',
  'auto-execute',
  'disambiguate',
]);
export type InterventionLevel = z.infer<typeof InterventionLevelSchema>;

export const IntentFeedbackOutcomeSchema = z.enum([
  'accepted',
  'ignored',
  'dismissed',
  'reverted',
]);
export type IntentFeedbackOutcome = z.infer<typeof IntentFeedbackOutcomeSchema>;

export const BanditArmStateSchema = z.strictObject({
  alpha: z.number().finite().positive(),
  beta: z.number().finite().positive(),
  pulls: z.number().int().nonnegative(),
  cooldownUntil: z.number().finite().nonnegative(),
  lastUpdatedAt: z.number().finite().nonnegative(),
});
export type BanditArmState = z.infer<typeof BanditArmStateSchema>;

export const BanditPersistedStateSchema = z.strictObject({
  schemaVersion: z.literal(1),
  totalPulls: z.number().int().nonnegative(),
  arms: z.record(z.string(), BanditArmStateSchema),
});
export type BanditPersistedState = z.infer<typeof BanditPersistedStateSchema>;

export interface GateContext {
  readonly at: number;
  readonly controlMode: ControlMode;
  readonly userActive: boolean;
  readonly allowAuto?: boolean;
  readonly explicitUserSubmit?: boolean;
}

export interface GateDecision {
  readonly decision: InterventionLevel;
  readonly reason: string;
  readonly traceEvent:
    | 'intent.abstain'
    | 'intent.prewarm'
    | 'intent.deferred'
    | 'intent.cue'
    | 'intent.proposed'
    | 'intent.executed'
    | 'intent.command'
    | 'intent.disambiguate'
    | 'intent.suppressed';
  readonly contextKey: string;
  readonly candidateScore: number;
  readonly posteriorMean: number;
  readonly effectiveUtility: number;
}

export interface IntentGateStorage {
  load(): BanditPersistedState | null;
  save(state: BanditPersistedState): void;
  clear(): void;
}
