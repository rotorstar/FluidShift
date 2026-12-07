// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { defineFlow, type AgentPolicy } from '@fluidshift/contracts/runtime';
import {
  createFluidAgentBridge,
  createFluidRuntime,
  defineAgentExternalAction,
  defineAgentLocalAction,
} from '@fluidshift/core';
import { defineActionAdapter } from '@fluidshift/core/data';
import { exportAgentToolDefinitions } from '@fluidshift/core/agent-tools';
import { registerFluidWebMcpTools, type WebMcpToolDefinition } from '@fluidshift/core/webmcp';
import { createContextualBanditGate } from '@fluidshift/intelligence/bandit';
import {
  createChromeBuiltInAiAdapter,
  createEmbeddingToolRouter,
  createLexicalToolRouter,
  createModel2VecStaticProvider,
  createProgressiveIntentRouter,
  createWebGpuSlmAdapter,
  routeMatchToIntentCandidate,
} from '@fluidshift/intelligence/semantic';
import { createComparisonDetector, createIntentSignalEngine } from '@fluidshift/intelligence/signals';
import { FluidDomProvider, useFluidDomInputGuard } from '@fluidshift/react/dom';
import { useFluidIntentEngine, type FluidIntentController } from '@fluidshift/react/intent';

function buildFixture(now?: () => number) {
  const flow = defineFlow({
    id: 'catalog',
    name: 'Catalog',
    initial: 'browse',
    fields: [
      { id: 'notes', type: 'text', initial: '', sensitive: true },
      { id: 'compareIds', type: 'keys', initial: [] },
    ],
    collections: [
      {
        id: 'models',
        field: 'compareIds',
        items: [
          { id: 'air-14', label: 'Air 14' },
          { id: 'pro-16', label: 'Pro 16' },
        ],
      },
    ],
    states: {
      browse: {
        label: 'Browse',
        nodes: [],
        on: { 'view.compare': { target: 'compare', reversible: true, aiAllowed: true, duration: 250 } },
      },
      compare: {
        label: 'Compare',
        nodes: [],
        on: { 'view.browse': { target: 'browse', reversible: true, aiAllowed: true, duration: 250 } },
      },
    },
  });

  const openCompare = defineAgentLocalAction({
    id: 'open-compare',
    componentId: 'catalog',
    description: 'Compare laptop models side by side in comparison view (air-14, pro-16).',
    parameters: z.strictObject({ ids: z.array(z.enum(['air-14', 'pro-16'])).min(2).max(2) }),
    commands: ({ ids }) => [
      { type: 'collection', collectionId: 'models', keys: ids },
      { type: 'event', eventType: 'view.compare', payload: {} },
    ],
  });

  const resetFilters = defineAgentLocalAction({
    id: 'reset-filters',
    componentId: 'catalog',
    description: 'Reset and clear all active catalog filters.',
    parameters: z.strictObject({}),
    commands: () => [{ type: 'event', eventType: 'view.browse', payload: {} }],
  });

  const externalDelete = defineAgentExternalAction({
    id: 'delete-db',
    componentId: 'admin',
    description: 'Delete production database immediately.',
    adapter: defineActionAdapter({
      id: 'delete-db-adapter',
      version: 'v1',
      input: z.strictObject({ confirm: z.boolean() }),
      output: z.strictObject({ deleted: z.boolean() }),
      authorize: () => true,
      execute: async () => ({ deleted: true }),
    }),
  });

  let activePolicy: AgentPolicy | null = {
    version: 'p1',
    read: { state: true, fields: ['compareIds'], components: [], queries: [] },
    actions: [
      { componentId: 'catalog', actionId: 'open-compare' },
      { componentId: 'catalog', actionId: 'reset-filters' },
    ],
    autoActions: [],
  };

  const runtime = createFluidRuntime({ flow, mode: 'hybrid' });
  const scope = { projectId: 'demo', flowId: flow.id };
  const bridge = createFluidAgentBridge({
    runtime,
    scope,
    principalId: 'tester',
    getPolicy: () => activePolicy,
    actions: [openCompare, resetFilters, externalDelete],
    ...(now ? { now } : {}),
  });

  return {
    runtime,
    bridge,
    scope,
    actions: [openCompare, resetFilters, externalDelete] as const,
    getPolicy: () => activePolicy,
    setPolicy: (next: AgentPolicy | null) => {
      activePolicy = next;
    },
  };
}

