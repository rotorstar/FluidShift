import { BanditPersistedStateSchema, type BanditPersistedState, type IntentGateStorage } from './types';

export interface KeyValueStoreLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

/**
 * Privacy-safe local persistence adapter for the Contextual Bandit gate.
 * Only stores aggregate Beta(alpha, beta) counters and cooldown timestamps —
 * never raw queries, coordinates, or user identifiers.
 */
export function createLocalIntentGateStorage(options: {
  key?: string;
  store?: KeyValueStoreLike | null;
} = {}): IntentGateStorage {
  const storageKey = options.key ?? 'fluidshift.intent.bandit.v1';
  const resolveStore = (): KeyValueStoreLike | null => {
    if (options.store !== undefined) return options.store;
    if (typeof globalThis === 'undefined') return null;
    try {
      return 'localStorage' in globalThis ? (globalThis.localStorage as KeyValueStoreLike) : null;
    } catch {
      return null;
    }
  };

  return {
    load(): BanditPersistedState | null {
      const store = resolveStore();
      if (!store) return null;
      try {
        const raw = store.getItem(storageKey);
        if (!raw) return null;
        const parsed = BanditPersistedStateSchema.safeParse(JSON.parse(raw));
        return parsed.success ? parsed.data : null;
      } catch {
        return null;
      }
    },
    save(state: BanditPersistedState) {
      const store = resolveStore();
      if (!store) return;
      try {
        store.setItem(storageKey, JSON.stringify(BanditPersistedStateSchema.parse(state)));
      } catch {
        // Ignore quota or private-browsing storage errors fail-safely.
      }
    },
    clear() {
      const store = resolveStore();
      if (!store) return;
      try {
        store.removeItem(storageKey);
      } catch {
        // Ignore storage errors fail-safely.
      }
    },
  };
}

export function createMemoryIntentGateStorage(): IntentGateStorage {
  let current: BanditPersistedState | null = null;
  return {
    load() {
      return current ? structuredClone(current) : null;
    },
    save(state: BanditPersistedState) {
      current = structuredClone(BanditPersistedStateSchema.parse(state));
    },
    clear() {
      current = null;
    },
  };
}
