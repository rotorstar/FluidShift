import { mkdtemp, readFile, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { defineFlow } from '@fluidshift/contracts';
import {
  createLocalProjectStore,
  findLocalProjectRoot,
  parseSessionBudgetMicros,
  qualifyReviewModel,
  resolveQualifiedOpenAIModel,
  REVIEW_POLICY,
} from '@fluidshift/server';
import { CapabilityError } from '@fluidshift/webgpu';
import { GET as validateGet, POST as validatePost } from '../../apps/studio/app/api/validate/route';

const sampleFlow = defineFlow({
  id: 'security-flow',
  name: 'Security Flow',
  initial: 'ready',
  states: {
    ready: { label: 'Ready', nodes: [], on: { go: { target: 'done' } } },
    done: { label: 'Done', nodes: [], on: {} },
  },
});

const origin = 'http://127.0.0.1:3010';
const validateUrl = `${origin}/api/validate`;

describe('OSS security boundaries, env wiring, and model qualification', () => {
  it('enforces loopback, CSRF token, security headers, and streaming size limits on /api/validate', async () => {
    // Reject non-loopback host
    const remoteGet = await validateGet(new Request('http://example.com/api/validate', { headers: { host: 'example.com' } }));
    expect(remoteGet.status).toBe(403);
    expect(remoteGet.headers.get('cache-control')).toBe('no-store');
    expect(remoteGet.headers.get('x-content-type-options')).toBe('nosniff');

    // Reject POST without CSRF token / session
    const unauthPost = await validatePost(
      new Request(validateUrl, { method: 'POST', headers: { origin, 'content-type': 'application/json' }, body: JSON.stringify(sampleFlow) }),
    );
    expect(unauthPost.status).toBe(403);

    // Open valid loopback session
    const session = await validateGet(new Request(validateUrl, { headers: { host: '127.0.0.1:3010' } }));
    expect(session.status).toBe(200);
    const { token } = (await session.json()) as { token: string };
    const cookie = session.headers.get('set-cookie')!;

    // Reject cross-site Sec-Fetch-Site
    const crossSite = await validatePost(
      new Request(validateUrl, {
        method: 'POST',
        headers: { host: '127.0.0.1:3010', origin, cookie, 'x-fluid-studio-token': token, 'sec-fetch-site': 'cross-site', 'content-type': 'application/json' },
        body: JSON.stringify(sampleFlow),
      }),
    );
    expect(crossSite.status).toBe(403);

    // Reject chunked oversize stream (> 500 KB) even without content-length header
    const chunkedStream = new ReadableStream<Uint8Array>({
      start(controller) {
        const chunk = new Uint8Array(64_000).fill(97);
        for (let i = 0; i < 10; i++) controller.enqueue(chunk);
        controller.close();
      },
    });
    const oversize = await validatePost(
      new Request(validateUrl, {
        method: 'POST',
        headers: { host: '127.0.0.1:3010', origin, cookie, 'x-fluid-studio-token': token, 'content-type': 'application/json' },
        body: chunkedStream,
        // @ts-expect-error Node fetch Request duplex option for ReadableStream bodies
        duplex: 'half',
      }),
    );
    expect(oversize.status).toBe(413);

    // Accept valid authorized request
    const valid = await validatePost(
      new Request(validateUrl, {
        method: 'POST',
        headers: { host: '127.0.0.1:3010', origin, cookie, 'x-fluid-studio-token': token, 'content-type': 'application/json' },
        body: JSON.stringify(sampleFlow),
      }),
    );
    expect(valid.status).toBe(200);
    expect(valid.headers.get('cache-control')).toBe('no-store');
    expect(valid.headers.get('x-content-type-options')).toBe('nosniff');
    expect(await valid.json()).toMatchObject({ valid: true, states: 2, transitions: 1 });
  });

  it('wires FLUID_SESSION_BUDGET_USD safely with fail-closed validation and SQLite enforcement', async () => {
    expect(parseSessionBudgetMicros(undefined)).toBe(350_000);
    expect(parseSessionBudgetMicros('0.05')).toBe(50_000);
    for (const invalid of ['0', '0.001', '5.01', '-1', 'abc', 'Infinity']) {
      expect(() => parseSessionBudgetMicros(invalid)).toThrow();
    }
    const dir = await mkdtemp(join(tmpdir(), 'fluid-budget-env-'));
    try {
      await writeFile(join(dir, 'package.json'), '{"name":"external-host"}');
      vi.stubEnv('FLUID_SESSION_BUDGET_USD', '0.05');
      const store = createLocalProjectStore(dir);
      try {
        expect(store.budget('s1').sessionLimitUsd).toBe(0.05);
        expect(() => store.reserve('s1', 'review', 60_000, 10_000)).toThrow();
        const id = store.reserve('s1', 'review', 40_000, 10_000);
        store.settle(id, 40_000);
      } finally {
        store.close();
      }
    } finally {
      vi.unstubAllEnvs();
      await rm(dir, { recursive: true, force: true });
    }
  });

  it('supports FLUID_PROJECT_ROOT for external host directories and rejects symlinks', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'fluid-external-root-'));
    const link = `${dir}-link`;
    try {
      await writeFile(join(dir, 'package.json'), '{"name":"external-host"}');
      await symlink(dir, link);
      vi.stubEnv('FLUID_PROJECT_ROOT', dir);
      expect(findLocalProjectRoot()).toBe(await import('node:fs').then(fs => fs.realpathSync(dir)));
      vi.stubEnv('FLUID_PROJECT_ROOT', link);
      expect(() => findLocalProjectRoot()).toThrow();
    } finally {
      vi.unstubAllEnvs();
      await rm(link, { force: true });
      await rm(dir, { recursive: true, force: true });
    }
  });

  it('qualifies large-context Vercel AI Gateway vision models when given an explicit bounded input cap', () => {
    const gatewayModel = {
      id: 'openai/gpt-6.1-terra',
      context_window: 1_050_000,
      modalities: { input: ['text', 'image'] },
      tags: ['structured-output'],
      pricing: { input: '0.0000025', output: '0.000005' },
    };
    // Without an explicit cap, a 1M context window conservatively exceeds the $0.35 session cap
    expect(() => qualifyReviewModel(gatewayModel)).toThrow();
    // With REVIEW_POLICY.maxGatewayInputTokens, the reservation is bounded and succeeds
    const bounded = qualifyReviewModel(gatewayModel, { maxInputTokens: REVIEW_POLICY.maxGatewayInputTokens });
    expect(bounded.maxInputTokens).toBe(24_000);
    expect(bounded.inputMeasurement).toBe('bounded-gateway-cap');
    expect(bounded.reservationMicros).toBe(70_000);
    expect(resolveQualifiedOpenAIModel('gpt-6.1-terra').id).toBe('gpt-6.1-terra');
    expect(() => resolveQualifiedOpenAIModel('unqualified-model')).toThrow();
  });

  it('keeps every variable declared in .env.example wired in packages/server/src', async () => {
    const envExample = await readFile(new URL('../../.env.example', import.meta.url), 'utf8');
    const declared = [...envExample.matchAll(/^([A-Z][A-Z0-9_]+)=/gm)].map(m => m[1]!);
    expect(declared.length).toBeGreaterThanOrEqual(7);
    const serverFiles = ['ai-review.ts', 'ai-authoring.ts', 'local-project.ts', 'model-registry.ts'];
    const serverSource = (
      await Promise.all(serverFiles.map(file => readFile(new URL(`../../packages/server/src/${file}`, import.meta.url), 'utf8')))
    ).join('\n');
    for (const key of declared) {
      expect(serverSource, `Dead env var in .env.example: ${key}`).toContain(key);
    }
  });

  it('carries structured CapabilityError codes independent of display language', () => {
    const error = new CapabilityError('GPU device lost', 'DEVICE_LOST');
    expect(error.name).toBe('CapabilityError');
    expect(error.code).toBe('DEVICE_LOST');
  });
});