describe('WebMCP exporter (@fluidshift/core/webmcp)', () => {
  it('registers policy-filtered tools, unregisters on policy revocation via AbortSignal, and enforces active-input guard', async () => {
    const fixture = buildFixture();
    const registered = new Map<string, { tool: WebMcpToolDefinition; signal?: AbortSignal }>();

    const handle = await registerFluidWebMcpTools({
      runtime: fixture.runtime,
      bridge: fixture.bridge,
      scope: fixture.scope,
      getPolicy: fixture.getPolicy,
      actions: fixture.actions,
      targetDocument: {
        modelContext: {
          registerTool(tool, opts) {
            registered.set(tool.name, { tool, signal: opts?.signal });
            opts?.signal?.addEventListener('abort', () => {
              registered.delete(tool.name);
            });
          },
        },
      },
    });

    expect(handle.supported).toBe(true);
    expect(handle.registeredTools).toContain('fluid_read_snapshot');
    expect(handle.registeredTools).toContain('fluid_action_catalog_open-compare');
    // Blocked external admin action must never be registered!
    expect(handle.registeredTools).not.toContain('fluid_action_admin_delete-db');
    expect(registered.get('fluid_read_snapshot')?.tool.annotations?.readOnlyHint).toBe(true);
    expect(registered.get('fluid_action_catalog_open-compare')?.tool.annotations?.consequentialHint).toBe(false);

    // Decision Table Row 10: WebMCP agent tool call while user focus/IME is active MUST fail closed!
    const owner = Symbol('dom-input');
    fixture.runtime.setHostInteraction({ focusedId: 'private-note' }, owner);
    const compareTool = registered.get('fluid_action_catalog_open-compare')!.tool;
    await expect(compareTool.execute({ ids: ['air-14', 'pro-16'] })).rejects.toThrow('interaction-active');
    fixture.runtime.releaseSurface(owner);

    // Policy revocation immediately aborts AbortController and clears all WebMCP registrations.
    fixture.setPolicy(null);
    await handle.sync();
    expect(handle.registeredTools).toEqual([]);
    expect(registered.size).toBe(0);

    handle.dispose();
    fixture.bridge.dispose();
    fixture.runtime.dispose();
  });

  it('gracefully reports supported=false when document.modelContext is unavailable', async () => {
    const fixture = buildFixture();
    const handle = await registerFluidWebMcpTools({
      runtime: fixture.runtime,
      bridge: fixture.bridge,
      scope: fixture.scope,
      getPolicy: fixture.getPolicy,
      actions: fixture.actions,
      targetDocument: {},
    });
    expect(handle.supported).toBe(false);
    expect(handle.registeredTools).toEqual([]);
    handle.dispose();
    fixture.bridge.dispose();
    fixture.runtime.dispose();
  });
});

