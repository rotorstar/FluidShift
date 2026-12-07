import { AgentPolicySchema, type AgentPolicy, type AgentScope } from '@fluidshift/contracts';
import type { AgentExternalAction, AgentLocalAction, AgentQuery } from './agent';
import { exportAgentToolDefinitions, type AgentToolDescriptor, type FluidAgentBridge } from './agent-tools';
import type { FluidRuntime } from './index';

export interface WebMcpToolAnnotations {
  readonly readOnlyHint?: boolean;
  readonly consequentialHint?: boolean;
  readonly untrustedContentHint?: boolean;
}

export interface WebMcpToolDefinition {
  readonly name: string;
  readonly title?: string;
  readonly description: string;
  readonly inputSchema: Record<string, unknown>;
  readonly annotations?: WebMcpToolAnnotations;
  readonly execute: (input: unknown, context?: { signal?: AbortSignal }) => Promise<string>;
}

export interface WebMcpRegisterToolOptions {
  readonly signal?: AbortSignal;
}

export interface WebMcpModelContext {
  registerTool(tool: WebMcpToolDefinition, options?: WebMcpRegisterToolOptions): Promise<void> | void;
}

export interface WebMcpDocumentLike {
  readonly modelContext?: WebMcpModelContext;
}

export interface FluidWebMcpHandle {
  readonly supported: boolean;
  readonly registeredTools: readonly string[];
  /**
   * Re-evaluates the active AgentPolicy: immediately aborts/unregisters previous
   * WebMCP tools and registers only tools permitted by the current policy.
   */
  sync(): Promise<readonly string[]>;
  /** Unregisters all WebMCP tools owned by this handle via AbortController. */
  dispose(): void;
}

export interface RegisterFluidWebMcpOptions {
  readonly runtime: FluidRuntime;
  readonly bridge: FluidAgentBridge;
  readonly scope: AgentScope;
  readonly getPolicy: () => AgentPolicy | null;
  readonly actions?: readonly (AgentLocalAction | AgentExternalAction)[];
  readonly queries?: readonly AgentQuery[];
  readonly ttlMs?: number;
  readonly now?: () => number;
  readonly targetDocument?: WebMcpDocumentLike | null;
}

function resolveDocument(explicit?: WebMcpDocumentLike | null): WebMcpDocumentLike | null {
  if (explicit !== undefined) return explicit;
  if (typeof document === 'undefined') return null;
  return document as unknown as WebMcpDocumentLike;
}

function buildAnnotations(
  descriptor: AgentToolDescriptor,
  actions: readonly (AgentLocalAction | AgentExternalAction)[],
): WebMcpToolAnnotations {
  if (descriptor.kind === 'snapshot' || descriptor.kind === 'query') {
    return { readOnlyHint: true, consequentialHint: false };
  }
  const isExternal = actions.some(
    action =>
      action.kind === 'external'
      && descriptor.name === `fluid_action_${action.componentId.replace(/[^a-zA-Z0-9_-]/g, '_')}_${action.id.replace(/[^a-zA-Z0-9_-]/g, '_')}`.slice(0, 64),
  );
  return {
    readOnlyHint: false,
    consequentialHint: isExternal,
  };
}

/**
 * Registers policy-filtered FluidShift capabilities with the browser's W3C WebMCP
 * `document.modelContext.registerTool()` API using AbortSignal-managed lifecycles.
 *
 * Security invariants:
 * - Default-deny: if `getPolicy()` returns null, zero tools are registered.
 * - Calling `sync()` aborts the prior AbortController first so revoked tools disappear immediately.
 * - Every tool call executes through `FluidAgentBridge`, enforcing live revision, TTL,
 *   active-input/IME guards, and manual/hybrid/auto controlMode checks.
 * - Gracefully returns `{ supported: false }` on browsers without `document.modelContext`.
 */
export async function registerFluidWebMcpTools(options: RegisterFluidWebMcpOptions): Promise<FluidWebMcpHandle> {
  const doc = resolveDocument(options.targetDocument);
  const modelContext = doc?.modelContext;
  const supported = Boolean(modelContext && typeof modelContext.registerTool === 'function');

  let activeController: AbortController | null = null;
  let currentRegistered: readonly string[] = Object.freeze([]);
  let disposed = false;

  async function sync(): Promise<readonly string[]> {
    if (activeController) {
      activeController.abort();
      activeController = null;
    }
    currentRegistered = Object.freeze([]);
    if (disposed || !supported || !modelContext) return currentRegistered;

    const rawPolicy = options.getPolicy();
    if (!rawPolicy) return currentRegistered;
    AgentPolicySchema.parse(rawPolicy);

    const descriptors = exportAgentToolDefinitions({
      runtime: options.runtime,
      bridge: options.bridge,
      scope: options.scope,
      getPolicy: options.getPolicy,
      actions: options.actions,
      queries: options.queries,
      ttlMs: options.ttlMs,
      now: options.now,
    });

    const controller = new AbortController();
    activeController = controller;
    const registered: string[] = [];

    for (const descriptor of descriptors) {
      if (controller.signal.aborted) break;
      await modelContext.registerTool(
        {
          name: descriptor.name,
          description: descriptor.description,
          inputSchema: descriptor.jsonSchema,
          annotations: buildAnnotations(descriptor, options.actions ?? []),
          async execute(input, context) {
            const result = await descriptor.execute(input, { signal: context?.signal });
            return JSON.stringify(result);
          },
        },
        { signal: controller.signal },
      );
      registered.push(descriptor.name);
    }

    currentRegistered = Object.freeze(registered);
    return currentRegistered;
  }

  function dispose() {
    disposed = true;
    if (activeController) {
      activeController.abort();
      activeController = null;
    }
    currentRegistered = Object.freeze([]);
  }

  await sync();

  return {
    supported,
    get registeredTools() {
      return currentRegistered;
    },
    sync,
    dispose,
  };
}
