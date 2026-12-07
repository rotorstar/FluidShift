// @vitest-environment jsdom
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { createRoot } from 'react-dom/client';
import { act, createElement } from 'react';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { generateText, tool } from 'ai';
import { MockLanguageModelV4 } from 'ai/test';
import { defineFlow, type AgentPolicy } from '@fluidshift/contracts/runtime';
import {
  createFluidAgentBridge,
  createFluidRuntime,
  defineAgentLocalAction,
  defineAgentQuery,
  exportAgentToolDefinitions,
} from '@fluidshift/core';
import { createComparisonIntentRecognizer } from '@fluidshift/intelligence';
import { FluidDomProvider, useFluidDom, useFluidDomInputGuard } from '@fluidshift/react/dom';

const flow = defineFlow({
  id: 'dom-agent-flow',
  name: 'DOM Agent Flow',
  initial: 'list',
  fields: [
    { id: 'secretNote', type: 'text', initial: 'PRIVATE-VALUE', sensitive: true },
    { id: 'filter', type: 'text', initial: 'all' },
  ],
  states: {
    list: {
      label: 'List',
      nodes: [],
      on: {
        'view.compare': { target: 'compare', reversible: true, aiAllowed: true },
        'view.admin': { target: 'compare', reversible: true, aiAllowed: false },
      },
    },
    compare: {
      label: 'Compare',
      nodes: [],
      on: {
        'view.list': { target: 'list', reversible: true, aiAllowed: true },
      },
    },
  },
});

const openCompare = defineAgentLocalAction({
  id: 'open-compare',
  componentId: 'workspace',
  description: 'Switch workspace to compare view.',
  parameters: z.strictObject({ filter: z.enum(['all', 'active']) }),
  commands: ({ filter }) => [
    { type: 'field', fieldId: 'filter', value: filter },
    { type: 'event', eventType: 'view.compare', payload: {} },
  ],
});

const unauthorizedAction = defineAgentLocalAction({
  id: 'forbidden-op',
  componentId: 'workspace',
  parameters: z.strictObject({}),
  commands: () => [{ type: 'event', eventType: 'view.list', payload: {} }],
});

const statusQuery = defineAgentQuery({
  id: 'summary',
  description: 'Read current public summary.',
  parameters: z.strictObject({}),
  result: z.strictObject({ state: z.string() }),
  read: async (_params, { snapshot }) => ({ state: snapshot.state ?? 'unknown' }),
  publicResult: value => value,
});

