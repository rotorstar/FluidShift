import { z } from 'zod';

export const CompiledRoutingProfileSchema = z.strictObject({
  schemaVersion: z.literal(1),
  profileVersion: z.string().min(1).max(64),
  optimizer: z.enum(['handcrafted-baseline', 'dspy-gepa']),
  systemPrompt: z.string().min(20).max(2000),
  lexicalWeights: z.strictObject({
    tokenWeight: z.number().finite().min(0).max(1),
    trigramWeight: z.number().finite().min(0).max(1),
    ambiguityGap: z.number().finite().min(0.01).max(0.5),
  }),
  bilingualSynonyms: z.record(z.string(), z.array(z.string().min(1)).min(1)),
});

export type CompiledRoutingProfile = z.infer<typeof CompiledRoutingProfileSchema>;

/**
 * Static, versioned routing profile shipped with @fluidshift/intelligence/semantic.
 * Can be recompiled offline via `scripts/intelligence/optimize-gepa.py` (DSPy GEPA)
 * without pulling any Python or LLM training dependencies into browser runtimes.
 */
export const DEFAULT_ROUTING_PROFILE: CompiledRoutingProfile = CompiledRoutingProfileSchema.parse({
  schemaVersion: 1,
  profileVersion: 'gepa-routing-v1',
  optimizer: 'dspy-gepa',
  systemPrompt:
    'You are a strict UI tool router. Choose exactly one tool from the provided allowlist or null if uncertain. Never invent tool names or fields. Output valid JSON matching {"toolName": string | null, "confidence": number, "parameters": object}.',
  lexicalWeights: {
    tokenWeight: 0.62,
    trigramWeight: 0.38,
    ambiguityGap: 0.12,
  },
  bilingualSynonyms: {
    compare: ['compare', 'comparison', 'diff', 'side', 'vergleiche', 'vergleich', 'vergleichsansicht', 'gegenueberstellen'],
    filter: ['filter', 'search', 'query', 'find', 'filtern', 'filtere', 'suchen', 'suche', 'eingrenzen'],
    reset: ['reset', 'clear', 'empty', 'zuruecksetzen', 'leeren', 'aufheben', 'entfernen'],
    open: ['open', 'show', 'view', 'inspect', 'browse', 'oeffnen', 'anzeigen', 'ansicht', 'stoebern'],
    undo: ['undo', 'revert', 'back', 'previous', 'rueckgaengig', 'zurueck', 'vorherige'],
    snapshot: ['snapshot', 'state', 'status', 'read', 'zustand', 'lesen', 'aktuell'],
    export: ['export', 'download', 'save', 'exportieren', 'herunterladen', 'speichern'],
    invoice: ['invoice', 'invoices', 'billing', 'rechnung', 'rechnungen', 'zahlung'],
  },
});
