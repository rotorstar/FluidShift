import { z } from 'zod';
import { createWorkspaceIntentSession } from '../workspace-intent';
import {
  PointerTargetBoundsSchema,
  buildContextKey,
  clampScore,
  type IntentCandidate,
  type PointerTargetBounds,
  type SignalDetector,
  type SignalObservation,
} from './types';

const WindowOptionsSchema = z.strictObject({
  windowMs: z.number().int().positive().max(86_400_000).default(45_000),
  maxEvents: z.number().int().min(4).max(128).default(24),
});

/**
 * Deterministic A <-> B comparison detector backed by the locked
 * workspace-intent session evaluator. Zero network or ML dependencies.
 */
export function createComparisonDetector(
  allowedTargetIds: readonly string[],
  options: { windowMs?: number; topK?: number } = {},
): SignalDetector {
  const session = createWorkspaceIntentSession(allowedTargetIds, {
    windowMs: options.windowMs,
    topK: options.topK,
  });
  let lastSurfaceState: string | undefined;

  function toCandidate(result: ReturnType<typeof session.read>, at: number): IntentCandidate | null {
    if (!result.suggestion) return null;
    const [first, second] = result.suggestion.moduleIds;
    return {
      schemaVersion: 1,
      detectorId: 'signal-compare-v1',
      intent: 'compare',
      channel: 'behavioral',
      targetIds: [first, second],
      score: clampScore(result.suggestion.score),
      contextKey: buildContextKey('compare', lastSurfaceState),
      explanation: `Repeated alternating inspections of ${first} and ${second} (${result.suggestion.evidence.length} visits).`,
      evidenceCount: result.suggestion.evidence.length,
      at,
      expiresAt: result.expiresAt,
    };
  }

  return {
    id: 'signal-compare-v1',
    observe(event: SignalObservation) {
      if (event.surfaceState) lastSurfaceState = event.surfaceState;
      if (event.kind === 'detail.open' && event.targetId) {
        return toCandidate(session.observeModule(event.targetId, event.at), event.at);
      }
      return toCandidate(session.read(event.at), event.at);
    },
    read(at: number) {
      return toCandidate(session.read(at), at);
    },
    reset() {
      lastSurfaceState = undefined;
      session.reset();
    },
  };
}

/**
 * Detects rapid filter/search thrashing (repeated adjustments yielding empty
 * or overloaded result sets) within a bounded sliding window.
 */
export function createFilterThrashingDetector(
  options: {
    windowMs?: number;
    maxEvents?: number;
    minChanges?: number;
    overloadThreshold?: number;
  } = {},
): SignalDetector {
  const { windowMs, maxEvents } = WindowOptionsSchema.parse({
    windowMs: options.windowMs ?? 45_000,
    maxEvents: options.maxEvents ?? 24,
  });
  const minChanges = z.number().int().min(2).max(20).parse(options.minChanges ?? 3);
  const overloadThreshold = z.number().int().min(10).max(1_000_000).parse(options.overloadThreshold ?? 100);

  let events: Array<{ at: number; targetId: string; resultCount?: number }> = [];
  let clock = 0;
  let lastSurfaceState: string | undefined;

  function prune(at: number) {
    clock = Math.max(clock, at);
    events = events.filter(item => item.at + windowMs > clock);
  }

  function evaluate(): IntentCandidate | null {
    if (events.length < minChanges) return null;
    const emptyCount = events.filter(item => item.resultCount === 0).length;
    const overloadCount = events.filter(item => item.resultCount !== undefined && item.resultCount >= overloadThreshold).length;
    const distinctTargets = new Set(events.map(item => item.targetId));
    const hasResultSignal = emptyCount >= 2 || overloadCount >= 2;
    const hasRapidChurn = events.length >= minChanges + 1 && distinctTargets.size >= 2;
    if (!hasResultSignal && !hasRapidChurn) return null;

    const severity = hasResultSignal
      ? Math.min((emptyCount + overloadCount) / minChanges, 1)
      : Math.min((events.length - minChanges) / 4, 1);
    const score = clampScore(0.58 + 0.36 * severity);
    const targetIds = Array.from(distinctTargets).sort();
    const cause = emptyCount >= 2
      ? `${emptyCount} zero-result filter updates`
      : overloadCount >= 2
        ? `${overloadCount} high-volume filter updates`
        : `${events.length} rapid filter adjustments`;
    return {
      schemaVersion: 1,
      detectorId: 'signal-filter-thrashing-v1',
      intent: 'refine-query',
      channel: 'behavioral',
      targetIds,
      score,
      contextKey: buildContextKey('refine-query', lastSurfaceState),
      explanation: `Detected filter thrashing (${cause} within ${Math.round(windowMs / 1000)}s).`,
      evidenceCount: events.length,
      at: clock,
      expiresAt: events[0] ? events[0].at + windowMs : null,
    };
  }

  return {
    id: 'signal-filter-thrashing-v1',
    observe(event: SignalObservation) {
      if (event.surfaceState) lastSurfaceState = event.surfaceState;
      prune(event.at);
      if (event.kind === 'filter.change' && event.at === clock) {
        events.push({ at: event.at, targetId: event.targetId ?? 'filter', resultCount: event.resultCount });
        if (events.length > maxEvents) events.shift();
      }
      return evaluate();
    },
    read(at: number) {
      prune(at);
      return evaluate();
    },
    reset() {
      events = [];
      clock = 0;
      lastSurfaceState = undefined;
    },
  };
}