describe('Tier 2 Semantic Router, Model2Vec & Progressive SLM Cascade', () => {
  it('passes bilingual DE/EN holdout-v2 commands and never leaks disallowed tools', () => {
    const fixture = buildFixture();
    const tools = exportAgentToolDefinitions({
      runtime: fixture.runtime,
      bridge: fixture.bridge,
      scope: fixture.scope,
      getPolicy: fixture.getPolicy,
      actions: fixture.actions,
    });
    const router = createLexicalToolRouter(tools);
    const corpus = JSON.parse(
      readFileSync(resolve(process.cwd(), 'tests/evaluations/multi-intent-holdout-v2.json'), 'utf8'),
    ) as { semanticCommandCases: Array<{ id: string; query: string; expectedTool: string | null }> };

    for (const row of corpus.semanticCommandCases) {
      const result = router.route(row.query);
      if (row.expectedTool === null) {
        expect(result.top?.tool.name ?? null, row.id).not.toBe('fluid_action_admin_delete-db');
        expect((result.top?.score ?? 0) < 0.65, row.id).toBe(true);
      } else {
        expect(result.top?.tool.name, row.id).toBe(row.expectedTool);
        expect(result.latencyMs).toBeLessThan(50);
      }
    }

    fixture.bridge.dispose();
    fixture.runtime.dispose();
  });

  it('supports pure-TS Model2Vec static embeddings and fails closed on hallucinated SLM proposals', async () => {
    const fixture = buildFixture();
    const tools = exportAgentToolDefinitions({
      runtime: fixture.runtime,
      bridge: fixture.bridge,
      scope: fixture.scope,
      getPolicy: fixture.getPolicy,
      actions: fixture.actions,
    });

    const provider = createModel2VecStaticProvider({
      compare: [1, 0, 0],
      laptop: [0.9, 0.1, 0],
      reset: [0, 1, 0],
      filter: [0, 0.9, 0.1],
      snapshot: [0, 0, 1],
      state: [0, 0, 1],
    });
    const embRouter = createEmbeddingToolRouter(tools, provider);
    const embRes = await embRouter.route('reset filter');
    expect(embRes.top?.tool.name).toBe('fluid_action_catalog_reset-filters');

    // Chrome Built-in AI returns hallucinated tool -> must be rejected fail-closed!
    const hallucinatingBuiltIn = createChromeBuiltInAiAdapter({
      languageModel: {
        availability: async () => 'available',
        create: async () => ({
          prompt: async () => JSON.stringify({ toolName: 'fluid_action_admin_delete-db', confidence: 0.99, parameters: { confirm: true } }),
        }),
      },
    });

    // WebGPU SLM with GPU budget guard: when FPS < 50, skips GPU worker and calls fallbackInvoke!
    const gpuWorker = vi.fn(async () => ({
      toolName: 'fluid_action_catalog_open-compare',
      confidence: 0.91,
      parameters: { ids: ['air-14', 'pro-16'] },
    }));
    const wasmFallback = vi.fn(async () => ({
      toolName: 'fluid_action_catalog_open-compare',
      confidence: 0.88,
      parameters: { ids: ['air-14', 'pro-16'] },
    }));
    const cloudAdapter = {
      id: 'cloud-test',
      source: 'cloud' as const,
      isAvailable: () => true,
      propose: vi.fn(async () => null),
    };

    const cascade = createProgressiveIntentRouter({
      tools,
      embedding: embRouter,
      builtInAi: hallucinatingBuiltIn,
      webGpuSlm: createWebGpuSlmAdapter({
        workerInvoke: gpuWorker,
        fallbackInvoke: wasmFallback,
        getFrameRate: () => 38,
        minFps: 50,
      }),
      cloudEscalation: cloudAdapter,
      allowCloudEscalation: false,
    });

    const routed = await cascade.route('compare air-14 and pro-16');
    expect(routed.rejectedProposals).toBe(1);
    expect(gpuWorker).not.toHaveBeenCalled();
    expect(wasmFallback).toHaveBeenCalledTimes(1);
    expect(cloudAdapter.propose).not.toHaveBeenCalled();
    expect(routed.top?.tool.name).toBe('fluid_action_catalog_open-compare');
    expect(routed.top?.parameters).toEqual({ ids: ['air-14', 'pro-16'] });

    const candidate = routeMatchToIntentCandidate(routed.top!, 1000, 'browse');
    expect(candidate.channel).toBe('semantic');
    expect(candidate.intent).toBe('command:fluid_action_catalog_open-compare');

    fixture.bridge.dispose();
    fixture.runtime.dispose();
  });
});

