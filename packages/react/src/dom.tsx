'use client';
import { createContext, startTransition, useCallback, useContext, useEffect, useLayoutEffect, useRef, useSyncExternalStore, type ReactNode } from 'react';
import type { Locale, LocaleContext as FluidLocaleContext } from '@fluidshift/i18n';
import type { ChangeReason, DecisionPlan, InteractionSnapshot, RuntimeEvent, RuntimeSnapshot } from '@fluidshift/contracts';
import type { EventResult, FluidRuntime } from '@fluidshift/core';

type DomContextValue = {
  runtime: FluidRuntime;
  owner: symbol;
};

const DomContext = createContext<DomContextValue | null>(null);

interface ViewTransitionDocument {
  startViewTransition?: (update: () => void) => { finished: Promise<void> };
}

/**
 * Wraps a DOM state transition in the browser's View Transitions API when
 * available and reduced motion is not preferred, always coordinated through
 * React's startTransition without requiring WebGPU or Three.js.
 */
export function startFluidViewTransition(update: () => void, options: { reducedMotion?: boolean } = {}) {
  const prefersReduced = options.reducedMotion
    ?? (typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false);
  const doc = typeof document !== 'undefined' ? (document as unknown as ViewTransitionDocument) : undefined;
  if (!prefersReduced && typeof doc?.startViewTransition === 'function') {
    doc.startViewTransition(() => {
      startTransition(update);
    });
    return;
  }
  startTransition(update);
}

/**
 * Renderer-agnostic React DOM provider for @fluidshift/core.
 * Keeps zero dependency on Three.js, WebGPU, or MSDF font pipelines while
 * providing full statechart subscriptions and active-input protection for AI agents.
 */
export function FluidDomProvider({
  runtime,
  locale,
  children,
}: {
  runtime: FluidRuntime;
  locale?: Locale | FluidLocaleContext;
  children: ReactNode;
}) {
  const owner = useRef(Symbol('fluid-dom-host')).current;
  useLayoutEffect(() => {
    if (locale) runtime.setLocale(locale);
  }, [runtime, locale]);
  useEffect(() => () => runtime.releaseSurface(owner), [runtime, owner]);
  return <DomContext.Provider value={{ runtime, owner }}>{children}</DomContext.Provider>;
}

export interface FluidDomState {
  runtime: FluidRuntime;
  snapshot: RuntimeSnapshot;
  interaction: InteractionSnapshot;
  locale: Locale;
  localeContext: FluidLocaleContext;
  suggestion: DecisionPlan | null;
  send: (type: string, payload?: RuntimeEvent['payload'], source?: RuntimeEvent['source'], reason?: ChangeReason) => EventResult;
  transition: (type: string, payload?: RuntimeEvent['payload'], options?: { reducedMotion?: boolean }) => void;
}

export function useFluidDom(): FluidDomState {
  const ctx = useContext(DomContext);
  if (!ctx) throw new Error('useFluidDom requires FluidDomProvider');
  const { runtime } = ctx;
  const snapshot = useSyncExternalStore(runtime.subscribe, runtime.getSnapshot, runtime.getSnapshot);
  const interaction = useSyncExternalStore(runtime.subscribeInteraction, runtime.getInteraction, runtime.getInteraction);
  const localeContext = useSyncExternalStore(runtime.subscribeLocale, runtime.getLocaleContext, runtime.getLocaleContext);
  const suggestion = useSyncExternalStore(runtime.subscribe, runtime.getSuggestion, runtime.getSuggestion);
  const send = useCallback(
    (type: string, payload: RuntimeEvent['payload'] = {}, source: RuntimeEvent['source'] = 'user', reason?: ChangeReason) =>
      runtime.send(type, payload, source, reason),
    [runtime],
  );
  const transition = useCallback(
    (type: string, payload: RuntimeEvent['payload'] = {}, options?: { reducedMotion?: boolean }) => {
      startFluidViewTransition(() => {
        runtime.send(type, payload, 'user', 'pointer');
      }, options);
    },
    [runtime],
  );
  return { runtime, snapshot, interaction, locale: localeContext.language, localeContext, suggestion, send, transition };
}

/**
 * Protects native HTML inputs/textareas/controls from AI agent interruptions.
 * Spread the returned props onto any interactive DOM control so active focus
 * and IME composition automatically block unapproved AI transitions.
 */
export function useFluidDomInputGuard(controlId: string) {
  const ctx = useContext(DomContext);
  if (!ctx) throw new Error('useFluidDomInputGuard requires FluidDomProvider');
  const { runtime, owner } = ctx;
  return {
    onFocus: () => runtime.setHostInteraction({ focusedId: controlId }, owner),
    onBlur: () => runtime.setHostInteraction({ focusedId: null, composingId: null }, owner),
    onCompositionStart: () => runtime.setHostInteraction({ composingId: controlId }, owner),
    onCompositionEnd: () => runtime.setHostInteraction({ composingId: null }, owner),
  };
}