/**
 * Detects navigation backtracking or rapid undo bursts indicating friction or disorientation.
 */
export function createBacktrackFrictionDetector(
  options: { windowMs?: number; maxEvents?: number; minEvents?: number } = {},
): SignalDetector {
  const { windowMs, maxEvents } = WindowOptionsSchema.parse({
    windowMs: options.windowMs ?? 30_000,
    maxEvents: options.maxEvents ?? 24,
  });
  const minEvents = z.number().int().min(2).max(16).parse(options.minEvents ?? 3);

  let frictionEvents: Array<{ at: number; kind: 'navigation.back' | 'command.undo'; targetId: string }> = [];
  let clock = 0;
  let lastSurfaceState: string | undefined;

  function prune(at: number) {
    clock = Math.max(clock, at);
    frictionEvents = frictionEvents.filter(item => item.at + windowMs > clock);
  }

  function evaluate(): IntentCandidate | null {
    if (frictionEvents.length < minEvents) return null;
    const undoCount = frictionEvents.filter(item => item.kind === 'command.undo').length;
    const backCount = frictionEvents.length - undoCount;
    const density = Math.min((frictionEvents.length - minEvents + 1) / 3, 1);
    const score = clampScore(0.62 + 0.33 * density);
    const targetIds = Array.from(new Set(frictionEvents.map(item => item.targetId))).sort();
    return {
      schemaVersion: 1,
      detectorId: 'signal-backtrack-friction-v1',
      intent: 'recover-or-guide',
      channel: 'behavioral',
      targetIds,
      score,
      contextKey: buildContextKey('recover-or-guide', lastSurfaceState),
      explanation: `Detected friction loop (${undoCount} undo, ${backCount} back actions in ${Math.round(windowMs / 1000)}s).`,
      evidenceCount: frictionEvents.length,
      at: clock,
      expiresAt: frictionEvents[0] ? frictionEvents[0].at + windowMs : null,
    };
  }

  return {
    id: 'signal-backtrack-friction-v1',
    observe(event: SignalObservation) {
      if (event.surfaceState) lastSurfaceState = event.surfaceState;
      prune(event.at);
      if ((event.kind === 'navigation.back' || event.kind === 'command.undo') && event.at === clock) {
        frictionEvents.push({ at: event.at, kind: event.kind, targetId: event.targetId ?? event.kind });
        if (frictionEvents.length > maxEvents) frictionEvents.shift();
      }
      return evaluate();
    },
    read(at: number) {
      prune(at);
      return evaluate();
    },
    reset() {
      frictionEvents = [];
      clock = 0;
      lastSurfaceState = undefined;
    },
  };
}

export interface PointerTrajectoryDetector extends SignalDetector {
  updateTargets(targets: readonly PointerTargetBounds[]): void;
}

function segmentIntersectsRect(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  rect: { minX: number; minY: number; maxX: number; maxY: number },
): boolean {
  // Liang-Barsky line clipping for deterministic segment-AABB intersection.
  const dx = x2 - x1;
  const dy = y2 - y1;
  let t0 = 0;
  let t1 = 1;
  const checks: Array<[number, number]> = [
    [-dx, x1 - rect.minX],
    [dx, rect.maxX - x1],
    [-dy, y1 - rect.minY],
    [dy, rect.maxY - y1],
  ];
  for (const [p, q] of checks) {
    if (p === 0) {
      if (q < 0) return false;
    } else {
      const r = q / p;
      if (p < 0) {
        if (r > t1) return false;
        if (r > t0) t0 = r;
      } else {
        if (r < t0) return false;
        if (r < t1) t1 = r;
      }
    }
  }
  return t0 <= t1;
}

/**
 * Pure kinematic ballistic pointer predictor inspired by ForesightJS.
 * Extrapolates pointer velocity over a short lookahead horizon (default 120ms)
 * strictly for zero-disruption speculative prefetch / cache prewarm.
 * Automatically stays quiet when reducedData or touchDevice is enabled.
 */