describe('Zero-WebGPU React DOM adapter, Agent tool exporter & IntentRecognizer', () => {
  it('blocks AI agent proposals while a native DOM input is focused via useFluidDomInputGuard', async () => {
    const runtime = createFluidRuntime({ flow, mode: 'hybrid' });
    const policy: AgentPolicy = {
      version: 'p1',
      read: { state: true, fields: ['filter', 'secretNote'], components: [], queries: [] },
      actions: [{ componentId: 'workspace', actionId: 'open-compare' }],
      autoActions: [],
    };
    const bridge = createFluidAgentBridge({
      runtime,
      scope: { projectId: 'dom-test', flowId: flow.id },
      principalId: 'u1',
      getPolicy: () => policy,
      actions: [openCompare],
    });

    function TestForm() {
      const { snapshot } = useFluidDom();
      const guard = useFluidDomInputGuard('secret-input');
      return createElement(
        'div',
        null,
        createElement('span', { 'data-testid': 'state' }, snapshot.state),
        createElement('input', { 'data-testid': 'input', ...guard }),
      );
    }

    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);
    try {
      await act(async () => {
        root.render(createElement(FluidDomProvider, { runtime, children: createElement(TestForm) }));
      });
      const input = container.querySelector<HTMLInputElement>('[data-testid="input"]')!;
      await act(async () => { input.focus(); });
      expect(runtime.getInteraction().focusedId).toBe('secret-input');

      // Focusing native input must block agent proposals deterministically
      await expect(
        bridge.propose({
          schemaVersion: 1,
          id: 'req-blocked',
          scope: { projectId: 'dom-test', flowId: flow.id },
          snapshotRevision: runtime.getSnapshot().revision,
          policyVersion: 'p1',
          expiresAt: Date.now() + 10_000,
          mode: 'atomic-local',
          steps: [{ componentId: 'workspace', actionId: 'open-compare', parameters: { filter: 'active' } }],
        }),
      ).rejects.toThrow('interaction-active');

      // Blurring restores agent proposal availability (pending human approval in hybrid mode)
      await act(async () => { input.blur(); });
      const proposal = await bridge.propose({
        schemaVersion: 1,
        id: 'req-allowed',
        scope: { projectId: 'dom-test', flowId: flow.id },
        snapshotRevision: runtime.getSnapshot().revision,
        policyVersion: 'p1',
        expiresAt: Date.now() + 10_000,
        mode: 'atomic-local',
        steps: [{ componentId: 'workspace', actionId: 'open-compare', parameters: { filter: 'active' } }],
      });
      expect(proposal.status).toBe('pending');
      // Sensitive fields are redacted from agent snapshots even if requested in policy
      expect(bridge.snapshot().fields).not.toHaveProperty('secretNote');
    } finally {
      await act(async () => { root.unmount(); });
      container.remove();
      bridge.dispose();
      runtime.dispose();
    }
  });

  it('exports policy-filtered tools for Vercel AI SDK and enforces hybrid approval and revocation', async () => {
    const runtime = createFluidRuntime({ flow, mode: 'hybrid' });
    let activePolicy: AgentPolicy | null = {
      version: 'p-live',
      read: { state: true, fields: ['filter', 'secretNote'], components: [], queries: ['summary'] },
      actions: [{ componentId: 'workspace', actionId: 'open-compare' }],
      autoActions: [],
    };
    const scope = { projectId: 'ai-sdk-test', flowId: flow.id };
    const bridge = createFluidAgentBridge({
      runtime,
      scope,
      principalId: 'u1',
      getPolicy: () => activePolicy,
      actions: [openCompare, unauthorizedAction],
      queries: [statusQuery],
    });
    try {
      const exported = exportAgentToolDefinitions({
        runtime,
        bridge,
        scope,
        getPolicy: () => activePolicy,
        actions: [openCompare, unauthorizedAction],
        queries: [statusQuery],
      });
      // Default-deny: unauthorizedAction must never appear in exported tools
      expect(exported.map(item => item.name)).toEqual([
        'fluid_read_snapshot',
        'fluid_query_summary',
        'fluid_action_workspace_open-compare',
      ]);
      expect(exported.every(item => item.jsonSchema.type === 'object')).toBe(true);

      // Wire directly into Vercel AI SDK generateText() with a mock tool-calling model
      const sdkTools = Object.fromEntries(
        exported.map(item => [
          item.name,
          tool({
            description: item.description,
            inputSchema: item.inputSchema,
            execute: async args => item.execute(args),
          }),
        ]),
      );
      const mockModel = new MockLanguageModelV4({
        doGenerate: async () => ({
          content: [
            {
              type: 'tool-call',
              toolCallId: 'call-1',
              toolName: 'fluid_action_workspace_open-compare',
              input: JSON.stringify({ filter: 'active' }),
            },
          ],
          finishReason: { unified: 'tool-calls', raw: undefined },
          usage: { inputTokens: { total: 10, noCache: 10, cacheRead: undefined, cacheWrite: undefined }, outputTokens: { total: 10, text: 10, reasoning: undefined } },
          warnings: [],
        }),
      });
      const response = await generateText({ model: mockModel, tools: sdkTools, prompt: 'Open compare for active items.' });
      const toolResult = response.toolResults[0]?.output as { status: string; requestId: string };
      expect(toolResult.status).toBe('pending');
      // Hybrid mode did NOT mutate live runtime before explicit human approval
      expect(runtime.getSnapshot().state).toBe('list');

      // Explicit human approval commits atomically
      bridge.approve(toolResult.requestId);
      const execution = await bridge.executeApproved(toolResult.requestId);
      expect(execution.status).toBe('succeeded');
      expect(runtime.getSnapshot().state).toBe('compare');
      expect(runtime.getSnapshot().fields.filter).toBe('active');

      // Policy revocation blocks even previously exported tool handles
      activePolicy = null;
      await expect(exported[2]!.execute({ filter: 'all' })).rejects.toThrow();
    } finally {
      bridge.dispose();
      runtime.dispose();
    }
  });

  it('adapts local comparison heuristic behind the generic IntentRecognizer interface', () => {
    const recognizer = createComparisonIntentRecognizer(['core', 'webgpu', 'react']);
    expect(recognizer.observe({ kind: 'detail.open', targetId: 'core', at: 1000 })).toBeNull();
    expect(recognizer.observe({ kind: 'detail.open', targetId: 'webgpu', at: 2000 })).toBeNull();
    expect(recognizer.observe({ kind: 'detail.open', targetId: 'core', at: 3000 })).toBeNull();
    const suggestion = recognizer.observe({ kind: 'detail.open', targetId: 'webgpu', at: 4000 });
    expect(suggestion).toMatchObject({ intent: 'compare', targetIds: ['core', 'webgpu'] });
    expect(suggestion!.evidence).toHaveLength(4);
    recognizer.dismiss(4500);
    expect(recognizer.observe({ kind: 'detail.open', targetId: 'core', at: 5000 })).toBeNull();
    recognizer.reset();
    expect(recognizer.observe({ kind: 'detail.open', targetId: 'core', at: 6000 })).toBeNull();
  });

  it('keeps built @fluidshift/react/dom completely free of Three.js, WebGPU, Glyph, and Yoga imports', async () => {
    const domDist = await readFile(resolve(process.cwd(), 'packages/react/dist/dom.js'), 'utf8');
    for (const forbidden of ['@fluidshift/webgpu', 'three', 'typegpu', '@pmndrs/glyph', 'yoga-layout']) {
      expect(domDist).not.toContain(forbidden);
    }
  });
});
