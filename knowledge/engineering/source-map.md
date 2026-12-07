---
type: Coverage Map
title: Quellen und Dokumentationsabdeckung
description: Jede aktive Quelldatei ist belegten Engineering-Konzepten zugeordnet.
audience: engineering
tags:
  - reference
  - generated
status: draft
generated:
  by: process:fluidshift-knowledge-sync
  at: 2026-12-07T10:10:13.000Z
stale_after: 2026-12-02T00:00:00Z
sources:
  - id: implementation
    resource: assets/source-inventory.json
    title: SHA-gebundenes Quellinventar
---

# Quellabdeckung

Das Inventar umfasst Runtime, Studio, Werkzeuge, Tests, Manifeste und kanonische Statusregister. Legacy-Prototyp, installierte Abhängigkeiten und generierte Builddateien sind keine aktive Implementierungsquelle. Ein Konzeptbezug beweist thematische Erschließung, keine vollständige Produktabnahme.[^implementation]

| Quelldatei | SHA-256, gekürzt | Konzepte |
|---|---|---|
| `README.md` | `4475a69e7a54bdc5` | [development-cli](development-cli.md), [architecture](architecture.md) |
| `apps/studio/app/[locale]/layout.tsx` | `b61920771a3e6eda` | [studio](studio.md), [architecture](architecture.md) |
| `apps/studio/app/[locale]/page.tsx` | `779fb1568e832468` | [url-routing](url-routing.md), [workspace-case](workspace-case.md), [studio](studio.md) |
| `apps/studio/app/[locale]/studio/acceptance/page.tsx` | `db763d8c90076c6e` | [url-routing](url-routing.md), [quality-testing](quality-testing.md) |
| `apps/studio/app/[locale]/studio/authoring/page.tsx` | `d757f5c6fb66287e` | [url-routing](url-routing.md), [studio](studio.md), [architecture](architecture.md), [workspace-case](workspace-case.md), [quality-testing](quality-testing.md) |
| `apps/studio/app/[locale]/studio/behaviors/page.tsx` | `f6e1852d5b7361c2` | [url-routing](url-routing.md), [studio](studio.md), [architecture](architecture.md), [workspace-case](workspace-case.md), [quality-testing](quality-testing.md) |
| `apps/studio/app/[locale]/studio/components-qa/page.tsx` | `025af993aef40d05` | [url-routing](url-routing.md), [studio](studio.md), [quality-testing](quality-testing.md), [release-roadmap](release-roadmap.md) |
| `apps/studio/app/[locale]/studio/effects-qa/page.tsx` | `c93e2e4ba6ae51af` | [url-routing](url-routing.md), [rehearsal](rehearsal.md), [quality-testing](quality-testing.md), [performance-lifecycle](performance-lifecycle.md) |
| `apps/studio/app/[locale]/studio/flows/page.tsx` | `7d77dac8952f3207` | [url-routing](url-routing.md), [perspectives](perspectives.md), [studio](studio.md), [state-flows](state-flows.md) |
| `apps/studio/app/[locale]/studio/m7/page.tsx` | `ef025c2724e3ae5b` | [url-routing](url-routing.md), [rehearsal](rehearsal.md), [quality-testing](quality-testing.md), [performance-lifecycle](performance-lifecycle.md) |
| `apps/studio/app/[locale]/studio/m8/page.tsx` | `34dce8f6d5147507` | [url-routing](url-routing.md), [studio](studio.md), [quality-testing](quality-testing.md), [release-roadmap](release-roadmap.md) |
| `apps/studio/app/[locale]/studio/page.tsx` | `324a28697fba8037` | [url-routing](url-routing.md), [user-flows](user-flows.md), [studio](studio.md) |
| `apps/studio/app/[locale]/studio/rehearsal/page.tsx` | `fbad7b58b2028874` | [url-routing](url-routing.md), [rehearsal](rehearsal.md), [studio](studio.md) |
| `apps/studio/app/[locale]/studio/simulations/[caseId]/page.tsx` | `d8f67f01288712c9` | [url-routing](url-routing.md), [simulation-cases](simulation-cases.md) |
| `apps/studio/app/[locale]/studio/transitions/page.tsx` | `55b372d14d92ab1b` | [url-routing](url-routing.md), [effects](effects.md), [studio](studio.md), [quality-testing](quality-testing.md) |
| `apps/studio/app/api/authoring/route.ts` | `ca9f02cd879a7e86` | [url-routing](url-routing.md), [studio](studio.md), [contracts](contracts.md), [security](security.md) |
| `apps/studio/app/api/design-review/route.ts` | `18e4410f8f328ed8` | [url-routing](url-routing.md), [ai-review](ai-review.md), [security](security.md) |
| `apps/studio/app/api/evidence/route.ts` | `020330802bcde0ca` | [url-routing](url-routing.md), [quality-testing](quality-testing.md), [security](security.md) |
| `apps/studio/app/api/local-project/route.ts` | `ccc540f157b0fc93` | [url-routing](url-routing.md), [data-actions](data-actions.md), [studio](studio.md), [security](security.md) |
| `apps/studio/app/api/validate/route.ts` | `ceb2951257fe6ef5` | [url-routing](url-routing.md), [contracts](contracts.md), [security](security.md) |
| `apps/studio/app/error.tsx` | `4291d554410a9e3b` | [studio](studio.md), [architecture](architecture.md) |
| `apps/studio/app/globals.css` | `7881bfbb2ca43df0` | [studio](studio.md), [architecture](architecture.md) |
| `apps/studio/app/layout.tsx` | `44075c83d588cbd9` | [studio](studio.md), [architecture](architecture.md) |
| `apps/studio/app/not-found.tsx` | `18d95d44ded37f00` | [studio](studio.md), [architecture](architecture.md) |
| `apps/studio/app/page.tsx` | `1d78d6b4eb3aee2f` | [url-routing](url-routing.md), [workspace-case](workspace-case.md), [studio](studio.md) |
| `apps/studio/app/studio/acceptance/page.tsx` | `49cbeedc702ea89b` | [url-routing](url-routing.md), [quality-testing](quality-testing.md) |
| `apps/studio/app/studio/authoring/page.tsx` | `6b5df142e9fc32f0` | [url-routing](url-routing.md), [studio](studio.md), [architecture](architecture.md), [workspace-case](workspace-case.md), [quality-testing](quality-testing.md) |
| `apps/studio/app/studio/behaviors/page.tsx` | `4c46605849b3ea0e` | [url-routing](url-routing.md), [studio](studio.md), [architecture](architecture.md), [workspace-case](workspace-case.md), [quality-testing](quality-testing.md) |
| `apps/studio/app/studio/components-qa/page.tsx` | `9b4196e00c29b1dc` | [url-routing](url-routing.md), [studio](studio.md), [quality-testing](quality-testing.md), [release-roadmap](release-roadmap.md) |
| `apps/studio/app/studio/effects-qa/page.tsx` | `5f93d0f72e89425a` | [url-routing](url-routing.md), [rehearsal](rehearsal.md), [quality-testing](quality-testing.md), [performance-lifecycle](performance-lifecycle.md) |
| `apps/studio/app/studio/flows/page.tsx` | `eb2c620a187e6f40` | [url-routing](url-routing.md), [perspectives](perspectives.md), [studio](studio.md), [state-flows](state-flows.md) |
| `apps/studio/app/studio/m7/page.tsx` | `e94e4f40138bc426` | [url-routing](url-routing.md), [rehearsal](rehearsal.md), [quality-testing](quality-testing.md), [performance-lifecycle](performance-lifecycle.md) |
| `apps/studio/app/studio/m7/qualification.css` | `21c659fa954d7b0d` | [studio](studio.md), [architecture](architecture.md) |
| `apps/studio/app/studio/m8/page.tsx` | `0129fa146a79948a` | [url-routing](url-routing.md), [studio](studio.md), [quality-testing](quality-testing.md), [release-roadmap](release-roadmap.md) |
| `apps/studio/app/studio/page.tsx` | `d1c1cbee28561944` | [url-routing](url-routing.md), [user-flows](user-flows.md), [studio](studio.md) |
| `apps/studio/app/studio/rehearsal/page.tsx` | `f7984ac361fb073a` | [url-routing](url-routing.md), [rehearsal](rehearsal.md), [studio](studio.md) |
| `apps/studio/app/studio/simulations/[caseId]/page.tsx` | `b0d646ed9e8e6157` | [url-routing](url-routing.md), [simulation-cases](simulation-cases.md) |
| `apps/studio/app/studio/transitions/page.tsx` | `289b55ef313bba67` | [url-routing](url-routing.md), [effects](effects.md), [studio](studio.md), [quality-testing](quality-testing.md) |
| `apps/studio/components/acceptance-browser.tsx` | `09e4e3e7c68ce230` | [quality-testing](quality-testing.md) |
| `apps/studio/components/ai-review-panel.tsx` | `2b356176d2c5c3c0` | [ai-review](ai-review.md), [studio](studio.md) |
| `apps/studio/components/appearance-provider.module.css` | `ca0bca1fb5135bae` | [appearance](appearance.md), [contracts](contracts.md), [rendering](rendering.md) |
| `apps/studio/components/appearance-provider.tsx` | `03e77e681772099c` | [appearance](appearance.md), [contracts](contracts.md), [rendering](rendering.md) |
| `apps/studio/components/appearance-storage.ts` | `2d9c6213f1599427` | [appearance](appearance.md), [contracts](contracts.md), [rendering](rendering.md) |
| `apps/studio/components/authoring-workshop.module.css` | `300a8e9e45ca83d0` | [studio](studio.md), [architecture](architecture.md) |
| `apps/studio/components/authoring-workshop.tsx` | `d4ac05f66eb584f6` | [studio](studio.md), [architecture](architecture.md) |
| `apps/studio/components/behavior-comparison.module.css` | `950331e8b11844ae` | [studio](studio.md), [architecture](architecture.md) |
| `apps/studio/components/behavior-comparison.tsx` | `89562c261a7027ad` | [studio](studio.md), [architecture](architecture.md) |
| `apps/studio/components/diagnostic-locale.ts` | `d81b3a182e676851` | [studio](studio.md), [architecture](architecture.md) |
| `apps/studio/components/effect-lab.tsx` | `9b4ebc4fffbe510f` | [effects](effects.md), [studio](studio.md) |
| `apps/studio/components/effect-showcase-tour.tsx` | `763be8d262473d2b` | [effects](effects.md), [studio](studio.md) |
| `apps/studio/components/flow-explorer.module.css` | `9a71ed0277241195` | [perspectives](perspectives.md), [workspace-case](workspace-case.md), [user-flows](user-flows.md), [url-routing](url-routing.md) |
| `apps/studio/components/flow-explorer.tsx` | `3c6a2aac757f72f4` | [perspectives](perspectives.md), [workspace-case](workspace-case.md), [user-flows](user-flows.md), [url-routing](url-routing.md) |
| `apps/studio/components/flow-proof-export.tsx` | `72888a2e78278c2e` | [studio](studio.md), [architecture](architecture.md) |
| `apps/studio/components/lifecycle-proof.tsx` | `16bf2340bd695f58` | [performance-lifecycle](performance-lifecycle.md), [quality-testing](quality-testing.md) |
| `apps/studio/components/local-draft-library.tsx` | `32f34c06ab4bd206` | [studio](studio.md), [architecture](architecture.md) |
| `apps/studio/components/m7-motion-environment.tsx` | `da05008398038541` | [studio](studio.md), [architecture](architecture.md) |
| `apps/studio/components/m7-surface-qualification.tsx` | `4dfc376c574d0dc3` | [studio](studio.md), [architecture](architecture.md) |
| `apps/studio/components/m7-workspace-qualification.tsx` | `d8c691d22623cc3b` | [studio](studio.md), [architecture](architecture.md) |
| `apps/studio/components/m8-timing.tsx` | `69e1a198bebb1113` | [studio](studio.md), [architecture](architecture.md) |
| `apps/studio/components/m8-workspace-qualification.tsx` | `057e63d087a5b29e` | [studio](studio.md), [architecture](architecture.md) |
| `apps/studio/components/native-input-observer.tsx` | `2fb37fe0487e94cf` | [studio](studio.md), [architecture](architecture.md) |
| `apps/studio/components/native-proof-export.tsx` | `7610e149d463860f` | [studio](studio.md), [architecture](architecture.md) |
| `apps/studio/components/rehearsal-workshop.css` | `506c983f7a50eae5` | [rehearsal](rehearsal.md), [studio](studio.md) |
| `apps/studio/components/rehearsal-workshop.tsx` | `ec934c7b25e87b03` | [rehearsal](rehearsal.md), [studio](studio.md) |
| `apps/studio/components/review-evidence-library.tsx` | `841bbb821b72166a` | [studio](studio.md), [architecture](architecture.md) |
| `apps/studio/components/sequence-review.tsx` | `8b45be1cfd0c39dd` | [studio](studio.md), [architecture](architecture.md) |
| `apps/studio/components/showcase-cases.module.css` | `91a6eaf3a292ab29` | [studio](studio.md), [architecture](architecture.md) |
| `apps/studio/components/showcase-cases.tsx` | `495ad6c0efd423c0` | [studio](studio.md), [architecture](architecture.md) |
| `apps/studio/components/simulation-showcase.tsx` | `02b84e6505afeb8e` | [simulation-cases](simulation-cases.md), [studio](studio.md) |
| `apps/studio/components/structural-controls.tsx` | `5df31570be39a705` | [studio](studio.md), [architecture](architecture.md) |
| `apps/studio/components/structural-workspace.module.css` | `d3e3d354925e30fd` | [studio](studio.md), [architecture](architecture.md) |
| `apps/studio/components/studio-controls.tsx` | `c2d662b04f3e327b` | [studio](studio.md), [architecture](architecture.md) |
| `apps/studio/components/studio-fluid-surface.tsx` | `7a3e39cee54ee360` | [studio](studio.md), [architecture](architecture.md) |
| `apps/studio/components/studio-locale.tsx` | `1c0ed575ed500410` | [studio](studio.md), [architecture](architecture.md) |
| `apps/studio/components/studio-navigation.module.css` | `1e1da03e7adb6444` | [studio](studio.md), [architecture](architecture.md) |
| `apps/studio/components/studio-navigation.tsx` | `5172817c36e00f57` | [studio](studio.md), [architecture](architecture.md) |
| `apps/studio/components/studio-proof.tsx` | `c912a98047f8f575` | [studio](studio.md), [architecture](architecture.md) |
| `apps/studio/components/studio-showcase.tsx` | `b66024effb30a9e8` | [workspace-case](workspace-case.md), [url-routing](url-routing.md), [studio](studio.md) |
| `apps/studio/components/ui-quality.tsx` | `d0e4db24e4037102` | [quality-testing](quality-testing.md) |
| `apps/studio/components/workspace-intent.tsx` | `2fe20fd4aa3a8acf` | [workspace-case](workspace-case.md), [state-flows](state-flows.md), [quality-testing](quality-testing.md) |
| `apps/studio/components/workspace-page.tsx` | `82e1e0ea75caae08` | [studio](studio.md), [architecture](architecture.md) |
| `apps/studio/components/workspace-surface.tsx` | `725444b5a3c4eaf6` | [studio](studio.md), [architecture](architecture.md) |
| `apps/studio/lib/ai-request-status.ts` | `617f8351ad30778f` | [studio](studio.md), [architecture](architecture.md) |
| `apps/studio/lib/authoring-controller.ts` | `ddb28ddbac1f3a3d` | [studio](studio.md), [architecture](architecture.md) |
| `apps/studio/lib/diagnostic-messages.ts` | `cd28a11cd0eee500` | [studio](studio.md), [architecture](architecture.md) |
| `apps/studio/lib/flow-proof.ts` | `2dbba63a72859f97` | [studio](studio.md), [architecture](architecture.md) |
| `apps/studio/lib/locale-routing.ts` | `131918c98dad54f1` | [studio](studio.md), [architecture](architecture.md) |
| `apps/studio/lib/m7-surface-qualification.ts` | `dd8cd62d9fe105f3` | [studio](studio.md), [architecture](architecture.md) |
| `apps/studio/lib/m8-native-targets.ts` | `7b4b55888b373320` | [studio](studio.md), [architecture](architecture.md) |
| `apps/studio/lib/native-input-observation.ts` | `60752c26e3b46da1` | [studio](studio.md), [architecture](architecture.md) |
| `apps/studio/lib/read-workspace.ts` | `1a1dcea7d3d59ee4` | [workspace-case](workspace-case.md) |
| `apps/studio/lib/rehearsal-capture.ts` | `020b6d091ec44ecb` | [rehearsal](rehearsal.md), [studio](studio.md) |
| `apps/studio/lib/studio-destinations.ts` | `a2c3ff94d6d002d7` | [studio](studio.md), [architecture](architecture.md) |
| `apps/studio/lib/studio-messages.ts` | `4965c59b2fe94cb5` | [studio](studio.md), [architecture](architecture.md) |
| `apps/studio/lib/workspace-intent.ts` | `acdfa157a9c66c25` | [workspace-case](workspace-case.md), [state-flows](state-flows.md), [quality-testing](quality-testing.md) |
| `apps/studio/lib/workspace-navigation.ts` | `6a8d8c1a0a8a0ea6` | [studio](studio.md), [architecture](architecture.md) |
| `apps/studio/lib/workspace-stage.ts` | `d7ecac35d873b789` | [studio](studio.md), [architecture](architecture.md) |
| `apps/studio/next.config.ts` | `48cf57ff1b8f7a89` | [studio](studio.md), [architecture](architecture.md) |
| `apps/studio/package.json` | `a8d33a7533a3de31` | [studio](studio.md), [architecture](architecture.md) |
| `apps/studio/proxy.ts` | `b732bfec50e87fbc` | [studio](studio.md), [architecture](architecture.md) |
| `apps/studio/tsconfig.json` | `2065e0ad016a9a5c` | [studio](studio.md), [architecture](architecture.md) |
| `design-quality.config.json` | `7cb71eab742ca9d7` | [quality-testing](quality-testing.md) |
| `docs/acceptance-matrix.md` | `33c9700d86d87689` | [quality-testing](quality-testing.md) |
| `docs/acceptance/ledger.json` | `8d39009bf2f89f77` | [quality-testing](quality-testing.md) |
| `docs/acceptance/m8-adoption-2026-11-13.json` | `99fc655cfdf68b80` | [quality-testing](quality-testing.md) |
| `docs/decisions/0002-base-ui.md` | `6ed74588b070c118` | [layout-text-input](layout-text-input.md), [studio](studio.md) |
| `docs/decisions/0003-renderer-policy.md` | `4af429ab4e49d3da` | [release-roadmap](release-roadmap.md), [quality-testing](quality-testing.md) |
| `docs/decisions/0004-typegpu-effects.md` | `7c1f755a5a715ebf` | [gpu-kernels](gpu-kernels.md), [effects](effects.md) |
| `docs/decisions/0005-design-quality.md` | `d687543a13cac19e` | [quality-testing](quality-testing.md) |
| `docs/decisions/0006-stageshow.md` | `187a20320cc48dbb` | [rehearsal](rehearsal.md), [quality-testing](quality-testing.md) |
| `docs/decisions/0007-ui-sdk.md` | `eca06b79b130f6d5` | [architecture](architecture.md), [contracts](contracts.md), [core-runtime](core-runtime.md), [studio](studio.md), [release-roadmap](release-roadmap.md) |
| `docs/decisions/base-ui-scores.json` | `5ceb9d6fd69fbb30` | [layout-text-input](layout-text-input.md), [studio](studio.md) |
| `docs/decisions/m10-sound-scores.json` | `a11f9afda866527e` | [release-roadmap](release-roadmap.md), [quality-testing](quality-testing.md) |
| `docs/decisions/m11-language-scores.json` | `15b0422e134ae71c` | [release-roadmap](release-roadmap.md), [quality-testing](quality-testing.md) |
| `docs/decisions/m7-followup-scores.json` | `b7b22568ad715d9e` | [release-roadmap](release-roadmap.md), [quality-testing](quality-testing.md) |
| `docs/decisions/m7-scores.json` | `e3eefcfb34e2c608` | [effects](effects.md), [rehearsal](rehearsal.md), [quality-testing](quality-testing.md) |
| `docs/decisions/m9-scores.json` | `ded57528ef7aba1b` | [release-roadmap](release-roadmap.md), [quality-testing](quality-testing.md) |
| `docs/decisions/oss-readiness-scores.json` | `1e8a37c3fdaf9782` | [release-roadmap](release-roadmap.md), [quality-testing](quality-testing.md) |
| `docs/decisions/showcase-scores.json` | `1c59590f03fbf083` | [release-roadmap](release-roadmap.md), [quality-testing](quality-testing.md) |
| `docs/decisions/stageshow-scores.json` | `394bed1c6f77a13a` | [rehearsal](rehearsal.md), [quality-testing](quality-testing.md) |
| `docs/decisions/structural-scores.json` | `b39f0b4a5be8ba0c` | [release-roadmap](release-roadmap.md), [quality-testing](quality-testing.md) |
| `docs/decisions/typegpu-scores.json` | `21bf48259c35f1b1` | [gpu-kernels](gpu-kernels.md), [effects](effects.md) |
| `docs/decisions/ui-sdk-scores.json` | `0df9e8c27dd0c0bc` | [architecture](architecture.md), [contracts](contracts.md), [core-runtime](core-runtime.md), [studio](studio.md), [release-roadmap](release-roadmap.md) |
| `docs/feature-status.json` | `eed7e39abb372de8` | [release-roadmap](release-roadmap.md), [quality-testing](quality-testing.md) |
| `docs/feature-status.md` | `25d18715c63c0c8a` | [release-roadmap](release-roadmap.md), [quality-testing](quality-testing.md) |
| `docs/flows/data-adapters.md` | `f5528dd42d9773f5` | [release-roadmap](release-roadmap.md), [quality-testing](quality-testing.md) |
| `docs/flows/design-quality.md` | `fad4aef6ab85b178` | [quality-testing](quality-testing.md) |
| `docs/flows/design-rehearsal.md` | `b1b66d2a0c58504d` | [rehearsal](rehearsal.md), [studio](studio.md) |
| `docs/flows/effects.md` | `6d6873230707c5de` | [release-roadmap](release-roadmap.md), [quality-testing](quality-testing.md) |
| `docs/flows/m7-qualification.md` | `f118dd5310655585` | [release-roadmap](release-roadmap.md), [quality-testing](quality-testing.md) |
| `docs/flows/simulation-cases.md` | `3229380e09d5f1b2` | [simulation-cases](simulation-cases.md), [studio](studio.md) |
| `docs/flows/sound.md` | `6b96bc01007fb5ac` | [release-roadmap](release-roadmap.md), [quality-testing](quality-testing.md) |
| `docs/flows/workspace-state.mmd` | `8a829291a5b34310` | [release-roadmap](release-roadmap.md), [quality-testing](quality-testing.md) |
| `docs/flows/workspace.md` | `00eb0cbce07e24ae` | [release-roadmap](release-roadmap.md), [quality-testing](quality-testing.md) |
| `docs/implementation-plan-v1.md` | `54bd75987b479350` | [release-roadmap](release-roadmap.md), [quality-testing](quality-testing.md) |
| `docs/implementation-plan.md` | `92f40421a500263e` | [release-roadmap](release-roadmap.md), [quality-testing](quality-testing.md) |
| `docs/milestones/github-readme-plan.md` | `444ba270e8a44b43` | [release-roadmap](release-roadmap.md), [quality-testing](quality-testing.md) |
| `docs/milestones/knowledge-plan.md` | `4fcff36f3b473fb3` | [release-roadmap](release-roadmap.md), [quality-testing](quality-testing.md) |
| `docs/milestones/m1.md` | `32a013b84cfd2a0e` | [release-roadmap](release-roadmap.md), [quality-testing](quality-testing.md) |
| `docs/milestones/m10-sound-plan.md` | `da501dfeb8d67c78` | [release-roadmap](release-roadmap.md), [quality-testing](quality-testing.md) |
| `docs/milestones/m11-multilingual-plan.md` | `25d12c2408897426` | [release-roadmap](release-roadmap.md), [quality-testing](quality-testing.md) |
| `docs/milestones/m2-plan.md` | `672a9b2803a0e604` | [release-roadmap](release-roadmap.md), [quality-testing](quality-testing.md) |
| `docs/milestones/m2.md` | `d8a8ddc527c1b471` | [release-roadmap](release-roadmap.md), [quality-testing](quality-testing.md) |
| `docs/milestones/m3-plan.md` | `0eb264dc404f9103` | [release-roadmap](release-roadmap.md), [quality-testing](quality-testing.md) |
| `docs/milestones/m3-run.json` | `15767f96905bcc01` | [release-roadmap](release-roadmap.md), [quality-testing](quality-testing.md) |
| `docs/milestones/m3.md` | `5f6cea766797e14d` | [release-roadmap](release-roadmap.md), [quality-testing](quality-testing.md) |
| `docs/milestones/m4-plan.md` | `3113cf0d35b0f0db` | [release-roadmap](release-roadmap.md), [quality-testing](quality-testing.md) |
| `docs/milestones/m4.md` | `387d70907d24f351` | [release-roadmap](release-roadmap.md), [quality-testing](quality-testing.md) |
| `docs/milestones/m5-plan.md` | `6fccf29a15e59ea7` | [release-roadmap](release-roadmap.md), [quality-testing](quality-testing.md) |
| `docs/milestones/m5.md` | `4d9c10a9f7181696` | [release-roadmap](release-roadmap.md), [quality-testing](quality-testing.md) |
| `docs/milestones/m6-execution.md` | `fd838f6bbf537ba4` | [release-roadmap](release-roadmap.md), [quality-testing](quality-testing.md) |
| `docs/milestones/m6-plan.md` | `c28c8ecf66bb98d4` | [release-roadmap](release-roadmap.md), [quality-testing](quality-testing.md) |
| `docs/milestones/m6.md` | `4f44d1dd0fd129ea` | [release-roadmap](release-roadmap.md), [quality-testing](quality-testing.md) |
| `docs/milestones/m7-followup.md` | `c2e8630997ac9a1d` | [release-roadmap](release-roadmap.md), [quality-testing](quality-testing.md) |
| `docs/milestones/m7-plan.md` | `9c73a89f39d3a95e` | [effects](effects.md), [rehearsal](rehearsal.md), [quality-testing](quality-testing.md) |
| `docs/milestones/m8-agent-bridge.md` | `bedfdb625d8fbed3` | [release-roadmap](release-roadmap.md), [quality-testing](quality-testing.md) |
| `docs/milestones/m8-authoring.md` | `5a31242e45643516` | [release-roadmap](release-roadmap.md), [quality-testing](quality-testing.md) |
| `docs/milestones/m8-plan.md` | `b6fc6f443637674b` | [architecture](architecture.md), [contracts](contracts.md), [core-runtime](core-runtime.md), [studio](studio.md), [release-roadmap](release-roadmap.md) |
| `docs/milestones/m9-plan.md` | `2be874d3cf54881a` | [perspectives](perspectives.md), [appearance](appearance.md), [release-roadmap](release-roadmap.md) |
| `docs/milestones/openai-review-execution.md` | `e9526b1b4713a374` | [release-roadmap](release-roadmap.md), [quality-testing](quality-testing.md) |
| `docs/milestones/structural-transitions.md` | `59603b11f8ec5209` | [release-roadmap](release-roadmap.md), [quality-testing](quality-testing.md) |
| `docs/milestones/ui-rationale-plan.md` | `98a177265f7bedf0` | [release-roadmap](release-roadmap.md), [quality-testing](quality-testing.md) |
| `docs/milestones/ui-sdk-evaluation.md` | `6720994f5451d4b7` | [architecture](architecture.md), [contracts](contracts.md), [core-runtime](core-runtime.md), [studio](studio.md), [release-roadmap](release-roadmap.md) |
| `docs/milestones/workspace-source.json` | `cd8b4b1f034041a9` | [release-roadmap](release-roadmap.md), [quality-testing](quality-testing.md) |
| `docs/qa/2026-11-02-m6/lifecycle-100.json` | `3a169bf76d60cd31` | [release-roadmap](release-roadmap.md), [quality-testing](quality-testing.md) |
| `docs/qa/2026-11-02-openai/brief-injection-v1.json` | `7a49a0cb9d2c8ff0` | [release-roadmap](release-roadmap.md), [quality-testing](quality-testing.md) |
| `docs/qa/2026-11-02-openai/final-layout-matrix.json` | `cb9ba1593bf54b0c` | [release-roadmap](release-roadmap.md), [quality-testing](quality-testing.md) |
| `docs/qa/2026-11-02-openai/secret-boundary.json` | `7ced9b545d96103e` | [release-roadmap](release-roadmap.md), [quality-testing](quality-testing.md) |
| `docs/qa/2026-11-02-openai/verification.json` | `14f48528e74c7979` | [release-roadmap](release-roadmap.md), [quality-testing](quality-testing.md) |
| `docs/quality/ai-review.md` | `a40ceabfea83dc5a` | [quality-testing](quality-testing.md) |
| `docs/quality/fluid-design-workflow.md` | `df405e9e8feb8fbd` | [quality-testing](quality-testing.md) |
| `docs/readme/assets/m11-workspace-screenshots.json` | `4ba47adb83205cd4` | [release-roadmap](release-roadmap.md), [quality-testing](quality-testing.md) |
| `docs/readme/screenshots.json` | `8edd7207aef45902` | [release-roadmap](release-roadmap.md), [quality-testing](quality-testing.md) |
| `docs/release/public-source.md` | `16d918d052b11ded` | [release-roadmap](release-roadmap.md), [quality-testing](quality-testing.md) |
| `docs/research/ai-design-check-evaluation.json` | `5f125308ba7d6894` | [release-roadmap](release-roadmap.md), [quality-testing](quality-testing.md) |
| `docs/research/ai-design-check.md` | `b53a66fed73bba6f` | [release-roadmap](release-roadmap.md), [quality-testing](quality-testing.md) |
| `docs/research/base-ui.md` | `126079a04a936d43` | [layout-text-input](layout-text-input.md), [studio](studio.md) |
| `docs/research/effect-extension.md` | `31e91dbc23a8b8bc` | [effects](effects.md), [rehearsal](rehearsal.md), [quality-testing](quality-testing.md) |
| `docs/research/fluid-ui-rationale.md` | `3f298821f70b12fa` | [why-fluid](why-fluid.md), [overview](overview.md), [rendering](rendering.md) |
| `docs/research/m2-ui.md` | `381a1397bb268abb` | [release-roadmap](release-roadmap.md), [quality-testing](quality-testing.md) |
| `docs/research/m7-followup-qualification.md` | `c901904215032055` | [release-roadmap](release-roadmap.md), [quality-testing](quality-testing.md) |
| `docs/research/provider-apis.md` | `828841441283f748` | [release-roadmap](release-roadmap.md), [quality-testing](quality-testing.md) |
| `docs/research/sound-feedback.md` | `ecbaa99e2ff6b73f` | [release-roadmap](release-roadmap.md), [quality-testing](quality-testing.md) |
| `docs/research/stageshow-sources.json` | `0689625be5899892` | [rehearsal](rehearsal.md), [quality-testing](quality-testing.md) |
| `docs/research/stageshow.md` | `c88920cd9a2784d1` | [rehearsal](rehearsal.md), [quality-testing](quality-testing.md) |
| `docs/research/typegpu.md` | `d3b7e0fc197ad3af` | [gpu-kernels](gpu-kernels.md), [effects](effects.md) |
| `docs/research/vercel-ui-sdk.md` | `bb01134348eccf55` | [architecture](architecture.md), [contracts](contracts.md), [core-runtime](core-runtime.md), [studio](studio.md), [release-roadmap](release-roadmap.md) |
| `docs/research/vision-abgleich-2026-11-20.md` | `1c8ab8fd446e775c` | [release-roadmap](release-roadmap.md), [quality-testing](quality-testing.md) |
| `eslint.config.mjs` | `cbf1fd39a88b07c1` | [development-cli](development-cli.md), [architecture](architecture.md) |
| `font-bake.config.json` | `27b15e00f2ab68aa` | [development-cli](development-cli.md), [architecture](architecture.md) |
| `knowledge/editions/engineering.json` | `b8d107522d4993cc` | [knowledge-maintenance](knowledge-maintenance.md), [url-routing](url-routing.md) |
| `knowledge/editions/public.json` | `5e89b38a4963bde0` | [knowledge-maintenance](knowledge-maintenance.md), [url-routing](url-routing.md) |
| `package-lock.json` | `417e602bdb7897e7` | [development-cli](development-cli.md), [architecture](architecture.md) |
| `package.json` | `42ccea35bac0edb2` | [development-cli](development-cli.md), [architecture](architecture.md) |
| `packages/cases/package.json` | `b5dbc1f7d7213f24` | [workspace-case](workspace-case.md), [user-flows](user-flows.md), [url-routing](url-routing.md) |
| `packages/cases/src/authoring.ts` | `53b315f9cf373fca` | [workspace-case](workspace-case.md), [user-flows](user-flows.md), [url-routing](url-routing.md) |
| `packages/cases/src/fixtures/commerce.json` | `9ec1009c28ef5cb6` | [simulation-cases](simulation-cases.md) |
| `packages/cases/src/fixtures/real-estate.json` | `aa41fc3e35ead0be` | [simulation-cases](simulation-cases.md) |
| `packages/cases/src/fixtures/travel.json` | `46a6543b09f53bee` | [simulation-cases](simulation-cases.md) |
| `packages/cases/src/flow-explorer.ts` | `bd1c0015187dc90b` | [perspectives](perspectives.md), [workspace-case](workspace-case.md), [user-flows](user-flows.md), [url-routing](url-routing.md) |
| `packages/cases/src/index.ts` | `2c9514394175c8b0` | [workspace-case](workspace-case.md), [user-flows](user-flows.md), [url-routing](url-routing.md) |
| `packages/cases/src/messages.ts` | `87f0fcfac90aece1` | [workspace-case](workspace-case.md), [user-flows](user-flows.md), [url-routing](url-routing.md) |
| `packages/cases/src/simulation-flow.ts` | `71519afe3570b6aa` | [simulation-cases](simulation-cases.md) |
| `packages/cases/src/simulation.ts` | `e36ce3240ed5e69b` | [simulation-cases](simulation-cases.md) |
| `packages/cases/src/workspace-atlas.ts` | `bc413357f3e0bf80` | [perspectives](perspectives.md), [workspace-case](workspace-case.md), [user-flows](user-flows.md), [url-routing](url-routing.md) |
| `packages/cases/src/workspace-compare.ts` | `b8a17ef976b7d4c1` | [perspectives](perspectives.md), [workspace-case](workspace-case.md), [user-flows](user-flows.md), [url-routing](url-routing.md) |
| `packages/cases/src/workspace-layout.ts` | `17c9e70d21fc09de` | [workspace-case](workspace-case.md), [user-flows](user-flows.md), [url-routing](url-routing.md) |
| `packages/cases/src/workspace-story.ts` | `45fdb137927a98b1` | [workspace-case](workspace-case.md), [user-flows](user-flows.md), [url-routing](url-routing.md) |
| `packages/cases/src/workspace.ts` | `8898947016b7caa4` | [workspace-case](workspace-case.md), [user-flows](user-flows.md), [url-routing](url-routing.md) |
| `packages/cases/tsconfig.build.json` | `2f7bfa1698a5359c` | [workspace-case](workspace-case.md), [user-flows](user-flows.md), [url-routing](url-routing.md) |
| `packages/cli/package.json` | `88b56faab483a0ec` | [development-cli](development-cli.md) |
| `packages/cli/src/index.ts` | `24ee63c8e6221bba` | [development-cli](development-cli.md) |
| `packages/cli/tsconfig.build.json` | `2f7bfa1698a5359c` | [development-cli](development-cli.md) |
| `packages/contracts/package.json` | `88bce7a4b9a5192d` | [contracts](contracts.md), [schema-reference](schema-reference.md) |
| `packages/contracts/src/acceptance.ts` | `fc169cf5d26315f8` | [contracts](contracts.md), [schema-reference](schema-reference.md) |
| `packages/contracts/src/agent.ts` | `0950118a66fb9c8b` | [contracts](contracts.md), [schema-reference](schema-reference.md) |
| `packages/contracts/src/authoring.ts` | `0fc8ba5584fd749d` | [contracts](contracts.md), [schema-reference](schema-reference.md) |
| `packages/contracts/src/components.ts` | `978f512b9be95e10` | [contracts](contracts.md), [schema-reference](schema-reference.md) |
| `packages/contracts/src/data.ts` | `f9582829ef9102b3` | [contracts](contracts.md), [schema-reference](schema-reference.md) |
| `packages/contracts/src/design-tokens.ts` | `14582afa48cc7421` | [contracts](contracts.md), [schema-reference](schema-reference.md) |
| `packages/contracts/src/development-proposal.ts` | `cc75fce1edcb2b3c` | [contracts](contracts.md), [schema-reference](schema-reference.md) |
| `packages/contracts/src/effects.ts` | `7f3a6f057f5ce08b` | [contracts](contracts.md), [schema-reference](schema-reference.md) |
| `packages/contracts/src/index.ts` | `7b9c015bef1ca091` | [contracts](contracts.md), [schema-reference](schema-reference.md) |
| `packages/contracts/src/input-observation.ts` | `9278c8419af854cd` | [contracts](contracts.md), [schema-reference](schema-reference.md) |
| `packages/contracts/src/lifecycle.ts` | `5e5b306c921e50f6` | [contracts](contracts.md), [schema-reference](schema-reference.md) |
| `packages/contracts/src/load.ts` | `651bc9ba418f20f1` | [contracts](contracts.md), [schema-reference](schema-reference.md) |
| `packages/contracts/src/local-project.ts` | `59491de51b8699d8` | [contracts](contracts.md), [schema-reference](schema-reference.md) |
| `packages/contracts/src/m8-qualification.ts` | `96e702c95577c97f` | [contracts](contracts.md), [schema-reference](schema-reference.md) |
| `packages/contracts/src/m8-timing.ts` | `15f0e80d1ce968ce` | [contracts](contracts.md), [schema-reference](schema-reference.md) |
| `packages/contracts/src/motion-geometry.ts` | `832246e071dafd46` | [contracts](contracts.md), [schema-reference](schema-reference.md) |
| `packages/contracts/src/motion.ts` | `55565b9675edb278` | [contracts](contracts.md), [schema-reference](schema-reference.md) |
| `packages/contracts/src/native-targets.ts` | `5a2ed4b368c13907` | [contracts](contracts.md), [schema-reference](schema-reference.md) |
| `packages/contracts/src/presentation.ts` | `8f3448674b995b40` | [contracts](contracts.md), [schema-reference](schema-reference.md) |
| `packages/contracts/src/proof-capture.ts` | `88b4e5923c1f43c7` | [contracts](contracts.md), [schema-reference](schema-reference.md) |
| `packages/contracts/src/qualification.ts` | `435a1a5a1820eb41` | [contracts](contracts.md), [schema-reference](schema-reference.md) |
| `packages/contracts/src/quality.ts` | `456ddc825df5ea82` | [contracts](contracts.md), [schema-reference](schema-reference.md) |
| `packages/contracts/src/rehearsal.ts` | `07e8f6a55fed4c84` | [contracts](contracts.md), [schema-reference](schema-reference.md) |
| `packages/contracts/src/runtime.ts` | `72b48d0f8d74dece` | [contracts](contracts.md), [schema-reference](schema-reference.md) |
| `packages/contracts/src/sequence-geometry.ts` | `6f2947e989b1c894` | [contracts](contracts.md), [schema-reference](schema-reference.md) |
| `packages/contracts/src/sequence.ts` | `974ec791aad84a21` | [contracts](contracts.md), [schema-reference](schema-reference.md) |
| `packages/contracts/src/surface-qualification.ts` | `868e09c649e51e92` | [contracts](contracts.md), [schema-reference](schema-reference.md) |
| `packages/contracts/src/text-geometry.ts` | `8929f99e580c1b4b` | [contracts](contracts.md), [schema-reference](schema-reference.md) |
| `packages/contracts/src/theme.ts` | `03833366198bcbce` | [appearance](appearance.md), [contracts](contracts.md), [rendering](rendering.md) |
| `packages/contracts/src/workspace-qualification.ts` | `a66508b114c0f2e0` | [contracts](contracts.md), [schema-reference](schema-reference.md) |
| `packages/contracts/tsconfig.build.json` | `2f7bfa1698a5359c` | [contracts](contracts.md), [schema-reference](schema-reference.md) |
| `packages/core/package.json` | `c97c05a3df0e0fa2` | [core-runtime](core-runtime.md), [state-flows](state-flows.md) |
| `packages/core/src/agent-tools.ts` | `813d746332518db5` | [core-runtime](core-runtime.md), [state-flows](state-flows.md) |
| `packages/core/src/agent.ts` | `1f6100409ed4c07b` | [core-runtime](core-runtime.md), [state-flows](state-flows.md) |
| `packages/core/src/collection.ts` | `a628eac8012a77c1` | [core-runtime](core-runtime.md), [state-flows](state-flows.md) |
| `packages/core/src/data.ts` | `f66d3174962911a2` | [data-actions](data-actions.md) |
| `packages/core/src/index.ts` | `97471cfd4ad49a48` | [core-runtime](core-runtime.md), [state-flows](state-flows.md) |
| `packages/core/src/layout.ts` | `e1d1e2a4137ab593` | [core-runtime](core-runtime.md), [state-flows](state-flows.md) |
| `packages/core/src/surface-interactions.ts` | `c77de37c3ad0b5ba` | [core-runtime](core-runtime.md), [state-flows](state-flows.md) |
| `packages/core/src/webmcp.ts` | `d1844a13f7063d60` | [core-runtime](core-runtime.md), [state-flows](state-flows.md) |
| `packages/core/tsconfig.build.json` | `2f7bfa1698a5359c` | [core-runtime](core-runtime.md), [state-flows](state-flows.md) |
| `packages/effects/package.json` | `658eac55e8d78bf8` | [effects](effects.md) |
| `packages/effects/src/index.ts` | `83ac836e4266e173` | [effects](effects.md) |
| `packages/effects/src/motion-plan.ts` | `62024d1b1d303234` | [effects](effects.md) |
| `packages/effects/src/motion-sampler.ts` | `b7c8491e88fe792a` | [effects](effects.md) |
| `packages/effects/src/presentation.ts` | `d240d423ffb3d54a` | [effects](effects.md) |
| `packages/effects/tsconfig.build.json` | `2f7bfa1698a5359c` | [effects](effects.md) |
| `packages/gpu-kernels/package.json` | `2a1c6a800955b2f0` | [gpu-kernels](gpu-kernels.md) |
| `packages/gpu-kernels/src/coupling.ts` | `56f1344de18b1d1f` | [gpu-kernels](gpu-kernels.md) |
| `packages/gpu-kernels/src/index.ts` | `819ba3045524faa3` | [gpu-kernels](gpu-kernels.md) |
| `packages/gpu-kernels/tsconfig.build.json` | `1ac4416dc03b88c2` | [gpu-kernels](gpu-kernels.md) |
| `packages/gpu-kernels/vite.config.ts` | `39ee9c649dba51d1` | [gpu-kernels](gpu-kernels.md) |
| `packages/i18n/package.json` | `eb31ebdd70746d6f` | [contracts](contracts.md), [react-integration](react-integration.md), [layout-text-input](layout-text-input.md) |
| `packages/i18n/src/host-catalog.ts` | `68545ca3379598e7` | [contracts](contracts.md), [react-integration](react-integration.md), [layout-text-input](layout-text-input.md) |
| `packages/i18n/src/index.ts` | `a519cc574cced3ca` | [contracts](contracts.md), [react-integration](react-integration.md), [layout-text-input](layout-text-input.md) |
| `packages/i18n/src/locale.ts` | `a10cfd95d94e5bb7` | [contracts](contracts.md), [react-integration](react-integration.md), [layout-text-input](layout-text-input.md) |
| `packages/i18n/tsconfig.build.json` | `2f7bfa1698a5359c` | [contracts](contracts.md), [react-integration](react-integration.md), [layout-text-input](layout-text-input.md) |
| `packages/intelligence/package.json` | `6215f98c89b41667` | [architecture](architecture.md), [workspace-case](workspace-case.md), [release-roadmap](release-roadmap.md) |
| `packages/intelligence/src/bandit/contextual-bandit.ts` | `790f9e3629c74b9b` | [architecture](architecture.md), [workspace-case](workspace-case.md), [release-roadmap](release-roadmap.md) |
| `packages/intelligence/src/bandit/index.ts` | `ea4c3a93851cbd90` | [architecture](architecture.md), [workspace-case](workspace-case.md), [release-roadmap](release-roadmap.md) |
| `packages/intelligence/src/bandit/storage.ts` | `ed66cc7db59f65e4` | [architecture](architecture.md), [workspace-case](workspace-case.md), [release-roadmap](release-roadmap.md) |
| `packages/intelligence/src/bandit/types.ts` | `d0579c37112dfd79` | [architecture](architecture.md), [workspace-case](workspace-case.md), [release-roadmap](release-roadmap.md) |
| `packages/intelligence/src/index.ts` | `acc0898c828669ef` | [architecture](architecture.md), [workspace-case](workspace-case.md), [release-roadmap](release-roadmap.md) |
| `packages/intelligence/src/recognizer.ts` | `8f1208601980e312` | [architecture](architecture.md), [workspace-case](workspace-case.md), [release-roadmap](release-roadmap.md) |
| `packages/intelligence/src/semantic/compiled-routing-profile.ts` | `74b2250b7a90ba8b` | [architecture](architecture.md), [workspace-case](workspace-case.md), [release-roadmap](release-roadmap.md) |
| `packages/intelligence/src/semantic/embedding-router.ts` | `66b36d96cba9623e` | [architecture](architecture.md), [workspace-case](workspace-case.md), [release-roadmap](release-roadmap.md) |
| `packages/intelligence/src/semantic/index.ts` | `9477fa329da8963d` | [architecture](architecture.md), [workspace-case](workspace-case.md), [release-roadmap](release-roadmap.md) |
| `packages/intelligence/src/semantic/lexical-router.ts` | `565cf7ec3ac3113c` | [architecture](architecture.md), [workspace-case](workspace-case.md), [release-roadmap](release-roadmap.md) |
| `packages/intelligence/src/semantic/slm-cascade.ts` | `3ece23fbeb5b563b` | [architecture](architecture.md), [workspace-case](workspace-case.md), [release-roadmap](release-roadmap.md) |
| `packages/intelligence/src/signals/detectors.ts` | `b8f0d5b2d8cf6030` | [architecture](architecture.md), [workspace-case](workspace-case.md), [release-roadmap](release-roadmap.md) |
| `packages/intelligence/src/signals/engine.ts` | `d7408344ac2686c3` | [architecture](architecture.md), [workspace-case](workspace-case.md), [release-roadmap](release-roadmap.md) |
| `packages/intelligence/src/signals/index.ts` | `cf8c68ea9c8a907e` | [architecture](architecture.md), [workspace-case](workspace-case.md), [release-roadmap](release-roadmap.md) |
| `packages/intelligence/src/signals/types.ts` | `cf8a24649f6fae73` | [architecture](architecture.md), [workspace-case](workspace-case.md), [release-roadmap](release-roadmap.md) |
| `packages/intelligence/src/workspace-intent.ts` | `eb0633f4ea1739a8` | [workspace-case](workspace-case.md), [state-flows](state-flows.md), [quality-testing](quality-testing.md) |
| `packages/intelligence/tsconfig.build.json` | `2f7bfa1698a5359c` | [architecture](architecture.md), [workspace-case](workspace-case.md), [release-roadmap](release-roadmap.md) |
| `packages/react/package.json` | `362711cdb4c2bf03` | [react-integration](react-integration.md), [layout-text-input](layout-text-input.md) |
| `packages/react/src/dom.tsx` | `ab4adccc70f5b91b` | [react-integration](react-integration.md), [layout-text-input](layout-text-input.md) |
| `packages/react/src/index.tsx` | `4269789074bc09ac` | [react-integration](react-integration.md), [layout-text-input](layout-text-input.md) |
| `packages/react/src/intent.tsx` | `d157f3b90e60cf82` | [react-integration](react-integration.md), [layout-text-input](layout-text-input.md) |
| `packages/react/tsconfig.build.json` | `2f7bfa1698a5359c` | [react-integration](react-integration.md), [layout-text-input](layout-text-input.md) |
| `packages/server/package.json` | `76d9928f5b1dbcb7` | [ai-review](ai-review.md), [security](security.md) |
| `packages/server/src/ai-authoring.ts` | `d7b1c21fcfc44a8e` | [ai-review](ai-review.md), [security](security.md) |
| `packages/server/src/ai-review.ts` | `cca1e9fb967055bf` | [ai-review](ai-review.md), [security](security.md) |
| `packages/server/src/development-proposal.ts` | `5650aa1c9d63938c` | [ai-review](ai-review.md), [security](security.md) |
| `packages/server/src/evidence-files.ts` | `cbae3a741b5686dd` | [ai-review](ai-review.md), [security](security.md) |
| `packages/server/src/index.ts` | `88effc1f1b3e16f9` | [ai-review](ai-review.md), [security](security.md) |
| `packages/server/src/local-access.ts` | `9ef3d3566f0766b1` | [ai-review](ai-review.md), [security](security.md) |
| `packages/server/src/local-project.ts` | `a1cb74f4c24c7b13` | [ai-review](ai-review.md), [security](security.md) |
| `packages/server/src/model-registry.ts` | `2a483483a6c9f945` | [ai-review](ai-review.md), [security](security.md) |
| `packages/server/src/openai-review.ts` | `d55b97b22b04bdcb` | [ai-review](ai-review.md), [security](security.md) |
| `packages/server/src/response-language.ts` | `2123736059060d29` | [ai-review](ai-review.md), [security](security.md) |
| `packages/server/src/review-access.ts` | `f4700d06006cf1f5` | [ai-review](ai-review.md), [security](security.md) |
| `packages/server/src/review-policy.ts` | `1f77a70f4285193f` | [ai-review](ai-review.md), [security](security.md) |
| `packages/server/tsconfig.build.json` | `2f7bfa1698a5359c` | [ai-review](ai-review.md), [security](security.md) |
| `packages/testing/package.json` | `26d606eb33cbb6b5` | [quality-testing](quality-testing.md), [rehearsal](rehearsal.md) |
| `packages/testing/src/dom-quality.ts` | `5e6a1d9f375240c1` | [quality-testing](quality-testing.md), [rehearsal](rehearsal.md) |
| `packages/testing/src/index.ts` | `c819a6ccad7bd782` | [quality-testing](quality-testing.md), [rehearsal](rehearsal.md) |
| `packages/testing/src/load.ts` | `64bc9beb120be713` | [quality-testing](quality-testing.md), [rehearsal](rehearsal.md) |
| `packages/testing/src/proof-capture.ts` | `ffa0422f377f8cdb` | [quality-testing](quality-testing.md), [rehearsal](rehearsal.md) |
| `packages/testing/src/quality.ts` | `458fac5ccaed75ac` | [quality-testing](quality-testing.md), [rehearsal](rehearsal.md) |
| `packages/testing/src/sequence.ts` | `fa38c334105886d7` | [quality-testing](quality-testing.md), [rehearsal](rehearsal.md) |
| `packages/testing/src/story.ts` | `0582845f4add746a` | [quality-testing](quality-testing.md), [rehearsal](rehearsal.md) |
| `packages/testing/src/workspace-qualification.ts` | `bfce5af22745ae89` | [quality-testing](quality-testing.md), [rehearsal](rehearsal.md) |
| `packages/testing/tsconfig.build.json` | `2f7bfa1698a5359c` | [quality-testing](quality-testing.md), [rehearsal](rehearsal.md) |
| `packages/webgpu/package.json` | `d0e7860df6beb011` | [rendering](rendering.md), [layout-text-input](layout-text-input.md), [performance-lifecycle](performance-lifecycle.md) |
| `packages/webgpu/src/backend-policy.ts` | `48571d0b431a359a` | [rendering](rendering.md), [layout-text-input](layout-text-input.md), [performance-lifecycle](performance-lifecycle.md) |
| `packages/webgpu/src/capabilities.ts` | `93d9c4534a04a480` | [rendering](rendering.md), [layout-text-input](layout-text-input.md), [performance-lifecycle](performance-lifecycle.md) |
| `packages/webgpu/src/coupling-layer.ts` | `291592bfe47f2147` | [rendering](rendering.md), [layout-text-input](layout-text-input.md), [performance-lifecycle](performance-lifecycle.md) |
| `packages/webgpu/src/effect-layers.ts` | `f54b6ef10798ff67` | [rendering](rendering.md), [layout-text-input](layout-text-input.md), [performance-lifecycle](performance-lifecycle.md) |
| `packages/webgpu/src/focus-ring.ts` | `69dedaaecb694ae5` | [rendering](rendering.md), [layout-text-input](layout-text-input.md), [performance-lifecycle](performance-lifecycle.md) |
| `packages/webgpu/src/font-assets.ts` | `278b080796cd166d` | [rendering](rendering.md), [layout-text-input](layout-text-input.md), [performance-lifecycle](performance-lifecycle.md) |
| `packages/webgpu/src/fonts.ts` | `a8ebd96ad207ac96` | [rendering](rendering.md), [layout-text-input](layout-text-input.md), [performance-lifecycle](performance-lifecycle.md) |
| `packages/webgpu/src/hit-testing.ts` | `1b8c572e2048fcb3` | [rendering](rendering.md), [layout-text-input](layout-text-input.md), [performance-lifecycle](performance-lifecycle.md) |
| `packages/webgpu/src/index.ts` | `00731f7030fa2085` | [rendering](rendering.md), [layout-text-input](layout-text-input.md), [performance-lifecycle](performance-lifecycle.md) |
| `packages/webgpu/src/motion.ts` | `9d98195def86dfba` | [rendering](rendering.md), [layout-text-input](layout-text-input.md), [performance-lifecycle](performance-lifecycle.md) |
| `packages/webgpu/src/privacy.ts` | `ca16e220d855250a` | [rendering](rendering.md), [layout-text-input](layout-text-input.md), [performance-lifecycle](performance-lifecycle.md) |
| `packages/webgpu/src/resources.ts` | `961af3d92a157979` | [rendering](rendering.md), [layout-text-input](layout-text-input.md), [performance-lifecycle](performance-lifecycle.md) |
| `packages/webgpu/src/restage.ts` | `2fa652ebc9f6b237` | [rendering](rendering.md), [layout-text-input](layout-text-input.md), [performance-lifecycle](performance-lifecycle.md) |
| `packages/webgpu/src/selection-visibility.ts` | `2d5eebb7f0abf689` | [rendering](rendering.md), [layout-text-input](layout-text-input.md), [performance-lifecycle](performance-lifecycle.md) |
| `packages/webgpu/src/text-input.ts` | `9ded19853a9d3b4b` | [rendering](rendering.md), [layout-text-input](layout-text-input.md), [performance-lifecycle](performance-lifecycle.md) |
| `packages/webgpu/src/text-layout.ts` | `3df1780b990a4f1f` | [rendering](rendering.md), [layout-text-input](layout-text-input.md), [performance-lifecycle](performance-lifecycle.md) |
| `packages/webgpu/src/timeline.ts` | `0c7b26d730ae9d10` | [rendering](rendering.md), [layout-text-input](layout-text-input.md), [performance-lifecycle](performance-lifecycle.md) |
| `packages/webgpu/tsconfig.build.json` | `2f7bfa1698a5359c` | [rendering](rendering.md), [layout-text-input](layout-text-input.md), [performance-lifecycle](performance-lifecycle.md) |
| `scripts/acceptance-source.ts` | `ccfacae5683db73a` | [quality-testing](quality-testing.md) |
| `scripts/acceptance-validation.ts` | `daa323ad7ebe9132` | [quality-testing](quality-testing.md) |
| `scripts/ai-design-check.d.ts` | `070ae4bcd034e224` | [development-cli](development-cli.md), [architecture](architecture.md) |
| `scripts/bake-font.mjs` | `7a2f93222935294c` | [development-cli](development-cli.md), [architecture](architecture.md) |
| `scripts/build-gpu-kernels.mjs` | `ac50d89256eb86ea` | [development-cli](development-cli.md), [architecture](architecture.md) |
| `scripts/build-packages.mjs` | `7dbfc56cee24bf8d` | [development-cli](development-cli.md), [architecture](architecture.md) |
| `scripts/check-acceptance.ts` | `73dcac5aac731d1c` | [quality-testing](quality-testing.md) |
| `scripts/check-design.ts` | `af7c7fa3a9daeb59` | [development-cli](development-cli.md), [architecture](architecture.md) |
| `scripts/check-mermaid.mjs` | `40f55b32624d740f` | [development-cli](development-cli.md), [architecture](architecture.md) |
| `scripts/check-plan.mjs` | `ebf52eb274b3d7bd` | [development-cli](development-cli.md), [architecture](architecture.md) |
| `scripts/collect-load.ts` | `a6c17dc47e2a6504` | [development-cli](development-cli.md), [architecture](architecture.md) |
| `scripts/design-static.ts` | `a0a31814a31d36ae` | [development-cli](development-cli.md), [architecture](architecture.md) |
| `scripts/evaluate-ai-review.ts` | `3d4694aad5573fdd` | [development-cli](development-cli.md), [architecture](architecture.md) |
| `scripts/knowledge/build.ts` | `410878e17c90ba7a` | [knowledge-maintenance](knowledge-maintenance.md) |
| `scripts/knowledge/check.ts` | `ccd8c1f1ac4b32c2` | [knowledge-maintenance](knowledge-maintenance.md) |
| `scripts/knowledge/config.ts` | `b18cbe9f44b2dd5f` | [knowledge-maintenance](knowledge-maintenance.md) |
| `scripts/knowledge/edition-reader.js` | `c515c9249ef4e05a` | [knowledge-maintenance](knowledge-maintenance.md) |
| `scripts/knowledge/editions.ts` | `604e360ddece74f1` | [knowledge-maintenance](knowledge-maintenance.md) |
| `scripts/knowledge/export.ts` | `6d01c5ae67bdf128` | [knowledge-maintenance](knowledge-maintenance.md) |
| `scripts/knowledge/files.ts` | `5d9d92e8f461d03f` | [knowledge-maintenance](knowledge-maintenance.md) |
| `scripts/knowledge/format.ts` | `0cedfdfcbefe9e49` | [knowledge-maintenance](knowledge-maintenance.md) |
| `scripts/knowledge/publish.ts` | `322b222fc80b3035` | [knowledge-maintenance](knowledge-maintenance.md) |
| `scripts/knowledge/reader.ts` | `6e5d0cb0ab6358a4` | [knowledge-maintenance](knowledge-maintenance.md) |
| `scripts/knowledge/serve.ts` | `ee0a987bf3d525b3` | [knowledge-maintenance](knowledge-maintenance.md) |
| `scripts/knowledge/style.css` | `632ebd6c018c1365` | [knowledge-maintenance](knowledge-maintenance.md) |
| `scripts/knowledge/sync.ts` | `9c835401771cdc5b` | [knowledge-maintenance](knowledge-maintenance.md) |
| `scripts/m8-bundle-comparison.mjs` | `9004d9b2c4821025` | [development-cli](development-cli.md), [architecture](architecture.md) |
| `scripts/m8-evidence.ts` | `4c5961a3d9c37663` | [development-cli](development-cli.md), [architecture](architecture.md) |
| `scripts/qualify-i18n.mjs` | `1ceb2c62fa6389b4` | [development-cli](development-cli.md), [architecture](architecture.md) |
| `scripts/qualify-ui-sdk.mjs` | `fd06df070260b408` | [architecture](architecture.md), [contracts](contracts.md), [core-runtime](core-runtime.md), [studio](studio.md), [release-roadmap](release-roadmap.md) |
| `scripts/react-host/assess.ts` | `e87c70c950a664f3` | [development-cli](development-cli.md), [architecture](architecture.md) |
| `scripts/react-host/main.tsx` | `80a8458e68c68eda` | [development-cli](development-cli.md), [architecture](architecture.md) |
| `scripts/react-host/timing.ts` | `4b6e17268156fb4c` | [development-cli](development-cli.md), [architecture](architecture.md) |
| `scripts/release/public-assets.json` | `23bf4c116bfec259` | [development-cli](development-cli.md), [architecture](architecture.md) |
| `scripts/update-feature-docs.ts` | `43d71fcad285b027` | [development-cli](development-cli.md), [architecture](architecture.md) |
| `scripts/verify-public-packages.mjs` | `46666f763fd0ec99` | [development-cli](development-cli.md), [architecture](architecture.md) |
| `scripts/verify-react-host.ts` | `447cecd89816090e` | [development-cli](development-cli.md), [architecture](architecture.md) |
| `tests/browser/locale-surface/index.html` | `b67889251d74360c` | [quality-testing](quality-testing.md) |
| `tests/browser/locale-surface/qualification.ts` | `00f34794a559305a` | [quality-testing](quality-testing.md) |
| `tests/e2e/form-review.spec.ts` | `b37188eaa020b437` | [quality-testing](quality-testing.md) |
| `tests/e2e/multilingual-books.spec.ts` | `a63febacf6bd4931` | [quality-testing](quality-testing.md) |
| `tests/e2e/multilingual-diagnostics.spec.ts` | `a9483a7e09092c02` | [quality-testing](quality-testing.md) |
| `tests/e2e/multilingual-workspace.spec.ts` | `159b2bee0e44abb0` | [quality-testing](quality-testing.md) |
| `tests/e2e/structural-workspace.spec.ts` | `284c7fbc03d00823` | [quality-testing](quality-testing.md) |
| `tests/e2e/studio-evidence.spec.ts` | `bfdfc3f366916c5c` | [quality-testing](quality-testing.md) |
| `tests/e2e/workspace-intent.spec.ts` | `2f3dd4cde4b7baa0` | [workspace-case](workspace-case.md), [state-flows](state-flows.md), [quality-testing](quality-testing.md) |
| `tests/evaluations/ai-review-v1.json` | `8e844a37781f134f` | [quality-testing](quality-testing.md) |
| `tests/evaluations/multi-intent-holdout-v2.json` | `8a99646cef16950d` | [quality-testing](quality-testing.md) |
| `tests/evaluations/workspace-intent-holdout-v1.json` | `b1b593b46e525c37` | [workspace-case](workspace-case.md), [state-flows](state-flows.md), [quality-testing](quality-testing.md) |
| `tests/unit/acceptance.test.ts` | `bbe2b343365e793e` | [quality-testing](quality-testing.md) |
| `tests/unit/agent-bridge.test.ts` | `2701b4b3fb2e72f3` | [quality-testing](quality-testing.md) |
| `tests/unit/agent-callback-boundaries.test.ts` | `d4af58c9fe1b7a96` | [quality-testing](quality-testing.md) |
| `tests/unit/ai-authoring.test.ts` | `838894b67c0c59f4` | [quality-testing](quality-testing.md) |
| `tests/unit/ai-review-panel.test.ts` | `1ad0a3dc7981ccac` | [quality-testing](quality-testing.md) |
| `tests/unit/ai-review.test.ts` | `3597804675415ca7` | [quality-testing](quality-testing.md) |
| `tests/unit/authoring-case.test.ts` | `89a65077e17f870d` | [quality-testing](quality-testing.md) |
| `tests/unit/authoring-controller.test.ts` | `56207b6eedb2de42` | [quality-testing](quality-testing.md) |
| `tests/unit/authoring-route.test.ts` | `5a55ddb008ead8e6` | [quality-testing](quality-testing.md) |
| `tests/unit/authoring-workshop.test.ts` | `16837c7b515918f7` | [quality-testing](quality-testing.md) |
| `tests/unit/backend-policy.test.ts` | `ea8f0040ca35ee63` | [quality-testing](quality-testing.md) |
| `tests/unit/base-ui-contracts.test.ts` | `4fe3c22546c56411` | [layout-text-input](layout-text-input.md), [studio](studio.md) |
| `tests/unit/behavior-comparison.test.ts` | `4cd615796eb38b58` | [quality-testing](quality-testing.md) |
| `tests/unit/client-import-boundary.test.ts` | `4953acbb36e897d1` | [quality-testing](quality-testing.md) |
| `tests/unit/collection-bridge.test.ts` | `790d639079bb7553` | [quality-testing](quality-testing.md) |
| `tests/unit/collection.test.ts` | `c7f9d90b76bc7753` | [quality-testing](quality-testing.md) |
| `tests/unit/component-definition.test.ts` | `4912bd30a3bd2894` | [quality-testing](quality-testing.md) |
| `tests/unit/core-collection.test.ts` | `cad37f6299de52a7` | [quality-testing](quality-testing.md) |
| `tests/unit/coupling-kernel.test.ts` | `3eac316460286bf5` | [quality-testing](quality-testing.md) |
| `tests/unit/coupling-layer.test.ts` | `c48b688dfda3ff08` | [quality-testing](quality-testing.md) |
| `tests/unit/data.test.ts` | `b4234f876c9269f5` | [quality-testing](quality-testing.md) |
| `tests/unit/design-quality.test.ts` | `ccfe7cd33223400e` | [quality-testing](quality-testing.md) |
| `tests/unit/development-proposal.test.ts` | `4d750cd15d45e3cd` | [quality-testing](quality-testing.md) |
| `tests/unit/effect-showcase-tour.test.ts` | `c2c91deba1624359` | [quality-testing](quality-testing.md) |
| `tests/unit/effects.test.ts` | `58a738df71fc4e0c` | [quality-testing](quality-testing.md) |
| `tests/unit/evidence-files.test.ts` | `c42d21642779c4aa` | [quality-testing](quality-testing.md) |
| `tests/unit/flow-explorer-ui.test.ts` | `a07c02e1879d5ffe` | [perspectives](perspectives.md), [workspace-case](workspace-case.md), [user-flows](user-flows.md), [url-routing](url-routing.md) |
| `tests/unit/flow-explorer.test.ts` | `8ac3c687774e7127` | [perspectives](perspectives.md), [workspace-case](workspace-case.md), [user-flows](user-flows.md), [url-routing](url-routing.md) |
| `tests/unit/flow-proof-export.test.ts` | `50e69603b868721d` | [quality-testing](quality-testing.md) |
| `tests/unit/flow-proof.test.ts` | `e54dc33269b9574c` | [quality-testing](quality-testing.md) |
| `tests/unit/focus-ring.test.ts` | `8a770220c25b37fa` | [quality-testing](quality-testing.md) |
| `tests/unit/font-fallback.test.ts` | `81e707316df4133d` | [quality-testing](quality-testing.md) |
| `tests/unit/glyph-selection-commit.test.ts` | `a16d8ac2084c63ac` | [quality-testing](quality-testing.md) |
| `tests/unit/hit-testing.test.ts` | `baae431732966864` | [quality-testing](quality-testing.md) |
| `tests/unit/i18n.test.ts` | `e167634530a73a11` | [quality-testing](quality-testing.md) |
| `tests/unit/intent-bandit-and-table.test.ts` | `8db4e516f4848108` | [quality-testing](quality-testing.md) |
| `tests/unit/intent-signals-properties.test.ts` | `ac9c4a84d231b079` | [quality-testing](quality-testing.md) |
| `tests/unit/knowledge.test.ts` | `4eec5f3fcc9bffe4` | [quality-testing](quality-testing.md) |
| `tests/unit/layout-properties.test.ts` | `bc6f3254abe8b634` | [quality-testing](quality-testing.md) |
| `tests/unit/lens-kernel.test.ts` | `8c2d163d271ad34a` | [quality-testing](quality-testing.md) |
| `tests/unit/load-lifetime.test.ts` | `e7d81cb4476282ea` | [quality-testing](quality-testing.md) |
| `tests/unit/load.test.ts` | `8ea018ad8e946e99` | [quality-testing](quality-testing.md) |
| `tests/unit/local-project.test.ts` | `047de94f9105081e` | [quality-testing](quality-testing.md) |
| `tests/unit/local-review-evidence.test.ts` | `a5deaeb80fb9ff73` | [quality-testing](quality-testing.md) |
| `tests/unit/locale-hosts.test.ts` | `f4e6836c1557e3fd` | [quality-testing](quality-testing.md) |
| `tests/unit/m11-workspace-locales.test.ts` | `47138d383a731f36` | [quality-testing](quality-testing.md) |
| `tests/unit/m7-surface-qualification.test.ts` | `5285aa15b93886ef` | [quality-testing](quality-testing.md) |
| `tests/unit/m8-evidence.test.ts` | `002a9c44246659bb` | [quality-testing](quality-testing.md) |
| `tests/unit/m8-qualification.test.ts` | `f018b540a155b5f1` | [quality-testing](quality-testing.md) |
| `tests/unit/m8-timing.test.ts` | `a717682649c4e227` | [quality-testing](quality-testing.md) |
| `tests/unit/motion-correspondence.test.ts` | `a8a4aeba3f1b717f` | [quality-testing](quality-testing.md) |
| `tests/unit/native-input-limit.test.ts` | `bb2a0e7a3e44fcb1` | [quality-testing](quality-testing.md) |
| `tests/unit/native-input-observation.test.ts` | `6c87bc4151adb72e` | [quality-testing](quality-testing.md) |
| `tests/unit/native-proof-export.test.ts` | `af15d3c616cfdf24` | [quality-testing](quality-testing.md) |
| `tests/unit/presentation.test.ts` | `5f07c8ca97a8fcd0` | [quality-testing](quality-testing.md) |
| `tests/unit/proof-capture.test.ts` | `ea8ea609b543d62e` | [quality-testing](quality-testing.md) |
| `tests/unit/react-dom-and-agent-tools.test.ts` | `a9b5a4c3c9b3c9c8` | [quality-testing](quality-testing.md) |
| `tests/unit/react-host-timing.test.ts` | `d861ec067484e73a` | [quality-testing](quality-testing.md) |
| `tests/unit/react-recovery-state.test.ts` | `d0ea310875b2b207` | [quality-testing](quality-testing.md) |
| `tests/unit/rehearsal-capture.test.ts` | `99fa85ba68297d1f` | [rehearsal](rehearsal.md), [studio](studio.md) |
| `tests/unit/rehearsal-controls.test.ts` | `1f01d9278f46db15` | [rehearsal](rehearsal.md), [studio](studio.md) |
| `tests/unit/rehearsal.test.ts` | `9720667e1dffc116` | [rehearsal](rehearsal.md), [studio](studio.md) |
| `tests/unit/resolved-layout.test.ts` | `e84fb3857024d7d2` | [quality-testing](quality-testing.md) |
| `tests/unit/resources.test.ts` | `e4055e7274accaf7` | [quality-testing](quality-testing.md) |
| `tests/unit/runtime-failures.test.ts` | `bbdad762576abafe` | [quality-testing](quality-testing.md) |
| `tests/unit/runtime-history-effects.test.ts` | `4d3968cc0089ef7d` | [quality-testing](quality-testing.md) |
| `tests/unit/runtime-transactions.test.ts` | `b8a1bce087ef6c6c` | [quality-testing](quality-testing.md) |
| `tests/unit/runtime.test.ts` | `cbe3119be867a46b` | [quality-testing](quality-testing.md) |
| `tests/unit/security-boundaries.test.ts` | `b79b73c00e9b14b4` | [quality-testing](quality-testing.md) |
| `tests/unit/selection-visibility.test.ts` | `667c7314aa66800a` | [quality-testing](quality-testing.md) |
| `tests/unit/sequence.test.ts` | `7b9095c07e4dfb2f` | [quality-testing](quality-testing.md) |
| `tests/unit/showcase-cases.test.ts` | `3689def77f277fd6` | [quality-testing](quality-testing.md) |
| `tests/unit/simulation.test.ts` | `b4ee8a5932c2d7ff` | [simulation-cases](simulation-cases.md), [studio](studio.md) |
| `tests/unit/studio-locale.test.ts` | `49ffd77e9c5609ea` | [quality-testing](quality-testing.md) |
| `tests/unit/studio-workspace-intent.test.ts` | `c239f953b9bfcd2a` | [workspace-case](workspace-case.md), [state-flows](state-flows.md), [quality-testing](quality-testing.md) |
| `tests/unit/surface-authority.test.ts` | `55efc877bf8cc1e8` | [quality-testing](quality-testing.md) |
| `tests/unit/surface-capabilities.test.ts` | `269bc96e066688fb` | [quality-testing](quality-testing.md) |
| `tests/unit/surface-lifecycle-policy.test.ts` | `1c939368af9fa6dc` | [quality-testing](quality-testing.md) |
| `tests/unit/text-input.test.ts` | `c9b2054146b5097e` | [quality-testing](quality-testing.md) |
| `tests/unit/theme-provider.test.ts` | `d4b2063ee79aeee8` | [appearance](appearance.md), [contracts](contracts.md), [rendering](rendering.md) |
| `tests/unit/theme.test.ts` | `cb66a70da48678ef` | [appearance](appearance.md), [contracts](contracts.md), [rendering](rendering.md) |
| `tests/unit/ui-quality.test.ts` | `5613cda84d741106` | [quality-testing](quality-testing.md) |
| `tests/unit/webmcp-and-semantic-router.test.ts` | `769cd99c6c3625f3` | [quality-testing](quality-testing.md) |
| `tests/unit/workspace-collection.test.ts` | `301852abe65e96d1` | [quality-testing](quality-testing.md) |
| `tests/unit/workspace-coupling.test.ts` | `75d5dc961ed0e295` | [quality-testing](quality-testing.md) |
| `tests/unit/workspace-intent-eval.test.ts` | `e14f67b88e61fff4` | [workspace-case](workspace-case.md), [state-flows](state-flows.md), [quality-testing](quality-testing.md) |
| `tests/unit/workspace-intent.test.ts` | `237e6106a665e3fd` | [workspace-case](workspace-case.md), [state-flows](state-flows.md), [quality-testing](quality-testing.md) |
| `tests/unit/workspace-motion-ink.test.ts` | `d92007786f0295d6` | [quality-testing](quality-testing.md) |
| `tests/unit/workspace-perspectives.test.ts` | `1ff30df3e936e40a` | [quality-testing](quality-testing.md) |
| `tests/unit/workspace-qualification.test.ts` | `5d3f7947f4f58f64` | [quality-testing](quality-testing.md) |
| `tests/unit/workspace-story.test.ts` | `803fa710e49ccd78` | [quality-testing](quality-testing.md) |
| `tests/unit/workspace.test.ts` | `7d6cddcaf198f816` | [quality-testing](quality-testing.md) |
| `tsconfig.json` | `8c749f057b21d1f9` | [development-cli](development-cli.md), [architecture](architecture.md) |
| `vitest.config.ts` | `64462e7912fbfe3f` | [development-cli](development-cli.md), [architecture](architecture.md) |

[^implementation]: Vollständige Hashes im maschinenlesbaren Quellinventar.
