import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { SceneNodeSchema } from '@fluidshift/contracts';
import { resolveSceneLayout } from '@fluidshift/core/layout';

describe('WASM-free layout resolver properties (fast-check)', () => {
  it('always produces finite integer boxes with positive dimensions and idempotent frozen caching', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 100, max: 4000 }),
        fc.integer({ min: 100, max: 3000 }),
        fc.float({ min: -500, max: 2000, noNaN: true, noDefaultInfinity: true }),
        fc.float({ min: -500, max: 2000, noNaN: true, noDefaultInfinity: true }),
        fc.float({ min: 1, max: 2000, noNaN: true, noDefaultInfinity: true }),
        fc.float({ min: 1, max: 1000, noNaN: true, noDefaultInfinity: true }),
        fc.boolean(),
        (vw, vh, x, y, width, height, rotated) => {
          const node = SceneNodeSchema.parse({
            id: 'prop-node',
            kind: 'box',
            anatomy: { componentId: 'prop', part: 'box', behavior: 'presentation' },
            x,
            y,
            width,
            height,
            rotation: rotated ? 0.5 : 0,
          });
          const [resolved] = resolveSceneLayout([node], { width: vw, height: vh });
          expect(resolved).toBeDefined();
          expect(Number.isInteger(resolved!.x)).toBe(true);
          expect(Number.isInteger(resolved!.y)).toBe(true);
          expect(Number.isInteger(resolved!.width)).toBe(true);
          expect(Number.isInteger(resolved!.height)).toBe(true);
          expect(resolved!.width).toBeGreaterThanOrEqual(1);
          expect(resolved!.height).toBeGreaterThanOrEqual(1);
          if (!rotated) {
            expect(resolved!.width).toBeLessThanOrEqual(Math.round(Math.max(1, vw - x - 16)));
          } else {
            expect(resolved!.width).toBe(Math.round(width));
          }
          const frozen = Object.freeze([Object.freeze({ ...resolved! })]);
          expect(resolveSceneLayout(frozen, { width: vw, height: vh })).toEqual(frozen);
        },
      ),
      { numRuns: 200 },
    );
  });

  it('mirrors logical inlineStart symmetrically between LTR and RTL viewports', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 320, max: 1920 }),
        fc.integer({ min: 0, max: 200 }),
        fc.integer({ min: 20, max: 240 }),
        (vw, inlineStart, width) => {
          const base = {
            kind: 'input' as const,
            anatomy: { componentId: 'form', part: 'field', behavior: 'textbox' as const },
            inlineStart,
            x: 99,
            y: 20,
            width,
            height: 40,
          };
          const ltr = SceneNodeSchema.parse({ ...base, id: 'ltr', textDirection: 'ltr' });
          const rtl = SceneNodeSchema.parse({ ...base, id: 'rtl', textDirection: 'rtl' });
          const [rLtr, rRtl] = resolveSceneLayout([ltr, rtl], { width: vw, height: 600 });
          expect(rLtr!.width).toBe(rRtl!.width);
          expect(rLtr!.x).toBe(inlineStart);
          expect(rRtl!.x).toBe(vw - inlineStart - rRtl!.width);
        },
      ),
      { numRuns: 100 },
    );
  });
});
