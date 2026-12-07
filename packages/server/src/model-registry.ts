import { ReviewError } from './review-policy';

export const DEFAULT_SESSION_BUDGET_MICROS = 350_000;
export const MIN_SESSION_BUDGET_MICROS = 10_000; // $0.01
export const MAX_SESSION_BUDGET_MICROS = 5_000_000; // $5.00

export interface QualifiedOpenAIModelProfile {
  readonly id: string;
  readonly contextWindow: number;
  readonly reviewMaxInputTokens: number;
  readonly authoringMaxInputTokens: number;
  readonly inputRate: number;
  readonly outputRate: number;
  readonly pricingVersion: string;
}

/**
 * Qualified OpenAI models with conservative upper-bound pricing and explicit
 * token ceilings. Add new models here after verifying pricing and Responses API
 * input_tokens support.
 */
export const QUALIFIED_OPENAI_MODELS: Readonly<Record<string, QualifiedOpenAIModelProfile>> = Object.freeze({
  'gpt-6.1-terra': Object.freeze({
    id: 'gpt-6.1-terra',
    contextWindow: 1_050_000,
    reviewMaxInputTokens: 24_000,
    authoringMaxInputTokens: 12_000,
    inputRate: 2.50 / 1e6,
    outputRate: 5.00 / 1e6,
    pricingVersion: 'openai-standard-2026-11-13',
  }),
});

export function resolveQualifiedOpenAIModel(modelId: string): QualifiedOpenAIModelProfile {
  const profile = Object.hasOwn(QUALIFIED_OPENAI_MODELS, modelId) ? QUALIFIED_OPENAI_MODELS[modelId] : undefined;
  if (!profile) {
    throw new ReviewError(
      `OpenAI-Modell „${modelId.slice(0, 64)}“ hat kein qualifiziertes Budgetprofil. Freigegeben: ${Object.keys(QUALIFIED_OPENAI_MODELS).join(', ')}.`,
      503,
    );
  }
  return profile;
}

/**
 * Parses FLUID_SESSION_BUDGET_USD safely (fail-closed on invalid values).
 * Returns micros (1 USD = 1_000_000 micros).
 */
export function parseSessionBudgetMicros(raw = process.env.FLUID_SESSION_BUDGET_USD): number {
  if (raw === undefined || raw.trim() === '') return DEFAULT_SESSION_BUDGET_MICROS;
  const trimmed = raw.trim();
  if (!/^\d+(?:\.\d{1,6})?$/.test(trimmed)) {
    throw new ReviewError('FLUID_SESSION_BUDGET_USD ist ungültig (erwartet Dezimalzahl zwischen 0.01 und 5.00).', 503);
  }
  const usd = Number(trimmed);
  const micros = Math.round(usd * 1e6);
  if (!Number.isSafeInteger(micros) || micros < MIN_SESSION_BUDGET_MICROS || micros > MAX_SESSION_BUDGET_MICROS) {
    throw new ReviewError('FLUID_SESSION_BUDGET_USD muss zwischen 0.01 und 5.00 USD liegen.', 503);
  }
  return micros;
}
