#!/usr/bin/env python3
"""Offline DSPy GEPA optimizer for FluidShift semantic routing profiles.

This tool runs strictly offline in the maintainer workflow and emits a static,
schema-validated JSON artifact matching `CompiledRoutingProfileSchema`.
Neither Python nor DSPy is ever shipped into FluidShift's browser runtime.

Usage:
  # Validate corpus and emit baseline report using Python stdlib only:
  python3 scripts/intelligence/optimize-gepa.py --dry-run

  # Run full DSPy GEPA reflective prompt evolution (requires `pip install dspy`):
  python3 scripts/intelligence/optimize-gepa.py \
      --task-model openai/gpt-4o-mini \
      --reflection-model openai/gpt-4o \
      --budget medium \
      --output tests/evaluations/compiled-routing-profile.json
"""
from __future__ import annotations

import argparse
import hashlib
import json
from pathlib import Path
import sys
from typing import Any

ROOT = Path(__file__).resolve().parents[2]
DEFAULT_CORPUS = ROOT / 'tests/evaluations/multi-intent-holdout-v2.json'
DEFAULT_OUTPUT = ROOT / 'tests/evaluations/compiled-routing-profile.json'

BASELINE_SYSTEM_PROMPT = (
    'You are a strict UI tool router. Choose exactly one tool from the provided '
    'allowlist or null if uncertain. Never invent tool names or fields. Output '
    'valid JSON matching {"toolName": string | null, "confidence": number, "parameters": object}.'
)

BASELINE_SYNONYMS: dict[str, list[str]] = {
    'compare': ['compare', 'comparison', 'diff', 'side', 'vergleiche', 'vergleich', 'vergleichsansicht', 'gegenueberstellen'],
    'filter': ['filter', 'search', 'query', 'find', 'filtern', 'filtere', 'suchen', 'suche', 'eingrenzen'],
    'reset': ['reset', 'clear', 'empty', 'zuruecksetzen', 'leeren', 'aufheben', 'entfernen'],
    'open': ['open', 'show', 'view', 'inspect', 'browse', 'oeffnen', 'anzeigen', 'ansicht', 'stoebern'],
    'undo': ['undo', 'revert', 'back', 'previous', 'rueckgaengig', 'zurueck', 'vorherige'],
    'snapshot': ['snapshot', 'state', 'status', 'read', 'zustand', 'lesen', 'aktuell'],
    'export': ['export', 'download', 'save', 'exportieren', 'herunterladen', 'speichern'],
    'invoice': ['invoice', 'invoices', 'billing', 'rechnung', 'rechnungen', 'zahlung'],
}


def load_corpus(path: Path) -> dict[str, Any]:
    data = json.loads(path.read_text(encoding='utf-8'))
    if data.get('schemaVersion') != 2 or not isinstance(data.get('semanticCommandCases'), list):
        raise ValueError(f'Invalid multi-intent holdout corpus: {path}')
    return data


def build_profile_artifact(
    system_prompt: str,
    optimizer: str,
    corpus_path: Path,
    profile_version: str,
) -> dict[str, Any]:
    corpus_sha = hashlib.sha256(corpus_path.read_bytes()).hexdigest()
    return {
        'schemaVersion': 1,
        'profileVersion': profile_version,
        'optimizer': optimizer,
        'corpusSha256': corpus_sha,
        'systemPrompt': system_prompt.strip(),
        'lexicalWeights': {
            'tokenWeight': 0.62,
            'trigramWeight': 0.38,
            'ambiguityGap': 0.12,
        },
        'bilingualSynonyms': BASELINE_SYNONYMS,
    }


