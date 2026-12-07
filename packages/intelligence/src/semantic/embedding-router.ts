import type { AgentToolDescriptor } from '@fluidshift/core/agent-tools';
import { clampScore } from '../signals/types';
import { DEFAULT_ROUTING_PROFILE, type CompiledRoutingProfile } from './compiled-routing-profile';
import { normalizeSemanticText, type SemanticRouteMatch, type SemanticRouteResult } from './lexical-router';

export interface StaticEmbeddingProvider {
  readonly id: string;
  embed(text: string): Promise<Float32Array | readonly number[]> | Float32Array | readonly number[];
}

export interface EmbeddingToolRouter {
  route(query: string, topK?: number): Promise<SemanticRouteResult>;
}

function l2Normalize(vector: Float32Array): Float32Array {
  let normSq = 0;
  for (let i = 0; i < vector.length; i++) normSq += vector[i]! * vector[i]!;
  const norm = Math.sqrt(normSq);
  if (norm <= 1e-12) return vector;
  for (let i = 0; i < vector.length; i++) vector[i] = vector[i]! / norm;
  return vector;
}

function toFloat32(values: Float32Array | readonly number[]): Float32Array {
  return values instanceof Float32Array ? values : Float32Array.from(values);
}

export function cosineSimilarity(a: Float32Array, b: Float32Array): number {
  const len = Math.min(a.length, b.length);
  if (len === 0) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < len; i++) {
    const va = a[i]!;
    const vb = b[i]!;
    dot += va * vb;
    normA += va * va;
    normB += vb * vb;
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom > 1e-12 ? dot / denom : 0;
}

/**
 * Pure-TS Model2Vec-compatible static lookup-table embedder.
 * Accepts pre-distilled token vectors (e.g. from potion-base-2M or custom domain distillation),
 * performs mean pooling + L2 normalization on CPU in microseconds with zero ML runtime dependencies.
 */
export function createModel2VecStaticProvider(
  vocabulary: Readonly<Record<string, readonly number[]>>,
  options: { id?: string; dimensions?: number } = {},
): StaticEmbeddingProvider {
  const entries = Object.entries(vocabulary);
  const firstDim = entries[0]?.[1].length ?? 0;
  const dims = options.dimensions ?? firstDim;
  const normalizedVocab = new Map<string, Float32Array>();
  for (const [token, vec] of entries) {
    normalizedVocab.set(normalizeSemanticText(token), Float32Array.from(vec));
  }

  return {
    id: options.id ?? 'model2vec-static-v1',
    embed(text: string): Float32Array {
      const out = new Float32Array(dims);
      if (dims === 0) return out;
      const tokens = normalizeSemanticText(text).split(/[\s_-]+/).filter(Boolean);
      let hits = 0;
      for (const token of tokens) {
        const vec = normalizedVocab.get(token);
        if (!vec) continue;
        hits += 1;
        for (let i = 0; i < Math.min(dims, vec.length); i++) {
          out[i] = out[i]! + vec[i]!;
        }
      }
      if (hits > 0) {
        for (let i = 0; i < dims; i++) out[i] = out[i]! / hits;
      }
      return l2Normalize(out);
    },
  };
}

/**
 * Lazy on-device embedding router over policy-filtered AgentToolDescriptors.
 * Embeds tool centroids once on first call and performs pure-JS cosine ranking.
 */
export function createEmbeddingToolRouter(
  tools: readonly AgentToolDescriptor[],
  provider: StaticEmbeddingProvider,
  options: { profile?: CompiledRoutingProfile; now?: () => number } = {},
): EmbeddingToolRouter {
  const profile = options.profile ?? DEFAULT_ROUTING_PROFILE;
  const now = options.now ?? (() => (typeof performance !== 'undefined' ? performance.now() : Date.now()));
  let centroids: Array<{ tool: AgentToolDescriptor; vector: Float32Array }> | null = null;

  async function ensureCentroids() {
    if (centroids) return centroids;
    const computed: Array<{ tool: AgentToolDescriptor; vector: Float32Array }> = [];
    for (const tool of tools) {
      const raw = await provider.embed(`${tool.name} ${tool.description}`);
      computed.push({ tool, vector: l2Normalize(toFloat32(raw)) });
    }
    centroids = computed;
    return computed;
  }

  return {
    async route(query: string, topK = 3): Promise<SemanticRouteResult> {
      const started = now();
      if (!query.trim() || tools.length === 0) {
        return { matches: [], top: null, ambiguous: false, latencyMs: Math.max(0, now() - started) };
      }

      const index = await ensureCentroids();
      const queryVec = l2Normalize(toFloat32(await provider.embed(query)));
      const matches: SemanticRouteMatch[] = index.map(({ tool, vector }) => {
        const sim = cosineSimilarity(queryVec, vector);
        // Map non-negative cosine similarity cleanly into [0, 1].
        const score = clampScore(Math.max(0, sim));
        return { tool, score, matchedTerms: [], source: 'embedding' };
      });

      matches.sort((a, b) => b.score - a.score || (a.tool.name < b.tool.name ? -1 : 1));
      const positive = matches.filter(item => item.score > 0.15).slice(0, Math.max(1, topK));
      const top = positive[0] ?? null;
      const second = positive[1] ?? null;
      const ambiguous = Boolean(top && second && top.score - second.score < profile.lexicalWeights.ambiguityGap);

      return {
        matches: Object.freeze(positive),
        top,
        ambiguous,
        latencyMs: Math.max(0, now() - started),
      };
    },
  };
}