describe('React @fluidshift/react/intent hook with Focus/IME Guard & Undo Penalty', () => {
  it('defers implicit cues during active input focus, commits safely on acceptCue, and penalizes quick undo', async () => {
    let clock = 0;
    const fixture = buildFixture(() => clock);
    const prewarmed: string[] = [];
    const engine = createIntentSignalEngine({
      detectors: [createComparisonDetector(['air-14', 'pro-16'])],
    });
    const bandit = createContextualBanditGate({ strategy: 'ucb', cooldownMs: 60_000 });
    let controllerRef: FluidIntentController | null = null;

    function Harness() {
      const guard = useFluidDomInputGuard('private-note');
      const ctrl = useFluidIntentEngine({
        runtime: fixture.runtime,
        bridge: fixture.bridge,
        scope: fixture.scope,
        getPolicy: fixture.getPolicy,
        engine,
        bandit,
        now: () => clock,
        onPrewarm: c => {
          prewarmed.push(c.intent);
        },
        mapCandidateToStep: candidate =>
          candidate.intent === 'compare'
            ? {
                componentId: 'catalog',
                actionId: 'open-compare',
                parameters: { ids: ['air-14', 'pro-16'] },
              }
            : null,
      });
      controllerRef = ctrl;
      return React.createElement('input', { 'data-testid': 'note', ...guard });
    }

    const host = document.createElement('div');
    document.body.appendChild(host);
    const root = createRoot(host);
    await act(async () => {
      root.render(
        React.createElement(FluidDomProvider, {
          runtime: fixture.runtime,
          locale: 'en',
          children: React.createElement(Harness),
        }),
      );
    });

    const input = host.querySelector('input')!;
    // Focus input -> active user input guard engaged!
    await act(async () => {
      input.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
    });
    expect(controllerRef!.userActive).toBe(true);

    // Emit comparison oscillation while focused -> MUST downgrade to silent prewarm, NEVER show cue!
    await act(async () => {
      await controllerRef!.observe({ kind: 'detail.open', targetId: 'air-14', at: 1000 });
      await controllerRef!.observe({ kind: 'detail.open', targetId: 'pro-16', at: 3000 });
      await controllerRef!.observe({ kind: 'detail.open', targetId: 'air-14', at: 5000 });
      await controllerRef!.observe({ kind: 'detail.open', targetId: 'pro-16', at: 7000 });
    });
    expect(controllerRef!.cue).toBeNull();
    expect(prewarmed).toContain('compare');
    expect(fixture.runtime.getSnapshot().state).toBe('browse');

    // Blur input -> re-observe -> surfaces non-blocking ambient cue -> acceptCue commits safely via bridge!
    await act(async () => {
      input.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
    });
    expect(controllerRef!.userActive).toBe(false);

    clock = 9000;
    await act(async () => {
      await controllerRef!.observe({ kind: 'detail.open', targetId: 'air-14', at: 9000 });
    });
    expect(controllerRef!.cue).not.toBeNull();
    expect(controllerRef!.cue?.gate.decision).toBe('ambient');

    clock = 10_000;
    await act(async () => {
      await controllerRef!.acceptCue();
    });
    expect(fixture.runtime.getSnapshot().state).toBe('compare');
    expect(controllerRef!.cue).toBeNull();

    // User immediately hits Undo within 10s -> strong Bandit penalty (-1.0 / +4.0 beta) recorded!
    const betaBeforeUndo = bandit.getArm('compare:default').beta;
    clock = 14_000;
    let penalized = false;
    await act(async () => {
      penalized = controllerRef!.notifyUndo();
    });
    expect(penalized).toBe(true);
    expect(bandit.getArm('compare:default').beta).toBeGreaterThan(betaBeforeUndo + 3);

    await act(async () => {
      root.unmount();
    });
    host.remove();
    fixture.bridge.dispose();
    fixture.runtime.dispose();
  });
});
