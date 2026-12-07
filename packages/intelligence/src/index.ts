import type { DecisionPlan, RuntimeSnapshot } from '@fluidshift/contracts';
export * from './workspace-intent';
export * from './recognizer';

/** Providers suggest actions. The host and Core retain control of the transition. */
export interface DecisionProvider {
  propose(context: { snapshot: RuntimeSnapshot; allowedEvents: readonly string[]; signal: AbortSignal }): Promise<DecisionPlan | null>;
}
