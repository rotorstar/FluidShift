import { z } from 'zod';
import { AgentPolicySchema, AgentScopeSchema, type AgentExecution, type AgentPolicy, type AgentProposal, type AgentReadSnapshot, type AgentScope, type Json } from '@fluidshift/contracts';
import type { AgentExternalAction, AgentLocalAction, AgentQuery, createFluidAgentBridge } from './agent';
import type { FluidRuntime } from './index';

export type FluidAgentBridge = ReturnType<typeof createFluidAgentBridge>;

export interface AgentToolDescriptor {
  readonly name: string;
  readonly kind: 'snapshot' | 'query' | 'action';
  readonly description: string;
  readonly inputSchema: z.ZodType;
  readonly jsonSchema: Record<string, unknown>;
  readonly execute: (input: unknown, options?: { signal?: AbortSignal }) => Promise<AgentReadSnapshot | AgentProposal | AgentExecution | { schemaVersion: 1; scope: AgentScope; revision: number; policyVersion: string; data: Json }>;
}

const EmptyInputSchema = z.strictObject({});

function safeToolName(prefix: string, ...parts: string[]): string {
  return [prefix, ...parts.map(part => part.replace(/[^a-zA-Z0-9_-]/g, '_'))].join('_').slice(0, 64);
}

function toJsonSchema(schema: z.ZodType): Record<string, unknown> {
  return z.toJSONSchema(schema, { unrepresentable: 'any' }) as Record<string, unknown>;
}

/**
 * Exports policy-filtered, model-ready tool definitions compatible with
 * Vercel AI SDK `tool()`, MCP `tools/list`, and AG-UI action catalogs.
 *
 * Security boundary:
 * - Only actions and queries explicitly allowed by the active AgentPolicy are exported.
 * - Sensitive fields remain redacted by FluidAgentBridge.
 * - Every call re-checks live revision, TTL, mode, active user focus/IME, and policy
 *   inside FluidAgentBridge; hybrid mode only creates a pending proposal and never auto-approves.
 */
export function exportAgentToolDefinitions(options: {
  runtime: FluidRuntime;
  bridge: FluidAgentBridge;
  scope: AgentScope;
  getPolicy: () => AgentPolicy | null;
  actions?: readonly (AgentLocalAction | AgentExternalAction)[];
  queries?: readonly AgentQuery[];
  ttlMs?: number;
  now?: () => number;
}): readonly AgentToolDescriptor[] {
  const scope = AgentScopeSchema.parse(options.scope);
  const now = options.now ?? Date.now;
  const ttlMs = z.number().int().min(1000).max(300_000).parse(options.ttlMs ?? 30_000);
  const rawPolicy = options.getPolicy();
  if (!rawPolicy) return Object.freeze([]);
  const policy = AgentPolicySchema.parse(rawPolicy);
  let requestCounter = 0;
  const tools: AgentToolDescriptor[] = [];

  if (policy.read.state || policy.read.fields.length > 0 || policy.read.components.length > 0) {
    tools.push({
      name: 'fluid_read_snapshot',
      kind: 'snapshot',
      description: 'Read the policy-redacted current UI state snapshot and revision.',
      inputSchema: EmptyInputSchema,
      jsonSchema: toJsonSchema(EmptyInputSchema),
      execute: async () => options.bridge.snapshot(),
    });
  }

  for (const query of options.queries ?? []) {
    if (!policy.read.queries.includes(query.id)) continue;
    const inputSchema = query.parametersSchema ?? z.record(z.string(), z.unknown());
    tools.push({
      name: safeToolName('fluid_query', query.id),
      kind: 'query',
      description: query.description ?? `Run read-only UI query "${query.id}".`,
      inputSchema,
      jsonSchema: toJsonSchema(inputSchema),
      execute: async (input, callOptions) => {
        const activePolicy = AgentPolicySchema.parse(options.getPolicy());
        return options.bridge.query(
          {
            schemaVersion: 1,
            id: `tool-q-${++requestCounter}`,
            scope,
            snapshotRevision: options.runtime.getSnapshot().revision,
            policyVersion: activePolicy.version,
            queryId: query.id,
            parameters: input ?? {},
          },
          callOptions?.signal,
        );
      },
    });
  }

  for (const action of options.actions ?? []) {
    const allowed = policy.actions.some(ref => ref.componentId === action.componentId && ref.actionId === action.id);
    if (!allowed) continue;
    const inputSchema = action.parametersSchema ?? z.record(z.string(), z.unknown());
    tools.push({
      name: safeToolName('fluid_action', action.componentId, action.id),
      kind: 'action',
      description:
        action.description
        ?? `Propose ${action.kind} UI action "${action.componentId}/${action.id}". Subject to control mode (manual blocks, hybrid requests human approval, auto executes allowlisted local actions only).`,
      inputSchema,
      jsonSchema: toJsonSchema(inputSchema),
      execute: async input => {
        const activePolicy = AgentPolicySchema.parse(options.getPolicy());
        return options.bridge.propose({
          schemaVersion: 1,
          id: `tool-a-${++requestCounter}`,
          scope,
          snapshotRevision: options.runtime.getSnapshot().revision,
          policyVersion: activePolicy.version,
          expiresAt: now() + ttlMs,
          mode: action.kind === 'local' ? 'atomic-local' : 'ordered',
          steps: [{ componentId: action.componentId, actionId: action.id, parameters: input ?? {} }],
        });
      },
    });
  }

  return Object.freeze(tools);
}
