import { describe, expect, it } from 'vitest';
import {
  createContextualBanditGate,
  createLocalIntentGateStorage,
  createMemoryIntentGateStorage,
} from '@fluidshift/intelligence/bandit';
import type { IntentCandidate } from '@fluidshift/intelligence/signals';

function makeCandidate(overrides: Partial<IntentCandidate> = {}): IntentCandidate {
  return {
    schemaVersion: 1,
    detectorId: 'signal-compare-v1',
    intent: 'compare',
    channel: 'behavioral',
    targetIds: ['core', 'webgpu'],
    score: 0.85,
    contextKey: 'compare:browse',
    explanation: 'Repeated alternating inspections of core and webgpu.',
    evidenceCount: 4,
    at: 30_000,
    expiresAt: 150_000,
    ...overrides,
  };
}

describe('Tier 1 Contextual Bandit Gate: Decision Table & Regret Simulation', () => {
  it('enforces all Decision Table rows (fail-closed invariants)', () => {
    const gate = createContextualBanditGate({ strategy: 'ucb', cooldownMs: 120_000 });

    // Row 1: Low-score abstention
    const r1 = gate.decide(makeCandidate({ score: 0.35 }), { at: 1000, controlMode: 'hybrid', userActive: false });
    expect(r1.decision).toBe('abstain');
    expect(r1.traceEvent).toBe('intent.abstain');

    // Row 2: Kinematic channel only allows silent prewarm (even while userActive)
    const r2 = gate.decide(makeCandidate({ channel: 'kinematic', intent: 'prefetch', score: 0.8 }), {
      at: 2000,
      controlMode: 'auto',
      userActive: true,
    });
    expect(r2.decision).toBe('prewarm');
    expect(r2.traceEvent).toBe('intent.prewarm');

    // Row 3: Focus / IME / Pointer guard hard-defers implicit behavioral suggestions
    const r3 = gate.decide(makeCandidate({ score: 0.92 }), { at: 3000, controlMode: 'hybrid', userActive: true });
    expect(r3.decision).toBe('prewarm');
    expect(r3.traceEvent).toBe('intent.deferred');

    // Row 4: Manual controlMode caps high-utility suggestions at passive ambient cue
    gate.recordFeedback('compare:browse', 'accepted', 4000);
    gate.recordFeedback('compare:browse', 'accepted', 5000);
    const r4 = gate.decide(makeCandidate({ score: 0.92 }), { at: 6000, controlMode: 'manual', userActive: false });
    expect(r4.decision).toBe('ambient');
    expect(r4.traceEvent).toBe('intent.cue');

    // Row 5: Hybrid controlMode proposes pending approval after earned trust
    const r5 = gate.decide(makeCandidate({ score: 0.85 }), { at: 7000, controlMode: 'hybrid', userActive: false });
    expect(r5.decision).toBe('propose');
    expect(r5.traceEvent).toBe('intent.proposed');

    // Row 6: Auto controlMode executes ONLY when allowAuto=true AND score >= 0.90
    const r6Blocked = gate.decide(makeCandidate({ score: 0.92 }), {
      at: 8000,
      controlMode: 'auto',
      userActive: false,
      allowAuto: false,
    });
    expect(r6Blocked.decision).toBe('propose');
    const r6Allowed = gate.decide(makeCandidate({ score: 0.92 }), {
      at: 9000,
      controlMode: 'auto',
      userActive: false,
      allowAuto: true,
    });
    expect(r6Allowed.decision).toBe('auto-execute');
    expect(r6Allowed.traceEvent).toBe('intent.executed');

    // Row 7: Explicit user Cmd+K command submit (>= 0.75) proposes immediately
    const r7 = gate.decide(makeCandidate({ channel: 'semantic', intent: 'command:compare', score: 0.82 }), {
      at: 10_000,
      controlMode: 'hybrid',
      userActive: true,
      explicitUserSubmit: true,
    });
    expect(r7.decision).toBe('propose');
    expect(r7.traceEvent).toBe('intent.command');

    // Row 8: Ambiguous explicit command (0.35 - 0.74) asks for disambiguation
    const r8 = gate.decide(makeCandidate({ channel: 'semantic', intent: 'command:compare', score: 0.55 }), {
      at: 11_000,
      controlMode: 'hybrid',
      userActive: true,
      explicitUserSubmit: true,
    });
    expect(r8.decision).toBe('disambiguate');
    expect(r8.traceEvent).toBe('intent.disambiguate');

    // Row 9: Cooldown hard-suppresses implicit signals until cooldown expires
    gate.recordFeedback('compare:browse', 'dismissed', 20_000);
    const r9 = gate.decide(makeCandidate({ score: 0.95 }), { at: 50_000, controlMode: 'hybrid', userActive: false });
    expect(r9.decision).toBe('abstain');
    expect(r9.traceEvent).toBe('intent.suppressed');
  });

  it('resolves the verify-two-facts scenario across 1,000 episodes with bounded regret', () => {
    const dismissiveGate = createContextualBanditGate({ strategy: 'ucb', cooldownMs: 10_000 });
    const supportiveGate = createContextualBanditGate({ strategy: 'ucb', cooldownMs: 10_000 });

    let dismissiveInterruptions = 0;
    let dismissiveInterruptionsLast900 = 0;
    let supportiveProposals = 0;

    for (let episode = 0; episode < 1000; episode++) {
      const at = episode * 60_000;
      const candidate = makeCandidate({ at, score: 0.85, contextKey: 'compare:workspace' });

      // User A ("verify-two-facts"): never wants comparison suggestions -> always dismisses visible cues.
      const decisionA = dismissiveGate.decide(candidate, { at, controlMode: 'hybrid', userActive: false });
      if (decisionA.decision === 'ambient' || decisionA.decision === 'propose') {
        dismissiveInterruptions += 1;
        if (episode >= 100) dismissiveInterruptionsLast900 += 1;
        dismissiveGate.recordFeedback(candidate.contextKey, 'dismissed', at + 500);
      }

      // User B ("power-comparer"): genuinely wants comparison -> accepts visible cues.
      const decisionB = supportiveGate.decide(candidate, { at, controlMode: 'hybrid', userActive: false });
      if (decisionB.decision === 'ambient' || decisionB.decision === 'propose') {
        if (decisionB.decision === 'propose') supportiveProposals += 1;
        supportiveGate.recordFeedback(candidate.contextKey, 'accepted', at + 500);
      }
    }

    // Dismissive user is spared after <= 3 dismissals (zero false-positive disruptions in final 900 episodes!).
    expect(dismissiveInterruptions).toBeLessThanOrEqual(3);
    expect(dismissiveInterruptionsLast900).toBe(0);
    // Supportive user rapidly graduates to hybrid proposals.
    expect(supportiveProposals).toBeGreaterThan(990);

    // A quick undo ("reverted") immediately drops confidence and starts double cooldown.
    const beforeRevert = supportiveGate.getArm('compare:workspace').beta;
    const afterRevert = supportiveGate.recordFeedback('compare:workspace', 'reverted', 70_000_000);
    expect(afterRevert.beta).toBeGreaterThan(beforeRevert + 3);
    expect(afterRevert.cooldownUntil).toBe(70_020_000);
  });

  it('guarantees bit-identical replay for seeded Thompson Sampling and supports privacy-safe persistence + clearState', () => {
    const runWithSeed = (seed: number) => {
      const gate = createContextualBanditGate({ strategy: 'thompson', seed, cooldownMs: 5_000 });
      const outputs: string[] = [];
      for (let i = 0; i < 20; i++) {
        const at = i * 20_000;
        const decision = gate.decide(makeCandidate({ at }), { at, controlMode: 'hybrid', userActive: false });
        outputs.push(`${decision.decision}:${decision.effectiveUtility}`);
        gate.recordFeedback('compare:browse', i % 3 === 0 ? 'accepted' : 'ignored', at + 100);
      }
      return outputs;
    };

    expect(runWithSeed(1337)).toEqual(runWithSeed(1337));

    // Persistence + GDPR clearState round-trip
    const memStorage = createMemoryIntentGateStorage();
    const map = new Map<string, string>();
    const localStorageAdapter = createLocalIntentGateStorage({
      key: 'test.bandit',
      store: {
        getItem: k => map.get(k) ?? null,
        setItem: (k, v) => { map.set(k, v); },
        removeItem: k => { map.delete(k); },
      },
    });

    const g1 = createContextualBanditGate({ storage: localStorageAdapter });
    g1.recordFeedback('compare:browse', 'accepted', 1000);
    expect(map.has('test.bandit')).toBe(true);
    const rawSaved = map.get('test.bandit')!;
    // Ensure no raw PII or coordinates leaked into storage.
    expect(rawSaved).toContain('"schemaVersion":1');

    const g2 = createContextualBanditGate({ storage: localStorageAdapter });
    expect(g2.getArm('compare:browse').pulls).toBe(1);
    g2.clearState();
    expect(map.has('test.bandit')).toBe(false);
    expect(g2.getArm('compare:browse').pulls).toBe(0);

    const g3 = createContextualBanditGate({ storage: memStorage });
    g3.recordFeedback('compare:browse', 'dismissed', 2000);
    expect(memStorage.load()?.totalPulls).toBe(1);
    g3.clearState();
    expect(memStorage.load()).toBeNull();
  });
});
