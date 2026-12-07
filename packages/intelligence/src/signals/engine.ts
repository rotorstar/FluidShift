import { z } from 'zod';
import {
  SignalObservationSchema,
  type IntentCandidate,
  type SignalDetector,
  type SignalObservationInput,
  type SignalTraceEntry,
} from './types';

function compareCandidates(a: IntentCandidate, b: IntentCandidate): number {
  if (b.score !== a.score) return b.score - a.score;
  if (a.intent !== b.intent) return a.intent < b.intent ? -1 : 1;
  if (a.detectorId !== b.detectorId) return a.detectorId < b.detectorId ? -1 : 1;
  const aTargets = a.targetIds.join('/');
  const bTargets = b.targetIds.join('/');
  return aTargets < bTargets ? -1 : aTargets > bTargets ? 1 : 0;
}

export interface IntentSignalEngine {
  observe(event: SignalObservationInput): readonly IntentCandidate[];
  read(at: number): readonly IntentCandidate[];
  getTrace(): readonly SignalTraceEntry[];
  reset(): void;
}

/**
 * Deterministic multi-detector signal bus.
 * Runs all registered Tier 0 behavioral and kinematic detectors synchronously (< 1ms)
 * and keeps a bounded, PII-free trace for deterministic replay.
 */
export function createIntentSignalEngine(options: {
  detectors: readonly SignalDetector[];
  maxTraceEntries?: number;
}): IntentSignalEngine {
  const detectors = [...options.detectors];
  const maxTraceEntries = z.number().int().min(10).max(2000).parse(options.maxTraceEntries ?? 200);
  const trace: SignalTraceEntry[] = [];

  return {
    observe(rawEvent: SignalObservationInput) {
      const event = SignalObservationSchema.parse(rawEvent);
      const candidates: IntentCandidate[] = [];
      for (const detector of detectors) {
        const candidate = detector.observe(event);
        if (candidate) candidates.push(candidate);
      }
      candidates.sort(compareCandidates);
      const top = candidates[0] ?? null;
      trace.push({
        at: event.at,
        kind: event.kind,
        ...(event.targetId ? { targetId: event.targetId } : {}),
        ...(event.surfaceState ? { surfaceState: event.surfaceState } : {}),
        topIntent: top ? top.intent : null,
        topScore: top ? top.score : null,
      });
      if (trace.length > maxTraceEntries) trace.shift();
      return Object.freeze(candidates);
    },
    read(at: number) {
      const safeAt = z.number().finite().nonnegative().parse(at);
      const candidates: IntentCandidate[] = [];
      for (const detector of detectors) {
        const candidate = detector.read(safeAt);
        if (candidate) candidates.push(candidate);
      }
      candidates.sort(compareCandidates);
      return Object.freeze(candidates);
    },
    getTrace() {
      return Object.freeze(trace.map(entry => ({ ...entry })));
    },
    reset() {
      trace.length = 0;
      for (const detector of detectors) detector.reset();
    },
  };
}
