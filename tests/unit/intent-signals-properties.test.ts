import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import {
  createBacktrackFrictionDetector,
  createComparisonDetector,
  createFilterThrashingDetector,
  createIntentSignalEngine,
  createPointerTrajectoryDetector,
  type SignalObservationInput,
} from '@fluidshift/intelligence/signals';

const MODULES = ['core', 'webgpu', 'react', 'contracts', 'intelligence'] as const;

describe('Tier 0 signals: property-based invariants, determinism & holdout-v2', () => {
  it('maintains bounded scores, bounded trace, and exact determinism across 300 random event streams', () => {
    const obsArb = fc.array(
      fc.record({
        kind: fc.constantFrom<'detail.open' | 'filter.change' | 'navigation.back' | 'command.undo' | 'pointer.sample' | 'idle.tick'>(
          'detail.open',
          'filter.change',
          'navigation.back',
          'command.undo',
          'pointer.sample',
          'idle.tick',
        ),
        deltaMs: fc.integer({ min: 0, max: 15_000 }),
        targetId: fc.constantFrom(...MODULES),
        resultCount: fc.integer({ min: 0, max: 250 }),
        x: fc.integer({ min: 0, max: 600 }),
        y: fc.integer({ min: 0, max: 400 }),
      }),
      { minLength: 1, maxLength: 60 },
    );

    fc.assert(
      fc.property(obsArb, rawEvents => {
        const makeEngine = () =>
          createIntentSignalEngine({
            maxTraceEntries: 40,
            detectors: [
              createComparisonDetector(MODULES),
              createFilterThrashingDetector(),
              createBacktrackFrictionDetector(),
              createPointerTrajectoryDetector([
                { targetId: 'core', x: 300, y: 120, width: 120, height: 40 },
              ]),
            ],
          });

        const engineA = makeEngine();
        const engineB = makeEngine();
        let clock = 0;

        for (const item of rawEvents) {
          clock += item.deltaMs;
          const event: SignalObservationInput =
            item.kind === 'pointer.sample'
              ? { kind: 'pointer.sample', at: clock, pointer: { x: item.x, y: item.y } }
              : item.kind === 'filter.change'
                ? { kind: 'filter.change', at: clock, targetId: item.targetId, resultCount: item.resultCount }
                : { kind: item.kind, at: clock, targetId: item.targetId };

          const resA = engineA.observe(event);
          const resB = engineB.observe(event);
          expect(resA).toEqual(resB);

          for (const candidate of resA) {
            expect(Number.isFinite(candidate.score)).toBe(true);
            expect(candidate.score).toBeGreaterThanOrEqual(0);
            expect(candidate.score).toBeLessThanOrEqual(1);
            expect(candidate.evidenceCount).toBeGreaterThan(0);
          }
        }

        expect(engineA.getTrace().length).toBeLessThanOrEqual(40);
        expect(engineA.getTrace()).toEqual(engineB.getTrace());
      }),
      { numRuns: 300 },
    );
  });

  it('evaluates all behavioral and kinematic holdout-v2 cases with 100% accuracy', () => {
    const corpus = JSON.parse(
      readFileSync(resolve(process.cwd(), 'tests/evaluations/multi-intent-holdout-v2.json'), 'utf8'),
    ) as {
      behavioralCases: Array<{
        id: string;
        expectedIntent: string | null;
        expectedTargets: string[];
        events: SignalObservationInput[];
        checkAt: number;
      }>;
      kinematicCases: Array<{
        id: string;
        targets: Array<{ targetId: string; x: number; y: number; width: number; height: number }>;
        samples: Array<{ x: number; y: number; at: number }>;
        expectedTarget: string | null;
      }>;
    };

    for (const scenario of corpus.behavioralCases) {
      const engine = createIntentSignalEngine({
        detectors: [
          createComparisonDetector(MODULES),
          createFilterThrashingDetector(),
          createBacktrackFrictionDetector(),
        ],
      });
      for (const event of scenario.events) engine.observe(event);
      const top = engine.read(scenario.checkAt)[0] ?? null;
      expect(top?.intent ?? null, scenario.id).toBe(scenario.expectedIntent);
      if (scenario.expectedIntent) {
        expect(top?.targetIds, scenario.id).toEqual(scenario.expectedTargets);
      }
    }

    for (const scenario of corpus.kinematicCases) {
      const detector = createPointerTrajectoryDetector(scenario.targets);
      let latest = null;
      for (const sample of scenario.samples) {
        latest = detector.observe({ kind: 'pointer.sample', at: sample.at, pointer: { x: sample.x, y: sample.y } });
      }
      expect(latest?.targetIds[0] ?? null, scenario.id).toBe(scenario.expectedTarget);
    }
  });

  it('stays completely quiet on pointer prediction when reducedData or touchDevice is active', () => {
    const targets = [{ targetId: 'compare-cta', x: 300, y: 100, width: 120, height: 40 }];
    const reduced = createPointerTrajectoryDetector(targets, { reducedData: true });
    const touch = createPointerTrajectoryDetector(targets, { touchDevice: true });
    const samples = [
      { x: 160, y: 120, at: 0 },
      { x: 205, y: 120, at: 40 },
      { x: 250, y: 120, at: 80 },
    ];
    for (const sample of samples) {
      expect(reduced.observe({ kind: 'pointer.sample', at: sample.at, pointer: { x: sample.x, y: sample.y } })).toBeNull();
      expect(touch.observe({ kind: 'pointer.sample', at: sample.at, pointer: { x: sample.x, y: sample.y } })).toBeNull();
    }
  });

  it('processes 10,000 mixed events well within interactive latency bounds', () => {
    const engine = createIntentSignalEngine({
      detectors: [
        createComparisonDetector(MODULES),
        createFilterThrashingDetector(),
        createBacktrackFrictionDetector(),
        createPointerTrajectoryDetector([{ targetId: 'core', x: 300, y: 100, width: 100, height: 40 }]),
      ],
    });
    const started = performance.now();
    for (let i = 0; i < 10_000; i++) {
      const mod = MODULES[i % MODULES.length]!;
      engine.observe({ kind: 'detail.open', targetId: mod, at: i * 10 });
    }
    const elapsedMs = performance.now() - started;
    expect(elapsedMs).toBeLessThan(1500);
    expect(engine.getTrace().length).toBeLessThanOrEqual(200);
  });
});
