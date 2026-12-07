import { z } from 'zod';
import type { AgentToolDescriptor } from '@fluidshift/core/agent-tools';
import { buildContextKey, clampScore, type IntentCandidate } from '../signals/types';
import { DEFAULT_ROUTING_PROFILE, type CompiledRoutingProfile } from './compiled-routing-profile';
import type { EmbeddingToolRouter } from './embedding-router';
import { createLexicalToolRouter, type LexicalToolRouter, type SemanticRouteMatch, type SemanticRouteResult, type SemanticRouteSource } from './lexical-router';

const RawSlmProposalSchema = z.strictObject({
  toolName: z.string().min(1).max(64).nullable(),
  confidence: z.number().finite().min(0).max(1).default(0.8),
  parameters: z.record(z.string(), z.unknown()).default({}),
});

export type RawSlmProposal = z.infer<typeof RawSlmProposalSchema>;

export interface SlmToolProposalAdapter {
  readonly id: string;
  readonly source: Extract<SemanticRouteSource, 'built-in-ai' | 'webgpu-slm' | 'cloud'>;
  isAvailable(): Promise<boolean> | boolean;
  propose(request: {
    readonly query: string;
    readonly tools: readonly AgentToolDescriptor[];
    readonly systemPrompt: string;
    readonly signal: AbortSignal;
  }): Promise<RawSlmProposal | null>;
}

/** Minimal structural typing for Chrome's Built-in Prompt API (`LanguageModel`). */
export interface BuiltInLanguageModelSession {
  prompt(input: string, options?: { signal?: AbortSignal; responseConstraint?: Record<string, unknown> }): Promise<string>;
  destroy?(): void;
}

export interface BuiltInLanguageModelStatic {
  availability?(): Promise<string> | string;
  create(options?: {
    systemPrompt?: string;
    initialPrompts?: ReadonlyArray<{ role: 'system' | 'user' | 'assistant'; content: string }>;
  }): Promise<BuiltInLanguageModelSession>;
}

const RESPONSE_JSON_SCHEMA: Record<string, unknown> = {
  type: 'object',
  properties: {
    toolName: { type: ['string', 'null'] },
    confidence: { type: 'number', minimum: 0, maximum: 1 },
    parameters: { type: 'object' },
  },
  required: ['toolName', 'confidence', 'parameters'],
};

function resolveBuiltInLanguageModel(explicit?: BuiltInLanguageModelStatic | null): BuiltInLanguageModelStatic | null {
  if (explicit !== undefined) return explicit;
  const g = globalThis as Record<string, unknown>;
  const candidate = g.LanguageModel;
  if (candidate && typeof candidate === 'object' && 'create' in candidate && typeof (candidate as Record<string, unknown>).create === 'function') {
    return candidate as BuiltInLanguageModelStatic;
  }
  return null;
}

/**
 * Progressive-enhancement adapter for Chrome's zero-bundle Built-in AI (`LanguageModel` / Gemini Nano).
 * Always returns `isAvailable() === false` on unsupported browsers or hardware without throwing.
 */
export function createChromeBuiltInAiAdapter(options: {
  languageModel?: BuiltInLanguageModelStatic | null;
} = {}): SlmToolProposalAdapter {
  return {
    id: 'chrome-built-in-language-model-v1',
    source: 'built-in-ai',
    async isAvailable() {
      const api = resolveBuiltInLanguageModel(options.languageModel);
      if (!api) return false;
      if (typeof api.availability !== 'function') return true;
      try {
        const status = await api.availability();
        return status === 'available' || status === 'readily';
      } catch {
        return false;
      }
    },
    async propose({ query, tools, systemPrompt, signal }) {
      const api = resolveBuiltInLanguageModel(options.languageModel);
      if (!api || signal.aborted) return null;
      const session = await api.create({
        systemPrompt,
        initialPrompts: [{ role: 'system', content: systemPrompt }],
      });
      try {
        const catalog = tools.map(tool => ({
          name: tool.name,
          description: tool.description,
          inputSchema: tool.jsonSchema,
        }));
        const promptText = `Tools:\n${JSON.stringify(catalog)}\n\nUser command:\n${query}`;
        const rawText = await session.prompt(promptText, {
          signal,
          responseConstraint: RESPONSE_JSON_SCHEMA,
        });
        const parsedJson = JSON.parse(rawText);
        return RawSlmProposalSchema.parse(parsedJson);
      } catch {
        return null;
      } finally {
        session.destroy?.();
      }
    },
  };
}

/**
 * Isolated WebGPU SLM adapter (e.g., FunctionGemma-270M via ONNX Runtime Web / Transformers.js in a Web Worker).
 * Enforces a GPU frame-budget guard so local ML inference never steals frames from a running WebGPU UI canvas.
 */
