import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

const PUBLIC_PACKAGES = ['i18n', 'contracts', 'effects', 'gpu-kernels', 'core', 'webgpu', 'react', 'intelligence'];
const npmCli = process.env.npm_execpath || resolve(dirname(process.execPath), '../lib/node_modules/npm/bin/npm-cli.js');

for (const name of PUBLIC_PACKAGES) {
  const dir = resolve('packages', name);
  const manifest = JSON.parse(readFileSync(resolve(dir, 'package.json'), 'utf8'));
  if (manifest.private !== false) throw new Error(`${manifest.name} must have private: false`);
  if (manifest.publishConfig?.access !== 'public') throw new Error(`${manifest.name} missing publishConfig.access: public`);
  for (const [dep, version] of Object.entries(manifest.dependencies ?? {})) {
    if (version === '*') throw new Error(`${manifest.name} has wildcard dependency on ${dep}`);
    if (dep === 'yoga-layout') throw new Error(`${manifest.name} must not depend on yoga-layout`);
  }
  const cacheDir = process.env.FLUID_NPM_CACHE || '/tmp/fluidshift-npm-cache';
  const cmd = existsSync(npmCli) ? process.execPath : 'npm';
  const args = existsSync(npmCli) ? [npmCli, 'pack', '--dry-run', '--json', `--cache=${cacheDir}`] : ['pack', '--dry-run', '--json', `--cache=${cacheDir}`];
  const pack = spawnSync(cmd, args, {
    cwd: dir,
    encoding: 'utf8',
    env: {
      ...process.env,
      npm_config_cache: process.env.npm_config_cache || '/tmp/fluidshift-npm-cache',
      npm_config_logs_dir: process.env.npm_config_logs_dir || '/tmp/fluidshift-npm-logs',
    },
  });
  if (pack.status !== 0) {
    console.error(pack.error ?? pack.stderr ?? pack.stdout);
    process.exit(pack.status ?? 1);
  }
  const [info] = JSON.parse(pack.stdout);
  const files = info.files.map(entry => entry.path);
  if (!files.some(file => file.startsWith('dist/'))) throw new Error(`${manifest.name} tarball missing dist/ files`);
  if (files.some(file => file.includes('.DS_Store') || file.startsWith('src/'))) {
    throw new Error(`${manifest.name} tarball leaked non-dist files: ${files.join(', ')}`);
  }
  console.info(`OK ${manifest.name}@${manifest.version} · ${files.length} files · ${info.size} bytes gzip`);
}

// Verify zero-GPU & zero-ONNX isolation of React DOM/Intent and Intelligence entrypoints
const isolatedFiles = [
  'packages/react/dist/dom.js',
  'packages/react/dist/intent.js',
  'packages/intelligence/dist/signals/index.js',
  'packages/intelligence/dist/bandit/index.js',
  'packages/intelligence/dist/semantic/index.js',
  'packages/core/dist/webmcp.js',
];
const forbiddenDeps = ['@fluidshift/webgpu', 'three', 'typegpu', '@pmndrs/glyph', 'yoga-layout', 'onnxruntime-web', '@huggingface/transformers'];
for (const relativePath of isolatedFiles) {
  const absolutePath = resolve(relativePath);
  if (!existsSync(absolutePath)) throw new Error(`${relativePath} missing`);
  const source = readFileSync(absolutePath, 'utf8');
  for (const forbidden of forbiddenDeps) {
    if (source.includes(forbidden)) throw new Error(`${relativePath} leaked dependency: ${forbidden}`);
  }
}
console.info('Verified 8 Public-Tier packages, WebMCP, and zero-WebGPU/zero-ONNX isolation.');
