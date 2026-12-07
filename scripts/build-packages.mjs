import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import './build-gpu-kernels.mjs';

const packages = ['i18n', 'contracts', 'effects', 'core', 'intelligence', 'webgpu', 'react', 'testing', 'cases', 'server', 'cli'];

function resolveEsmSpecifier(fileDir, specifier) {
  if (!specifier.startsWith('./') && !specifier.startsWith('../')) return specifier;
  if (/\.(?:mjs|cjs|js|json|node)$/.test(specifier)) return specifier;
  const candidateFile = resolve(fileDir, `${specifier}.js`);
  if (existsSync(candidateFile) && statSync(candidateFile).isFile()) return `${specifier}.js`;
  const candidateIndex = resolve(fileDir, specifier, 'index.js');
  if (existsSync(candidateIndex) && statSync(candidateIndex).isFile()) return `${specifier}/index.js`;
  return specifier;
}

function rewriteDistEsm(dir) {
  if (!existsSync(dir)) return;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      rewriteDistEsm(full);
    } else if (entry.isFile() && entry.name.endsWith('.js')) {
      const fileDir = dirname(full);
      const original = readFileSync(full, 'utf8');
      const next = original
        .replace(/(\b(?:import|export)\s+(?:[^'"]*?\s+from\s+)?)(['"])(\.\.?\/[^'"]+)\2/g, (_match, prefix, quote, spec) => `${prefix}${quote}${resolveEsmSpecifier(fileDir, spec)}${quote}`)
        .replace(/(\bimport\s*\(\s*)(['"])(\.\.?\/[^'"]+)\2(\s*\))/g, (_match, prefix, quote, spec, suffix) => `${prefix}${quote}${resolveEsmSpecifier(fileDir, spec)}${quote}${suffix}`);
      if (next !== original) writeFileSync(full, next, 'utf8');
    }
  }
}

for (const name of packages) {
  const result = spawnSync(process.execPath, ['node_modules/typescript/bin/tsc', '-p', `packages/${name}/tsconfig.build.json`], { stdio: 'inherit' });
  if (result.status !== 0) process.exit(result.status ?? 1);
  rewriteDistEsm(resolve('packages', name, 'dist'));
}
