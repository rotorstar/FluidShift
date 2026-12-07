import { IdentifierSchema } from '@fluidshift/contracts';
import { z } from 'zod';

export const SignalKindSchema = z.enum([
  'detail.open',
  'filter.change',
  'navigation.back',
  'command.undo',
  'pointer.sample',
  'query.submit',
  'idle.tick',
]);
export type SignalKind = z.infer<typeof SignalKindSchema>;

export const PointerPointSchema = z.strictObject({
  x: z.number().finite(),
  y: z.number().finite(),
});
export type PointerPoint = z.infer<typeof PointerPointSchema>;

export const SignalObservationSchema = z.strictObject({
  kind: SignalKindSchema,
  at: z.number().finite().nonnegative(),
  targetId: IdentifierSchema.optional(),
  surfaceState: IdentifierSchema.optional(),
  resultCount: z.number().int().nonnegative().optional(),
  pointer: PointerPointSchema.optional(),
  query: z.string().max(500).optional(),
});
export type SignalObservation = z.infer<typeof SignalObservationSchema>;
export type SignalObservationInput = z.input<typeof SignalObservationSchema>;

export const PointerTargetBoundsSchema = z.strictObject({
  targetId: IdentifierSchema,
  x: z.number().finite(),
  y: z.number().finite(),
  width: z.number().finite().positive(),
  height: z.number().finite().positive(),
});
export type PointerTargetBounds = z.infer<typeof PointerTargetBoundsSchema>;

export const IntentChannelSchema = z.enum(['behavioral', 'kinematic', 'semantic']);
export type IntentChannel = z.infer<typeof IntentChannelSchema>;

export interface SuggestedBridgeAction {
  readonly componentId: string;
  readonly actionId: string;
  readonly parameters: Readonly<Record<string, unknown>>;
}

export interface IntentCandidate {
  readonly schemaVersion: 1;
  readonly detectorId: string;
  readonly intent: string;
  readonly channel: IntentChannel;
  readonly targetIds: readonly string[];
  readonly score: number;
  readonly contextKey: string;
  readonly explanation: string;
  readonly evidenceCount: number;
  readonly at: number;
  readonly expiresAt: number | null;
  readonly suggestedAction?: SuggestedBridgeAction;
}

export interface SignalDetector {
  readonly id: string;
  observe(event: SignalObservation): IntentCandidate | null;
  read(at: number): IntentCandidate | null;
  reset(): void;
}

export interface SignalTraceEntry {
  readonly at: number;
  readonly kind: SignalKind;
  readonly targetId?: string;
  readonly surfaceState?: string;
  readonly topIntent: string | null;
  readonly topScore: number | null;
}

export function clampScore(value: number): number {
  if (!Number.isFinite(value)) return 0;
  if (value <= 0) return 0;
  if (value >= 1) return 1;
  return Math.round(value * 1_000_000) / 1_000_000;
}

export function buildContextKey(intent: string, surfaceState?: string): string {
  return `${intent}:${surfaceState ?? 'default'}`;
}