export function createPointerTrajectoryDetector(
  initialTargets: readonly PointerTargetBounds[],
  options: {
    horizonMs?: number;
    sampleWindowMs?: number;
    maxSamples?: number;
    minSpeedPxPerMs?: number;
    minAlignment?: number;
    hitSlopPx?: number;
    reducedData?: boolean;
    touchDevice?: boolean;
  } = {},
): PointerTrajectoryDetector {
  const horizonMs = z.number().finite().min(20).max(400).parse(options.horizonMs ?? 120);
  const sampleWindowMs = z.number().finite().min(40).max(500).parse(options.sampleWindowMs ?? 180);
  const maxSamples = z.number().int().min(3).max(24).parse(options.maxSamples ?? 8);
  const minSpeedPxPerMs = z.number().finite().positive().max(20).parse(options.minSpeedPxPerMs ?? 0.2);
  const minAlignment = z.number().finite().min(0.5).max(0.999).parse(options.minAlignment ?? 0.8);
  const hitSlopPx = z.number().finite().nonnegative().max(64).parse(options.hitSlopPx ?? 12);
  const disabled = Boolean(options.reducedData || options.touchDevice);

  let targets = z.array(PointerTargetBoundsSchema).parse(initialTargets);
  let samples: Array<{ x: number; y: number; at: number }> = [];
  let clock = 0;
  let lastSurfaceState: string | undefined;

  function prune(at: number) {
    clock = Math.max(clock, at);
    samples = samples.filter(sample => sample.at + sampleWindowMs >= clock);
  }

  function evaluate(): IntentCandidate | null {
    if (disabled || targets.length === 0 || samples.length < 2) return null;
    const first = samples[0]!;
    const last = samples[samples.length - 1]!;
    const dt = last.at - first.at;
    if (dt <= 0) return null;

    const vx = (last.x - first.x) / dt;
    const vy = (last.y - first.y) / dt;
    const speed = Math.hypot(vx, vy);
    if (speed < minSpeedPxPerMs) return null;

    const dirX = vx / speed;
    const dirY = vy / speed;
    const predX = last.x + vx * horizonMs;
    const predY = last.y + vy * horizonMs;

    let best: { targetId: string; score: number; dist: number } | null = null;
    for (const target of targets) {
      const centerX = target.x + target.width / 2;
      const centerY = target.y + target.height / 2;
      const toCenterX = centerX - last.x;
      const toCenterY = centerY - last.y;
      const dist = Math.hypot(toCenterX, toCenterY);
      if (dist <= 1) continue;

      const alignment = (toCenterX * dirX + toCenterY * dirY) / dist;
      if (alignment < minAlignment) continue;

      const intersects = segmentIntersectsRect(last.x, last.y, predX, predY, {
        minX: target.x - hitSlopPx,
        minY: target.y - hitSlopPx,
        maxX: target.x + target.width + hitSlopPx,
        maxY: target.y + target.height + hitSlopPx,
      });
      if (!intersects) continue;

      const speedFactor = Math.min(speed / 1.5, 1);
      const score = clampScore(0.65 + 0.25 * ((alignment - minAlignment) / (1 - minAlignment)) + 0.08 * speedFactor);
      if (!best || score > best.score || (score === best.score && dist < best.dist)) {
        best = { targetId: target.targetId, score, dist };
      }
    }

    if (!best) return null;
    return {
      schemaVersion: 1,
      detectorId: 'signal-pointer-trajectory-v1',
      intent: 'prefetch',
      channel: 'kinematic',
      targetIds: [best.targetId],
      score: best.score,
      contextKey: buildContextKey('prefetch', lastSurfaceState),
      explanation: `Ballistic pointer trajectory intersects target "${best.targetId}" within ${horizonMs}ms.`,
      evidenceCount: samples.length,
      at: clock,
      expiresAt: clock + 2_000,
    };
  }

  return {
    id: 'signal-pointer-trajectory-v1',
    updateTargets(nextTargets) {
      targets = z.array(PointerTargetBoundsSchema).parse(nextTargets);
    },
    observe(event: SignalObservation) {
      if (event.surfaceState) lastSurfaceState = event.surfaceState;
      prune(event.at);
      if (!disabled && event.kind === 'pointer.sample' && event.pointer && event.at === clock) {
        samples.push({ x: event.pointer.x, y: event.pointer.y, at: event.at });
        if (samples.length > maxSamples) samples.shift();
      }
      return evaluate();
    },
    read(at: number) {
      prune(at);
      return evaluate();
    },
    reset() {
      samples = [];
      clock = 0;
      lastSurfaceState = undefined;
    },
  };
}
