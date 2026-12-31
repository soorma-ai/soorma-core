// SPDX-License-Identifier: FSL-1.1-ALv2
//
// G4.7 (M2 U6 memory-control): isolation per access path (I1; BR-MC-44; MEM §6, FR-027), every
// @soorma/memory function, against one store holding E and E2. E2 holds a domain of the same name
// as E's, one of its own, a candidate, an approval record and a pending release. Asked in E, each
// function finds nothing of E2's; its control, the same call in E2, finds E2's. Every statement
// keys on the environment triple (sql.ts, environmentParams), and every foreign key carries it
// (0010). The behavior is built in G4.1 to G4.6; this step states each control case.
import { withTransaction } from '@soorma/env-store';
import type { Queryable, Statement, Store } from '@soorma/service-kit';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { CONTROL_SQL } from '../../trace/src/sql.ts';
import { approve, reject } from '../src/acts.ts';
import { listCandidates, review } from '../src/candidates.ts';
import { domainActive, readDomain, readDomains, registerDomain } from '../src/domains.ts';
import { approvalHistory } from '../src/history.ts';
import { insertAgentRecord, openCandidacy } from '../src/records.ts';
import { SINGLE_ACTOR_PROMOTION } from '../src/single-actor.ts';
import { releasePending } from '../src/sweep.ts';
import { memoryFamilyValidity } from '../src/validity.ts';
import {
  agentRecord,
  AGENT,
  clockAt,
  E,
  E2,
  episodic,
  freshTrace,
  grant,
  H,
  openMemoryStore,
  propose,
  S,
  submitSpans,
  type Env,
  type MemoryStore,
} from './support.ts';

let m: MemoryStore;
/** E2's objects: a candidate in tax, an approval record in tax, a pending release, an own domain. */
let e2: { candidacy: string; record: string; approved: string; pending: string };
let e2Span: { traceId: string; spanId: string };
const acts = (store?: Store) => ({
  store: store ?? m.app,
  clock: clockAt('2026-12-31T11:00:00Z'),
  promotion: SINGLE_ACTOR_PROMOTION,
});
function failingRelease(): Store {
  return {
    transaction: <T>(work: (tx: Queryable) => Promise<T>) =>
      m.app.transaction((tx) =>
        work({
          query: (st, p) =>
            st === CONTROL_SQL.releasePins
              ? tx.query('SELECT 1 / 0' as Statement, [])
              : tx.query(st, p),
        }),
      ),
  } as unknown as Store;
}

beforeAll(async () => {
  m = await openMemoryStore();
  for (const env of [E, E2]) {
    await registerDomain(m.deps(), { environment: env, human: H, name: 'tax' });
    await grant(m, env, S.principal, ['memory:approve:tax', 'trace:read', 'memory:domain-manage']);
  }
  await registerDomain(m.deps(), { environment: E2, human: H, name: 'e2-only' });
  [e2Span] = (await submitSpans(m, E2, freshTrace(), 1)) as [typeof e2Span];
  const make = async (env: Env) => {
    const record = await episodic(m, env, [e2Span]);
    return { record, ...(await propose(m, env, record, 'tax')) };
  };
  const candidate = await make(E2);
  const approved = await make(E2);
  const outcome = await approve(acts(), {
    environment: E2,
    human: S,
    candidacy: approved.candidacy,
    tier: 'semantic',
  });
  const pending = await make(E2);
  await reject(acts(failingRelease()), { environment: E2, human: S, candidacy: pending.candidacy });
  e2 = {
    candidacy: candidate.candidacy,
    record: candidate.record,
    approved: (outcome as { approval: { id: string } }).approval.id,
    pending: pending.candidacy,
  };
});
afterAll(async () => {
  await m?.close();
});

