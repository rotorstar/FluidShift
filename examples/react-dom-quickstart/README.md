# FluidShift React DOM Quickstart

A minimal, zero-WebGPU example showing how to use `@fluidshift/core`, `@fluidshift/contracts/runtime`, and `@fluidshift/react/dom` inside a standard React application with:

- Typed statechart transitions wrapped in browser View Transitions (`startFluidViewTransition`)
- Default-deny `FluidAgentBridge` with `manual`, `hybrid` (human approval), and `auto` modes
- Automatic active-input protection (`useFluidDomInputGuard`) and sensitive-field redaction
- Zero Three.js, zero WebGPU, and zero WASM dependencies in the client bundle
