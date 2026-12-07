import { z } from 'zod';
import { resolveMotionPorts, type SceneNode } from '@fluidshift/contracts';

export const SceneViewportSchema = z.strictObject({ width: z.number().finite().positive(), height: z.number().finite().positive() });
export type SceneViewport = z.infer<typeof SceneViewportSchema>;

// Mark only outputs of this resolver. Core freezes them before handing them to
// renderer/semantics; mutable caller arrays are always resolved afresh.
const resolvedViewports = new WeakMap<readonly SceneNode[], SceneViewport>();

/**
 * Deterministic, WASM-free scene box resolver shared by GPU and native-semantic adapters.
 * Preserves pixel rounding, logical RTL inlineStart alignment, and the 16px right-edge
 * clamp for unrotated boxes while keeping rotated connectors at their authored length.
 */
export function resolveSceneLayout(nodes: readonly SceneNode[], viewport: SceneViewport): SceneNode[] {
  const { width, height } = SceneViewportSchema.parse(viewport);
  const previous = resolvedViewports.get(nodes);
  if (previous?.width === width && previous.height === height && Object.isFrozen(nodes) && nodes.every(Object.isFrozen)) {
    return [...nodes];
  }
  const resolved = resolveMotionPorts(
    nodes.map(node => {
      const clampedWidth = node.rotation
        ? node.width
        : Math.min(node.width, Math.max(1, width - (node.inlineStart ?? node.x) - 16));
      const left = node.inlineStart === undefined
        ? node.x
        : node.textDirection === 'rtl'
          ? width - node.inlineStart - clampedWidth
          : node.inlineStart;
      return {
        ...node,
        x: Math.round(left),
        y: Math.round(node.y),
        width: Math.round(clampedWidth),
        height: Math.round(node.height),
      };
    }),
  );
  resolvedViewports.set(resolved, { width, height });
  return resolved;
}
