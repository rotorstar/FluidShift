# FluidShift

**Deterministic UI state authority, a default-deny Agent Bridge for human-in-the-loop AI interfaces, and a replayable WebGPU/Three.js transition studio — built in TypeScript.**

**Alpha** · [MIT license](LICENSE) · Deutsch / English / Français · [Contributing](CONTRIBUTING.md) · [Security Policy](SECURITY.md)

---

## Why FluidShift?

Modern web applications increasingly combine two hard problems:

1. **Letting AI agents interact with live UI safely.** Calling UI mutations directly from LLM outputs breaks user focus, leaks sensitive fields, bypasses authorization, and leaves state inconsistent when a user is typing.
2. **Keeping complex view transitions inspectable and deterministic.** When a dense workspace transforms between a table, cards, a dependency graph, a comparison, and a proportional atlas, teams need stable object identities, pauseable/scrubbable replay, and verifiable behavior across viewports and locales.

FluidShift solves these as **two cleanly decoupled layers**:

- **Renderer-agnostic Core + React DOM adapter (`@fluidshift/core`, `@fluidshift/react/dom`)** — zero Three.js, zero WebGPU, zero WASM. Use typed statecharts, atomic transactions, sensitive-field redaction, **Manual / Hybrid / Auto** agent policies, pluggable intent recognizers, and an **AI SDK / AG-UI / MCP-compatible tool exporter** inside any standard React/Next.js DOM app (including React `<ViewTransition>`).
- **Optional WebGPU/TSL Transition & Replay Studio (`@fluidshift/webgpu`, `@fluidshift/effects`, `@fluidshift/gpu-kernels`, `apps/studio`)** — Three.js WebGPU + WebGL2 fallback, TypeGPU SDF/refraction shaders, `@pmndrs/glyph` MSDF text, a synchronized native accessibility/IME DOM bridge, deterministic versioned replay clips, and optional budget-capped multimodal AI design review.

---

## Honest Status: What Works Today vs. Planned

| Capability | Status | Scope & Limits |
| --- | --- | --- |
| **Core Statecharts, Atomic Transactions & Redacted Trace** (`@fluidshift/core`) | Working | Strict Zod contracts, XState-backed transitions, immutable snapshots, sensitive-field redaction, zero DOM/GPU dependency. |
| **Default-Deny `FluidAgentBridge`, Tool Exporter & WebMCP** (`@fluidshift/core`) | Working | Scope/revision/TTL/policy checks, `manual` / `hybrid` / `auto` control modes, active-input protection, idempotent host actions, policy-filtered tool schema export for Vercel AI SDK / AG-UI / MCP, and progressive W3C **WebMCP** (`@fluidshift/core/webmcp` via `document.modelContext.registerTool`). |
| **React DOM & Intent Hooks** (`@fluidshift/react/dom`, `@fluidshift/react/intent`) | Working | Zero-GPU React bindings with automatic focus/IME protection, `<ViewTransition>` helper, non-blocking ambient intent cues, and 10-second undo feedback loop. [DOM Quickstart](examples/react-dom-quickstart/src/App.tsx) |
| **Cascaded Neuro-Symbolic Intent Engine** (`@fluidshift/intelligence/{signals,bandit,semantic}`) | Working (Alpha) | Tree-shakeable local-first tiers: Tier 0 deterministic behavioral & kinematic signals (`compare`, filter-thrashing, backtrack friction, ballistic pointer prefetch), Tier 1 seeded online Contextual Bandit interruption gate (`Beta(1,3)` prior, focus/IME guard, zero-network local persistence), Tier 2 bilingual lexical/Model2Vec router + progressive Chrome `LanguageModel` / WebGPU SLM worker cascade (strict Zod allowlist validation), and offline DSPy `GEPA` optimizer script. [Holdout v1](docs/qa/2026-11-23-intent/evaluation.json) · [Holdout v2](tests/evaluations/multi-intent-holdout-v2.json) |
| **WebGPU / WebGL2 Surface, TypeGPU Shaders & Replay Studio** (`@fluidshift/webgpu`, `apps/studio`) | Experimental Alpha | 6 deterministic transition effects, pause/reverse-scrub replay (v2–v5), live DE/EN/FR switching while paused, native a11y/input bridge, local SQLite drafts & budget-bounded optional OpenAI/Gateway review. |
| **Cloud Personalization & Hosted Model Weights** | Out of core scope | FluidShift stays local-first with zero bundled ML weights; optional Model2Vec vectors, WebGPU SLMs, or cloud escalation are plugged in explicitly by the host app. See [Feature Status](docs/feature-status.md). |

---

## Quick Start 1: Renderer-Agnostic DOM + Policy-Gated Agent (No WebGPU)

If you want safe AI-driven UI state transitions inside an existing React/Tailwind/Next.js app without loading Three.js or WebGPU:

```tsx
import { createFluidRuntime, createFluidAgentBridge, defineAgentLocalAction, exportAgentToolDefinitions } from '@fluidshift/core';
import { FluidDomProvider, useFluidDom, useFluidDomInputGuard } from '@fluidshift/react/dom';
```