describe('I1: each access path, asked in E, finds nothing of E2’s; its control in E2 finds it', () => {
  it('registerDomain: the same name registers in each environment', async () => {
    expect(
      (await registerDomain(m.deps(), { environment: E, human: H, name: 'shared' })).kind,
    ).toBe('registered');
    expect(
      (await registerDomain(m.deps(), { environment: E2, human: H, name: 'shared' })).kind,
    ).toBe('registered');
  });

  it('readDomains and readDomain: E2’s own domain is not E’s', async () => {
    const inE = await readDomains(m.deps(), { environment: E, human: S, scope: { kind: 'all' } });
    expect(inE.items.map((d) => d.name)).not.toContain('e2-only');
    expect(await readDomain(m.deps(), { environment: E, human: S, name: 'e2-only' })).toEqual({
      kind: 'not_registered',
    });
    const inE2 = await readDomains(m.deps(), { environment: E2, human: S, scope: { kind: 'all' } });
    expect(inE2.items.map((d) => d.name)).toContain('e2-only');
    expect((await readDomain(m.deps(), { environment: E2, human: S, name: 'e2-only' })).kind).toBe(
      'found',
    );
  });

  it('domainActive and memoryFamilyValidity: E2’s domain is no in E', async () => {
    expect(await domainActive(m.app, E, 'e2-only')).toBe('no');
    expect(await memoryFamilyValidity(m.app).isValid(E, 'e2-only')).toBe('no');
    expect(await domainActive(m.app, E2, 'e2-only')).toBe('yes');
    expect(await memoryFamilyValidity(m.app).isValid(E2, 'e2-only')).toBe('yes');
  });

  it('insertAgentRecord and openCandidacy: E2’s span, record and domain are absent in E', async () => {
    const write = await agentRecord(m, E, 'writeMemoryRecord');
    const input = {
      tier: 'episodic' as const,
      scope: 'agent' as const,
      content: 'placeholder content',
      writer: { registration: AGENT, instance: 'i-w' },
      citations: [{ ...e2Span, acceptedAt: new Date('2026-12-31T09:20:00Z') }],
      attributionRef: write,
    };
    expect(await withTransaction(m.owner, (tx) => insertAgentRecord(tx, E, input))).toEqual({
      kind: 'refused',
      reason: 'span_not_recorded',
    });
    const proposal = await agentRecord(m, E, 'proposeCandidate');
    expect(
      await withTransaction(m.owner, (tx) =>
        openCandidacy(tx, E, {
          record: e2.record,
          domain: 'tax',
          proposalAttributionRef: proposal,
        }),
      ),
    ).toEqual({ kind: 'refused', reason: 'not_found' });
    const [span] = await submitSpans(m, E, freshTrace(), 1);
    const own = await episodic(m, E, [span!]);
    expect(
      await withTransaction(m.owner, (tx) =>
        openCandidacy(tx, E, { record: own, domain: 'e2-only', proposalAttributionRef: proposal }),
      ),
    ).toEqual({ kind: 'refused', reason: 'domain_inactive' });
    const e2Write = await agentRecord(m, E2, 'writeMemoryRecord');
    expect(
      (
        await withTransaction(m.owner, (tx) =>
          insertAgentRecord(tx, E2, { ...input, attributionRef: e2Write }),
        )
      ).kind,
    ).toBe('written');
  });

  it('listCandidates and review: E2’s candidacy in tax is not E’s', async () => {
    const inE = await listCandidates(m.deps(), { environment: E, human: S, domain: 'tax' });
    expect(inE.items.map((c) => c.id)).not.toContain(e2.candidacy);
    expect(await review(m.deps(), { environment: E, human: S, candidacy: e2.candidacy })).toEqual({
      kind: 'forbidden',
    });
    const inE2 = await listCandidates(m.deps(), { environment: E2, human: S, domain: 'tax' });
    expect(inE2.items.map((c) => c.id)).toContain(e2.candidacy);
    expect(
      (await review(m.deps(), { environment: E2, human: S, candidacy: e2.candidacy })).kind,
    ).toBe('review');
  });

  it('approve and reject: E2’s candidacy is forbidden in E, and unchanged', async () => {
    expect(
      await approve(acts(), {
        environment: E,
        human: S,
        candidacy: e2.candidacy,
        tier: 'semantic',
      }),
    ).toEqual({ kind: 'forbidden' });
    expect(await reject(acts(), { environment: E, human: S, candidacy: e2.candidacy })).toEqual({
      kind: 'forbidden',
    });
    const { rows } = await m.t.owner.query('SELECT outcome FROM memory_candidacies WHERE id = $1', [
      e2.candidacy,
    ]);
    expect(rows).toEqual([{ outcome: 'open' }]);
  });

  it('approvalHistory: E2’s approval record is not in E’s tax', async () => {
    const inE = await approvalHistory(m.deps(), { environment: E, human: S, domain: 'tax' });
    expect(inE.items.map((i) => i.approvalRecord.id)).not.toContain(e2.approved);
    const inE2 = await approvalHistory(m.deps(), { environment: E2, human: S, domain: 'tax' });
    expect(inE2.items.map((i) => i.approvalRecord.id)).toContain(e2.approved);
  });

  it('releasePending: E’s pass leaves E2’s pending release', async () => {
    expect(await releasePending({ store: m.app }, E)).toEqual({ released: 0, failed: 0 });
    const pending = async () =>
      (
        await m.t.owner.query('SELECT release_pending FROM memory_candidacies WHERE id = $1', [
          e2.pending,
        ])
      ).rows as Record<string, unknown>[];
    expect(await pending()).toEqual([{ release_pending: true }]);
    expect(await releasePending({ store: m.app }, E2)).toEqual({ released: 1, failed: 0 });
    expect(await pending()).toEqual([{ release_pending: false }]);
  });
});
