import { createWorkspaceIntentSession } from './workspace-intent';

export interface IntentObservation {
  readonly kind: string;
  readonly targetId: string;
  readonly at: number;
}

export interface IntentSuggestion<TIntent extends string = string> {
  readonly intent: TIntent;
  readonly targetIds: readonly string[];
  readonly score: number;
  readonly explanation: string;
  readonly evidence: readonly IntentObservation[];
}

/**
 * Pluggable, renderer-agnostic intent recognition contract.
 * Implementations observe user actions locally and return explainable,
 * non-binding suggestions — never executing domain mutations on their own.
 */
export interface IntentRecognizer<TIntent extends string = string> {
  readonly id: string;
  observe(event: IntentObservation): IntentSuggestion<TIntent> | null;
  dismiss(at: number): void;
  reset(): void;
}

/**
 * Reference local recognizer that adapts the workspace comparison heuristic
 * to the generic IntentRecognizer contract. Zero network calls or API keys.
 */
export function createComparisonIntentRecognizer(
  allowedTargetIds: readonly string[],
  options: { observationKind?: string; windowMs?: number; topK?: number } = {},
): IntentRecognizer<'compare'> {
  const observationKind = options.observationKind ?? 'detail.open';
  const session = createWorkspaceIntentSession(allowedTargetIds, {
    windowMs: options.windowMs,
    topK: options.topK,
  });

  return {
    id: 'local-comparison-heuristic-v1',
    observe(event) {
      if (event.kind !== observationKind) return null;
      const result = session.observeModule(event.targetId, event.at);
      if (!result.suggestion) return null;
      const [first, second] = result.suggestion.moduleIds;
      return {
        intent: 'compare',
        targetIds: [first, second],
        score: result.suggestion.score,
        explanation: `Repeated alternating inspections of ${first} and ${second} (${result.suggestion.evidence.length} visits).`,
        evidence: result.suggestion.evidence.map(visit => ({
          kind: observationKind,
          targetId: visit.moduleId,
          at: visit.at,
        })),
      };
    },
    dismiss(at) {
      session.dismiss(at);
    },
    reset() {
      session.reset();
    },
  };
}
