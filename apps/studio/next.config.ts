import type { QualityReport } from '@fluidshift/contracts';
import type { NextConfig } from 'next';
import { loadEnvConfig } from '@next/env';
import { PHASE_DEVELOPMENT_SERVER, PHASE_PRODUCTION_SERVER } from 'next/constants';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

const securityHeaders = [
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
  {
    key: 'Content-Security-Policy',
    value: [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' 'unsafe-eval' 'wasm-unsafe-eval'",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob:",
      "font-src 'self' data:",
      "connect-src 'self' ws: wss:",
      "worker-src 'self' blob:",
      "object-src 'none'",
      "base-uri 'self'",
      "frame-ancestors 'none'",
      "form-action 'self'",
    ].join('; '),
  },
];

const config: NextConfig = {
  generateBuildId: async () => {
    const report = JSON.parse(await readFile(join(process.cwd(), 'generated/design-static.json'), 'utf8')) as QualityReport;
    return report.context.buildId;
  },
  async headers() {
    return [{ source: '/(.*)', headers: securityHeaders }];
  },
  transpilePackages: ['@fluidshift/i18n', '@fluidshift/contracts', '@fluidshift/core', '@fluidshift/webgpu', '@fluidshift/react', '@fluidshift/testing', '@fluidshift/intelligence', '@fluidshift/cases', '@fluidshift/server'],
};
export default function nextConfig(phase: string): NextConfig {
  // This workspace keeps its approved local secrets in the project root.
  // Load only when running the server, never through Next's client `env` option.
  // Next has already initialized @next/env for apps/studio. Force a reload for
  // the distinct workspace root, otherwise the loader returns that cached result.
  if (phase === PHASE_DEVELOPMENT_SERVER || phase === PHASE_PRODUCTION_SERVER) loadEnvConfig(join(process.cwd(), '../..'), phase === PHASE_DEVELOPMENT_SERVER, console, true);
  return config;
}