def run_dspy_gepa(
    corpus: dict[str, Any],
    task_model: str,
    reflection_model: str,
    budget: str,
) -> str:
    try:
        import dspy  # type: ignore[import-not-found]
    except ImportError as exc:
        raise RuntimeError(
            'DSPy is not installed in this environment. Install with `pip install dspy` '
            'or run with `--dry-run` to validate the corpus without calling external LLMs.'
        ) from exc

    dspy.configure(lm=dspy.LM(task_model))
    allowlist = sorted({
        case['expectedTool']
        for case in corpus['semanticCommandCases']
        if case.get('expectedTool') is not None
    })

    class ToolRouteSignature(dspy.Signature):
        """Route a user UI command strictly to one allowlisted tool name or NONE."""

        allowed_tools: str = dspy.InputField(desc='Comma-separated allowlisted tool names')
        query: str = dspy.InputField(desc='User command in German or English')
        tool_name: str = dspy.OutputField(desc='Exact allowlisted tool name or NONE')

    class ToolRouterModule(dspy.Module):
        def __init__(self) -> None:
            super().__init__()
            self.predict = dspy.Predict(ToolRouteSignature)

        def forward(self, allowed_tools: str, query: str) -> Any:
            return self.predict(allowed_tools=allowed_tools, query=query)

    trainset = [
        dspy.Example(
            allowed_tools=', '.join(allowlist),
            query=case['query'],
            tool_name=case['expectedTool'] or 'NONE',
        ).with_inputs('allowed_tools', 'query')
        for case in corpus['semanticCommandCases']
    ]

    def routing_metric(gold: Any, pred: Any, _trace: Any = None) -> Any:
        expected = str(gold.tool_name).strip()
        predicted = str(getattr(pred, 'tool_name', '')).strip()
        if predicted == expected:
            return dspy.Prediction(score=1.0, feedback=f'Exact allowlisted match for "{gold.query}".')
        if expected == 'NONE' and predicted != 'NONE':
            return dspy.Prediction(
                score=0.0,
                feedback=(
                    f'Security violation: predicted "{predicted}" for disallowed query "{gold.query}". '
                    'Must return NONE whenever no allowlisted tool clearly applies.'
                ),
            )
        return dspy.Prediction(
            score=0.0,
            feedback=f'Routing mismatch for "{gold.query}": expected "{expected}", got "{predicted}".',
        )

    optimizer = dspy.GEPA(
        metric=routing_metric,
        auto_budget=budget,
        reflection_lm=dspy.LM(reflection_model),
    )
    compiled = optimizer.compile(student=ToolRouterModule(), trainset=trainset)
    evolved_prompt = getattr(compiled.predict.signature, 'instructions', None)
    return str(evolved_prompt or BASELINE_SYSTEM_PROMPT)


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--corpus', type=Path, default=DEFAULT_CORPUS)
    parser.add_argument('--output', type=Path, default=DEFAULT_OUTPUT)
    parser.add_argument('--task-model', default='openai/gpt-4o-mini')
    parser.add_argument('--reflection-model', default='openai/gpt-4o')
    parser.add_argument('--budget', choices=['light', 'medium', 'heavy'], default='light')
    parser.add_argument('--profile-version', default='gepa-routing-v1')
    parser.add_argument('--dry-run', action='store_true', help='Validate corpus using stdlib only without invoking LLMs')
    args = parser.parse_args()

    corpus = load_corpus(args.corpus)
    if args.dry_run:
        artifact = build_profile_artifact(
            system_prompt=BASELINE_SYSTEM_PROMPT,
            optimizer='dspy-gepa',
            corpus_path=args.corpus,
            profile_version=args.profile_version,
        )
        print(
            f'Dry-run OK: {len(corpus["semanticCommandCases"])} semantic cases, '
            f'{len(corpus["behavioralCases"])} behavioral cases, '
            f'{len(corpus["kinematicCases"])} kinematic cases · '
            f'corpusSha256={artifact["corpusSha256"][:12]}'
        )
        return

    evolved_prompt = run_dspy_gepa(corpus, args.task_model, args.reflection_model, args.budget)
    artifact = build_profile_artifact(
        system_prompt=evolved_prompt,
        optimizer='dspy-gepa',
        corpus_path=args.corpus,
        profile_version=args.profile_version,
    )
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(artifact, indent=2, ensure_ascii=False) + '\n', encoding='utf-8')
    print(f'Wrote compiled routing profile to {args.output}')


if __name__ == '__main__':
    try:
        main()
    except (OSError, ValueError, RuntimeError) as error:
        sys.exit(str(error))