export function createWebGpuSlmAdapter(options: {
  id?: string;
  isAvailable?: () => Promise<boolean> | boolean;
  workerInvoke: (request: {
    query: string;
    tools: ReadonlyArray<{ name: string; description: string; inputSchema: Record<string, unknown> }>;
    systemPrompt: string;
    signal: AbortSignal;
  }) => Promise<unknown>;
  fallbackInvoke?: (request: {
    query: string;
    tools: ReadonlyArray<{ name: string; description: string; inputSchema: Record<string, unknown> }>;
    systemPrompt: string;
    signal: AbortSignal;
  }) => Promise<unknown>;
  getFrameRate?: () => number;
  minFps?: number;
}): SlmToolProposalAdapter {
  const minFps = z.number().finite().min(15).max(120).parse(options.minFps ?? 50);

  return {
    id: options.id ?? 'webgpu-slm-worker-v1',
    source: 'webgpu-slm',
    async isAvailable() {
      if (options.isAvailable) return Boolean(await options.isAvailable());
      return true;
    },
    async propose({ query, tools, systemPrompt, signal }) {
      if (signal.aborted) return null;
      const catalog = tools.map(tool => ({
        name: tool.name,
        description: tool.description,
        inputSchema: tool.jsonSchema,
      }));
      const gpuUnderLoad = options.getFrameRate !== undefined && options.getFrameRate() < minFps;
      const invoker = gpuUnderLoad ? options.fallbackInvoke : options.workerInvoke;
      if (!invoker) return null;
      try {
        const raw = await invoker({ query, tools: catalog, systemPrompt, signal });
        const parsed = RawSlmProposalSchema.safeParse(raw);
        return parsed.success ? parsed.data : null;
      } catch {
        return null;
      }
    },
  };
}

function hasRequiredSchemaProperties(schema: Record<string, unknown>): boolean {
  const required = schema.required;
  return Array.isArray(required) && required.length > 0;
}

function validateAgainstAllowlist(
  proposal: RawSlmProposal | null,
  tools: readonly AgentToolDescriptor[],
  source: SlmToolProposalAdapter['source'],
): { match: SemanticRouteMatch | null; rejected: boolean } {
  if (!proposal || proposal.toolName === null) return { match: null, rejected: false };
  const tool = tools.find(item => item.name === proposal.toolName);
  if (!tool) return { match: null, rejected: true };
  const parsedArgs = tool.inputSchema.safeParse(proposal.parameters);
  if (!parsedArgs.success) return { match: null, rejected: true };
  return {
    match: {
      tool,
      score: clampScore(proposal.confidence),
      matchedTerms: [],
      source,
      parameters: parsedArgs.data as Record<string, unknown>,
    },
    rejected: false,
  };
}

async function runWithTimeout<T>(
  budgetMs: number,
  task: (signal: AbortSignal) => Promise<T>,
): Promise<T | null> {
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      task(controller.signal),
      new Promise<null>(resolve => {
        timer = setTimeout(() => {
          controller.abort();
          resolve(null);
        }, budgetMs);
      }),
    ]);
  } catch {
    return null;
  } finally {
    if (timer !== undefined) clearTimeout(timer);
  }
}

export interface ProgressiveIntentRouter {
  route(query: string, topK?: number): Promise<SemanticRouteResult>;
}

/**
 * Tier 2 Progressive Semantic & On-Device SLM Router Cascade:
 *  2a. Zero-dep Lexical BM25/Trigram + optional Model2Vec static embedding (< 2ms CPU)
 *  2b-1. Chrome Built-in AI (`LanguageModel`, 0 KB download)
 *  2b-2. Optional WebGPU SLM Worker (e.g. FunctionGemma-270M) with GPU frame-budget guard
 *  2c. Opt-in Cloud Escalation (disabled by default!)
 *
 * Every model output is validated strictly against the policy-filtered allowlist and
 * Zod `inputSchema`; hallucinated tools or invalid arguments are rejected fail-closed.
 */
