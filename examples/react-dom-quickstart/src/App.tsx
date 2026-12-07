import { useEffect, useMemo, useState } from 'react';
import { z } from 'zod';
import { defineFlow, type AgentPolicy, type AgentProposal } from '@fluidshift/contracts/runtime';
import { createFluidAgentBridge, createFluidRuntime, defineAgentLocalAction } from '@fluidshift/core';
import { FluidDomProvider, useFluidDom, useFluidDomInputGuard } from '@fluidshift/react/dom';

const catalogFlow = defineFlow({
  id: 'laptop-catalog',
  name: 'Laptop Catalog',
  initial: 'browse',
  fields: [
    { id: 'notes', type: 'text', initial: '', sensitive: true },
    { id: 'compareIds', type: 'keys', initial: [] },
  ],
  collections: [
    {
      id: 'models',
      field: 'compareIds',
      items: [
        { id: 'air-14', label: 'Air 14' },
        { id: 'pro-16', label: 'Pro 16' },
      ],
    },
  ],
  states: {
    browse: {
      label: 'Browse',
      nodes: [],
      on: {
        'view.compare': { target: 'compare', reversible: true, aiAllowed: true, duration: 300 },
      },
    },
    compare: {
      label: 'Compare',
      nodes: [],
      on: {
        'view.browse': { target: 'browse', reversible: true, aiAllowed: true, duration: 300 },
      },
    },
  },
});

const openCompareAction = defineAgentLocalAction({
  id: 'open-compare',
  componentId: 'catalog',
  parameters: z.strictObject({ ids: z.array(z.enum(['air-14', 'pro-16'])).min(2).max(2) }),
  commands: ({ ids }) => [
    { type: 'collection', collectionId: 'models', keys: ids },
    { type: 'event', eventType: 'view.compare', payload: {} },
  ],
});

function CatalogView() {
  const { runtime, snapshot, interaction, transition, send } = useFluidDom();
  const noteGuard = useFluidDomInputGuard('private-note');
  const [proposal, setProposal] = useState<AgentProposal | null>(null);
  const [status, setStatus] = useState('Ready — zero WebGPU, pure HTML + ViewTransition.');

  const policy = useMemo<AgentPolicy>(() => ({
    version: 'policy-v1',
    read: { state: true, fields: ['compareIds'], components: [], queries: [] },
    actions: [{ componentId: 'catalog', actionId: 'open-compare' }],
    autoActions: [{ componentId: 'catalog', actionId: 'open-compare' }],
  }), []);

  const bridge = useMemo(
    () => createFluidAgentBridge({
      runtime,
      scope: { projectId: 'quickstart', flowId: catalogFlow.id },
      principalId: 'demo-user',
      getPolicy: () => policy,
      actions: [openCompareAction],
    }),
    [runtime, policy],
  );
  useEffect(() => () => bridge.dispose(), [bridge]);

  async function triggerAgentProposal() {
    try {
      const result = await bridge.propose({
        schemaVersion: 1,
        id: `agent-req-${Date.now()}`,
        scope: { projectId: 'quickstart', flowId: catalogFlow.id },
        snapshotRevision: runtime.getSnapshot().revision,
        policyVersion: policy.version,
        expiresAt: Date.now() + 30_000,
        mode: 'atomic-local',
        steps: [{ componentId: 'catalog', actionId: 'open-compare', parameters: { ids: ['air-14', 'pro-16'] } }],
      });
      if ('status' in result && result.status === 'pending') {
        setProposal(result);
        setStatus('Agent proposed switching to Compare (awaiting your approval).');
      } else {
        setProposal(null);
        setStatus(`Agent executed automatically (mode=${runtime.getSnapshot().mode}).`);
      }
    } catch (error) {
      setStatus(`Blocked by policy guard: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  async function approveProposal() {
    if (!proposal) return;
    try {
      bridge.approve(proposal.requestId);
      const execution = await bridge.executeApproved(proposal.requestId);
      setProposal(null);
      setStatus(`Approved & committed (status=${execution.status}).`);
    } catch (error) {
      setStatus(`Approval rejected: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  return (
    <main style={{ fontFamily: 'system-ui, sans-serif', maxWidth: 680, margin: '2rem auto', padding: '0 1rem' }}>
      <h1>FluidShift · React DOM Quickstart</h1>
      <p>
        State: <strong>{snapshot.state}</strong> · Revision: <code>r{snapshot.revision}</code> · Mode:{' '}
        <select
          aria-label="Control mode"
          value={snapshot.mode}
          onChange={event => send('mode.set', { mode: event.target.value })}
        >
          <option value="manual">manual (agents blocked)</option>
          <option value="hybrid">hybrid (human approval)</option>
          <option value="auto">auto (safe local transitions)</option>
        </select>
      </p>

      <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
        <button type="button" onClick={() => transition('view.browse')} disabled={snapshot.state === 'browse'}>
          Browse
        </button>
        <button type="button" onClick={() => transition('view.compare')} disabled={snapshot.state === 'compare'}>
          Compare
        </button>
        <button type="button" onClick={() => void triggerAgentProposal()}>
          Simulate AI Proposal
        </button>
      </div>

      <label style={{ display: 'block', marginBottom: 16 }}>
        Sensitive private note (focus here to test active-input protection; never exposed to AgentBridge):
        <input
          type="text"
          value={String(snapshot.fields.notes ?? '')}
          onChange={event => send('field.change', { fieldId: 'notes', value: event.target.value }, 'user', 'input')}
          {...noteGuard}
          style={{ display: 'block', width: '100%', padding: 8, marginTop: 4 }}
        />
      </label>

      {proposal && (
        <section role="region" aria-label="Agent proposal" style={{ border: '1px solid #334155', padding: 12, marginBottom: 16 }}>
          <p>Pending AI proposal <code>{proposal.requestId}</code> for revision r{proposal.revision}.</p>
          <button type="button" onClick={() => void approveProposal()}>Approve & Apply</button>{' '}
          <button type="button" onClick={() => { bridge.reject(proposal.requestId); setProposal(null); setStatus('Proposal dismissed.'); }}>
            Dismiss
          </button>
        </section>
      )}

      <p role="status">{status}</p>
      <small>Active input guard: <code>{interaction.focusedId ?? 'none'}</code></small>
    </main>
  );
}

export function App() {
  const [runtime] = useState(() => createFluidRuntime({ flow: catalogFlow, mode: 'hybrid' }));
  useEffect(() => () => runtime.dispose(), [runtime]);
  return (
    <FluidDomProvider runtime={runtime} locale="en">
      <CatalogView />
    </FluidDomProvider>
  );
}
