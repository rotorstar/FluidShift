# Contributing to FluidShift

Thank you for your interest in contributing to FluidShift.

## Prerequisites

- Node.js 24 or later and npm
- Python 3.9+ (for release-boundary verification tests)

## Local development

```sh
npm ci
npm run check
npm run dev
```

## Verification before opening a pull request

Run the full local verification pipeline:

```sh
npm run check
npm run check:plan
npm run check:flows
npm run check:acceptance
npm run knowledge:check
npm run build
python3 -B -m unittest discover -s tests/release
```

## Guidelines

- **Contracts first:** Validate external inputs with strict Zod schemas in `@fluidshift/contracts`.
- **No secrets or local paths:** Never commit `.env.local`, credentials, private keys, or workstation paths.
- **Keep Core renderer-agnostic:** `@fluidshift/core` must remain independent of DOM, React, Three.js, WebGPU, and WASM layout engines.
- **Security:** Report vulnerabilities privately following [SECURITY.md](SECURITY.md).