See the complete runnable example in [examples/react-dom-quickstart/src/App.tsx](examples/react-dom-quickstart/src/App.tsx). It demonstrates:
- Manual, Hybrid (human approval required), and Auto policies on the same flow
- Automatic blocking of agent transitions while a user is typing or focused on a form field
- Policy-filtered tool definitions that can be handed straight to Vercel AI SDK, MCP, or AG-UI agents

---

## Quick Start 2: Run FluidShift Studio Locally (No API Key Required)

You need Node.js 24+, npm, and a browser with WebGPU or WebGL2 support.

```sh
git clone https://github.com/rotorstar/FluidShift.git
cd FluidShift
npm ci
npm run dev --workspace @fluidshift/studio -- --port 3010
```

Open Studio in [English](http://127.0.0.1:3010/en), [Deutsch](http://127.0.0.1:3010/de) or [Français](http://127.0.0.1:3010/fr). The workspace, transitions, replay inspector, and offline handbooks run locally without any cloud AI account.

![After four module visits, Studio explains why it suggests comparing core and webgpu and offers Compare modules or Dismiss](docs/readme/assets/workspace-intent-offer-en.png)

*Example: Local comparison suggestion in the WebGPU workspace.* [Comparison view](docs/readme/assets/m11-workspace-en.png) · [Browser evidence](docs/qa/2026-11-23-intent/browser.json)

| Sortable module table · German | Cards at phone width · French |
| --- | --- |
| <img src="docs/readme/assets/m11-workspace-de.png" alt="German desktop workspace with a searchable, sortable module table" width="690"> | <img src="docs/readme/assets/m11-workspace-fr.png" alt="French card view of the same workspace at a viewport width of 390 pixels" width="220"> |

<details>
<summary><strong>Table vs. Dependency Map on the same state snapshot</strong></summary>

| Table perspective | Dependency map perspective |
| --- | --- |
| ![Sortable table filtered to five Kernel packages with webgpu selected](docs/readme/assets/workspace-table.jpg) | ![Dependency map of the same five packages with webgpu selected and seven internal dependency links](docs/readme/assets/workspace-map.jpg) |

</details>

### Optional Local AI Review & Authoring

To enable optional server-side AI design review or declarative authoring through the Vercel AI SDK, copy [.env.example](.env.example) to `.env.local` (ignored by Git, permissions `0600`), set `OPENAI_API_KEY` (or configure `FLUID_AI_REVIEW_PROVIDER=vercel-ai-gateway` + `AI_GATEWAY_API_KEY`), optionally adjust `FLUID_SESSION_BUDGET_USD`, and restart Studio. Keys stay strictly server-side, all Studio API routes enforce loopback + CSRF + bounded JSON streams, and token counts are verified before model calls.

---

## Architecture Overview

```mermaid
flowchart LR
    Input["User, Host, or AI Agent"] --> Guard["Default-Deny AgentBridge & Zod Contracts"]
    Guard --> Core["@fluidshift/core (Immutable Snapshot + Revision)"]
    Core --> DOM["@fluidshift/react/dom (HTML + ViewTransition)"]
    Core --> GPU["@fluidshift/webgpu (Three.js + TypeGPU + Glyph)"]
    Core --> Route["Shareable URL State"]
    GPU --> Clip["Deterministic Versioned Clip (v2-v5)"]
    Clip --> Studio["FluidShift Studio Replay & Visual QA"]
```

### Package Tiers

| Tier | Packages | Purpose |
| --- | --- | --- |
| **Public Core** | [`contracts`](packages/contracts), [`core`](packages/core), [`i18n`](packages/i18n), [`intelligence`](packages/intelligence) | Renderer-agnostic schemas, statecharts, `FluidAgentBridge`, tool & WebMCP exporters (`./webmcp`), ICU formatting, modular local-first intent tiers (`./signals`, `./bandit`, `./semantic`). Zero DOM/GPU/WASM/ONNX dependencies. |
| **Public Adapters & GPU** | [`react`](packages/react), [`effects`](packages/effects), [`gpu-kernels`](packages/gpu-kernels), [`webgpu`](packages/webgpu) | Tree-shakeable React DOM (`./dom`), Intent (`./intent`), and WebGPU (`./gpu`) bindings, deterministic motion sampler, TypeGPU SDF/lens/coupling shaders, Three.js surface + native a11y bridge. |
| **Workspace Lab & Tooling** (`private`) | [`apps/studio`](apps/studio), [`cases`](packages/cases), [`server`](packages/server), [`testing`](packages/testing), [`cli`](packages/cli) | Local visual rehearsal & QA studio, synthetic demo cases, local SQLite project/budget server, verification harness, contract CLI. |

---

## Verification, Handbooks & License

```sh
npm run check             # type-check, eslint, and unit tests
npm run build             # compiled dist/ packages and Studio
npm run knowledge:check   # handbook structure, links, and public-boundary check
npm run knowledge:export  # portable offline handbooks
```

- [User Guide (OKF v0.2)](knowledge/public/index.md) · [Engineering Handbook](knowledge/engineering/index.md) · [Why Fluid UI? Trade-offs & Limits](knowledge/engineering/why-fluid.md)
- [Public Source Release Guide](docs/release/public-source.md) · [Acceptance Matrix](docs/acceptance-matrix.md)
- [MIT License](LICENSE) · [Third-Party Notices](THIRD-PARTY-NOTICES.md) · [Security Policy](SECURITY.md)
