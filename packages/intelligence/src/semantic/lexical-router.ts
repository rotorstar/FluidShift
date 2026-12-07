import type { AgentToolDescriptor } from '@fluidshift/core/agent-tools';
import { clampScore } from '../signals/types';
import { DEFAULT_ROUTING_PROFILE, type CompiledRoutingProfile } from './compiled-routing-profile';

export type SemanticRouteSource = 'lexical' | 'embedding' | 'built-in-ai' | 'webgpu-slm' | 'cloud';

export interface SemanticRouteMatch {
  readonly tool: AgentToolDescriptor;
  readonly score: number;
  readonly matchedTerms: readonly string[];
  readonly source: SemanticRouteSource;
  readonly parameters?: Readonly<Record<string, unknown>>;
}

export interface SemanticRouteResult {
  readonly matches: readonly SemanticRouteMatch[];
  readonly top: SemanticRouteMatch | null;
  readonly ambiguous: boolean;
  readonly latencyMs: number;
  readonly rejectedProposals?: number;
}

export interface LexicalToolRouter {
  route(query: string, topK?: number): SemanticRouteResult;
}

export function normalizeSemanticText(input: string): string {
  return input
    .toLowerCase()
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9_-]+/g, ' ')
    .trim();
}

export function tokenizeSemanticText(input: string, synonymLookup: ReadonlyMap<string, string>): string[] {
  const normalized = normalizeSemanticText(input);
  if (!normalized) return [];
  const rawTokens = normalized.split(/[\s_-]+/).filter(token => token.length >= 2);
  const expanded: string[] = [];
  for (const token of rawTokens) {
    expanded.push(token);
    const canonical = synonymLookup.get(token);
    if (canonical && canonical !== token) expanded.push(canonical);
  }
  return expanded;
}

function trigrams(text: string): Set<string> {
  const padded = `  ${text}  `;
  const result = new Set<string>();
  for (let i = 0; i <= padded.length - 3; i++) {
    result.add(padded.slice(i, i + 3));
  }
  return result;
}

function buildSynonymLookup(profile: CompiledRoutingProfile): Map<string, string> {
  const map = new Map<string, string>();
  for (const [canonical, variants] of Object.entries(profile.bilingualSynonyms)) {
    const normCanonical = normalizeSemanticText(canonical);
    map.set(normCanonical, normCanonical);
    for (const variant of variants) {
      map.set(normalizeSemanticText(variant), normCanonical);
    }
  }
  return map;
}

function extractSchemaTerms(schema: Record<string, unknown>): string {
  const terms: string[] = [];
  const properties = schema.properties;
  if (properties && typeof properties === 'object' && !Array.isArray(properties)) {
    for (const [key, value] of Object.entries(properties as Record<string, unknown>)) {
      terms.push(key);
      if (value && typeof value === 'object' && !Array.isArray(value)) {
        const desc = (value as Record<string, unknown>).description;
        if (typeof desc === 'string') terms.push(desc);
        const enumValues = (value as Record<string, unknown>).enum;
        if (Array.isArray(enumValues)) {
          for (const item of enumValues) {
            if (typeof item === 'string') terms.push(item);
          }
        }
      }
    }
  }
  return terms.join(' ');
}

/**
 * Zero-dependency bilingual (DE/EN) BM25 + character-trigram semantic router.
 * Operates exclusively on policy-filtered AgentToolDescriptors so disallowed
 * tools can never enter the search index. Runs in <1ms on CPU.
 */
export function createLexicalToolRouter(
  tools: readonly AgentToolDescriptor[],
  options: { profile?: CompiledRoutingProfile; now?: () => number } = {},
): LexicalToolRouter {
  const profile = options.profile ?? DEFAULT_ROUTING_PROFILE;
  const now = options.now ?? (() => (typeof performance !== 'undefined' ? performance.now() : Date.now()));
  const synonymLookup = buildSynonymLookup(profile);

  const docs = tools.map(tool => {
    const text = `${tool.name} ${tool.description} ${extractSchemaTerms(tool.jsonSchema)}`;
    const normalized = normalizeSemanticText(text);
    const tokens = tokenizeSemanticText(text, synonymLookup);
    const termFreq = new Map<string, number>();
    for (const token of tokens) termFreq.set(token, (termFreq.get(token) ?? 0) + 1);
    return {
      tool,
      normalized,
      tokens,
      termFreq,
      trigrams: trigrams(normalized),
    };
  });

  const docCount = Math.max(docs.length, 1);
  const avgDocLen = docs.reduce((sum, doc) => sum + doc.tokens.length, 0) / docCount || 1;
  const docFreq = new Map<string, number>();
  for (const doc of docs) {
    for (const term of doc.termFreq.keys()) {
      docFreq.set(term, (docFreq.get(term) ?? 0) + 1);
    }
  }

  return {
    route(query: string, topK = 3): SemanticRouteResult {
      const started = now();
      const normalizedQuery = normalizeSemanticText(query);
      if (!normalizedQuery || docs.length === 0) {
        return { matches: [], top: null, ambiguous: false, latencyMs: Math.max(0, now() - started) };
      }

      const queryTokens = Array.from(new Set(tokenizeSemanticText(query, synonymLookup)));
      const queryTrigrams = trigrams(normalizedQuery);
      const k1 = 1.2;
      const b = 0.75;

      const rawScored = docs.map(doc => {
        let bm25 = 0;
        let maxPossible = 0;
        const matchedTerms: string[] = [];

        for (const term of queryTokens) {
          const df = docFreq.get(term) ?? 0;
          const idf = Math.log(1 + (docCount - df + 0.5) / (df + 0.5));
          const idealNumerator = 1 * (k1 + 1);
          const idealDenom = 1 + k1 * (1 - b + b * 1);
          maxPossible += idf * (idealNumerator / idealDenom);

          const tf = doc.termFreq.get(term) ?? 0;
          if (tf > 0) {
            matchedTerms.push(term);
            const denom = tf + k1 * (1 - b + b * (doc.tokens.length / avgDocLen));
            bm25 += idf * ((tf * (k1 + 1)) / denom);
          }
        }

        const tokenScore = maxPossible > 0 ? Math.min(1, bm25 / maxPossible) : 0;

        let sharedTrigrams = 0;
        for (const gram of queryTrigrams) {
          if (doc.trigrams.has(gram)) sharedTrigrams += 1;
        }
        const trigramCoverage = queryTrigrams.size > 0 ? sharedTrigrams / queryTrigrams.size : 0;
        const exactNameBonus = doc.normalized.includes(normalizedQuery) ? 0.15 : 0;

        const combined = clampScore(
          profile.lexicalWeights.tokenWeight * tokenScore
          + profile.lexicalWeights.trigramWeight * trigramCoverage
          + exactNameBonus,
        );

        return {
          tool: doc.tool,
          score: combined,
          matchedTerms,
          source: 'lexical' as const,
        };
      });

      rawScored.sort((a, bItem) => bItem.score - a.score || (a.tool.name < bItem.tool.name ? -1 : 1));
      const positive = rawScored.filter(item => item.score > 0.12).slice(0, Math.max(1, topK));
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