export function createProgressiveIntentRouter(options: {
  readonly tools: readonly AgentToolDescriptor[];
  readonly profile?: CompiledRoutingProfile;
  readonly lexical?: LexicalToolRouter;
  readonly embedding?: EmbeddingToolRouter;
  readonly builtInAi?: SlmToolProposalAdapter;
  readonly webGpuSlm?: SlmToolProposalAdapter;
  readonly cloudEscalation?: SlmToolProposalAdapter;
  readonly allowCloudEscalation?: boolean;
  readonly highConfidenceThreshold?: number;
  readonly budgetMs?: number;
  readonly now?: () => number;
}): ProgressiveIntentRouter {
  const profile = options.profile ?? DEFAULT_ROUTING_PROFILE;
  const lexical = options.lexical ?? createLexicalToolRouter(options.tools, { profile });
  const highConfidenceThreshold = z.number().finite().min(0.4).max(1).parse(options.highConfidenceThreshold ?? 0.78);
  const budgetMs = z.number().int().min(50).max(30_000).parse(options.budgetMs ?? 1500);
  const allowCloud = Boolean(options.allowCloudEscalation);
  const now = options.now ?? (() => (typeof performance !== 'undefined' ? performance.now() : Date.now()));

  return {
    async route(query: string, topK = 3): Promise<SemanticRouteResult> {
      const started = now();
      if (!query.trim() || options.tools.length === 0) {
        return { matches: [], top: null, ambiguous: false, latencyMs: Math.max(0, now() - started), rejectedProposals: 0 };
      }

      // Stage 2a: Fast local lexical + optional Model2Vec embedding fusion (<2ms).
      const lexResult = lexical.route(query, topK);
      let baseMatches = [...lexResult.matches];

      if (options.embedding) {
        const embResult = await options.embedding.route(query, topK);
        const merged = new Map<string, SemanticRouteMatch>();
        for (const match of baseMatches) merged.set(match.tool.name, match);
        for (const match of embResult.matches) {
          const prev = merged.get(match.tool.name);
          if (!prev) {
            merged.set(match.tool.name, match);
          } else {
            merged.set(match.tool.name, {
              tool: match.tool,
              score: clampScore(0.45 * prev.score + 0.55 * match.score),
              matchedTerms: prev.matchedTerms,
              source: 'embedding',
            });
          }
        }
        baseMatches = Array.from(merged.values())
          .sort((a, b) => b.score - a.score || (a.tool.name < b.tool.name ? -1 : 1))
          .slice(0, Math.max(1, topK));
      }

      const fastTop = baseMatches[0] ?? null;
      const fastSecond = baseMatches[1] ?? null;
      const fastAmbiguous = Boolean(
        fastTop && fastSecond && fastTop.score - fastSecond.score < profile.lexicalWeights.ambiguityGap,
      );
      const needsParameterExtraction = Boolean(fastTop && hasRequiredSchemaProperties(fastTop.tool.jsonSchema));

      if (fastTop && fastTop.score >= highConfidenceThreshold && !fastAmbiguous && !needsParameterExtraction) {
        return {
          matches: Object.freeze(baseMatches),
          top: fastTop,
          ambiguous: false,
          latencyMs: Math.max(0, now() - started),
          rejectedProposals: 0,
        };
      }

      // Stage 2b & 2c: Progressive SLM / opt-in cloud cascade with strict Zod validation.
      const adapters: SlmToolProposalAdapter[] = [];
      if (options.builtInAi) adapters.push(options.builtInAi);
      if (options.webGpuSlm) adapters.push(options.webGpuSlm);
      if (allowCloud && options.cloudEscalation) adapters.push(options.cloudEscalation);

      let rejectedProposals = 0;
      for (const adapter of adapters) {
        const remainingBudget = budgetMs - Math.max(0, now() - started);
        if (remainingBudget <= 10) break;
        const available = await adapter.isAvailable();
        if (!available) continue;

        const raw = await runWithTimeout(remainingBudget, signal =>
          adapter.propose({
            query,
            tools: options.tools,
            systemPrompt: profile.systemPrompt,
            signal,
          }),
        );
        const { match, rejected } = validateAgainstAllowlist(raw, options.tools, adapter.source);
        if (rejected) {
          rejectedProposals += 1;
          continue;
        }
        if (match) {
          const remaining = baseMatches.filter(item => item.tool.name !== match.tool.name);
          const ordered = [match, ...remaining].slice(0, Math.max(1, topK));
          return {
            matches: Object.freeze(ordered),
            top: match,
            ambiguous: false,
            latencyMs: Math.max(0, now() - started),
            rejectedProposals,
          };
        }
      }

      return {
        matches: Object.freeze(baseMatches),
        top: fastTop,
        ambiguous: fastAmbiguous || rejectedProposals > 0,
        latencyMs: Math.max(0, now() - started),
        rejectedProposals,
      };
    },
  };
}

/**
 * Converts a SemanticRouteMatch into a normalized IntentCandidate ready for
 * Tier 1 (`bandit.decide(..., { explicitUserSubmit: true })`) and `@fluidshift/react/intent`.
 */
export function routeMatchToIntentCandidate(
  match: SemanticRouteMatch,
  at: number,
  surfaceState?: string,
): IntentCandidate {
  const safeAt = z.number().finite().nonnegative().parse(at);
  return {
    schemaVersion: 1,
    detectorId: `semantic-${match.source}-v1`,
    intent: `command:${match.tool.name}`,
    channel: 'semantic',
    targetIds: [match.tool.name],
    score: clampScore(match.score),
    contextKey: buildContextKey(`command:${match.tool.name}`, surfaceState),
    explanation: `Matched command tool "${match.tool.name}" via ${match.source} router (score ${match.score.toFixed(2)}).`,
    evidenceCount: Math.max(1, match.matchedTerms.length),
    at: safeAt,
    expiresAt: safeAt + 30_000,
  };
}
