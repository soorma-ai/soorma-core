// SPDX-License-Identifier: FSL-1.1-ALv2
//
// G4.4 (M2 U6 memory-control): approve, reject and the approval history (BR-MC-15a to 27, 30 to 33,
// 45; NFR-MC-02), against E's store as S2's role, under the single-actor default, on fixture
// candidates written through insertAgentRecord and openCandidacy as the store's owner. The package
// halves of TC-MC-005 (approve; grant provenance; pins kept), 006 (reject; pins released), 007 (the
// history, unchanged after a simulated revocation, MC-QA-1 A), 014 (only a candidate), 018 (no
// reason), 020 (two grants, in order), 024 and 031 (forbidden alike), 027 (a stale candidacy after a
// re-proposal; G4.3's re-proposal as a new candidacy) and 033 (a grant revoked between review and
// act). Row 4b's empty provenance (forbidden), two concurrent acts, an injected release failure
// (release_pending), an injected failure after the approval record and a failed attribution record
// (nothing changed), and the authority read inside the act's transaction (§6 decision 5).
import { withTransaction } from '@soorma/env-store';
import type { Queryable, Statement, Store } from '@soorma/service-kit';
import { isKept, type SpanRef } from '@soorma/trace';
import type { PromotionApproval, SettleInput } from '@soorma/promotion-approval-seam';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { SQL as ATTRIBUTION_SQL } from '../../attribution/src/sql.ts';
import { SQL as REGISTRY_SQL } from '../../registry/src/sql.ts';
import { CONTROL_SQL } from '../../trace/src/sql.ts';
import { approve, reject, type ActDeps } from '../src/acts.ts';
import { review } from '../src/candidates.ts';
import { registerDomain } from '../src/domains.ts';
import { approvalHistory } from '../src/history.ts';
import { openCandidacy } from '../src/records.ts';
import { SINGLE_ACTOR, SINGLE_ACTOR_PROMOTION } from '../src/single-actor.ts';
import { MEMORY_SQL } from '../src/sql.ts';
import {
  agentRecord,
  AGENT,
  attributionCount,
  clockAt,
  E,
  E2,
  episodic,
  freshTrace,
  grant,
  H,
  openMemoryStore,
  propose,
  recordsFor,
  revoke,
  S,
  submitSpans,
  type MemoryStore,
} from './support.ts';

const L = {
  principal: 'l@example.com',
  credential: { kind: 'environmentCredential' as const, id: 'ec-l' },
};
const R = {
  principal: 'r@example.com',
  credential: { kind: 'environmentCredential' as const, id: 'ec-r' },
};
const AT = '2026-12-31T11:00:00Z';
let m: MemoryStore;
let spans: SpanRef[];
let sGrant: string;
beforeAll(async () => {
  m = await openMemoryStore();
  for (const env of [E, E2])
    for (const name of ['tax', 'legal'])
      await registerDomain(m.deps(), { environment: env, human: H, name });
  sGrant = await grant(m, E, S.principal, ['memory:approve:tax', 'trace:read']);
  await grant(m, E, L.principal, ['memory:approve:legal']);
  spans = await submitSpans(m, E, freshTrace(), 8);
});
afterAll(async () => {
  await m?.close();
});

/** A counting seam over the single-actor default, so a test sees whether it was called. */
function countingSeam(inner: PromotionApproval = SINGLE_ACTOR_PROMOTION.seam) {
  const calls: SettleInput[] = [];
  return {
    calls,
    promotion: {
      seam: { settle: (input: SettleInput) => (calls.push(input), inner.settle(input)) },
      decidedBy: SINGLE_ACTOR,
    },
  };
}
const deps = (over: Partial<ActDeps> = {}): ActDeps => ({
  store: m.app,
  clock: clockAt(AT),
  promotion: SINGLE_ACTOR_PROMOTION,
  ...over,
});
const candidate = async (cited = spans.slice(0, 2), env = E) =>
  propose(m, env, await episodic(m, env, cited), 'tax');
const approveAs = (
  human: typeof S,
  candidacy: string,
  tier: 'semantic' | 'procedural' = 'semantic',
  d = deps(),
) => approve(d, { environment: E, human, requestId: 'r-act', candidacy, tier });
const rejectAs = (human: typeof S, candidacy: string, reason?: string, d = deps()) =>
  reject(d, {
    environment: E,
    human,
    requestId: 'r-act',
    candidacy,
    ...(reason === undefined ? {} : { reason }),
  });
const row = async (table: string, id: string, env = E) =>
  (
    await m.t.owner.query(
      `SELECT * FROM ${table} WHERE organization = $1 AND project = $2 AND environment = $3
          AND id = $4`,
      [env.organization, env.project, env.environment, id],
    )
  ).rows[0] as Record<string, unknown>;
const approvalsOf = async (record: string) =>
  (await m.t.owner.query('SELECT * FROM approval_records WHERE record = $1', [record]))
    .rows as Record<string, unknown>[];
const pinsOf = async (candidacy: string) =>
  (
    await m.t.owner.query(
      `SELECT span_id, released_at FROM trace_pins WHERE citing_plane = 'memory' AND citing_id = $1
        ORDER BY span_id`,
      [candidacy],
    )
  ).rows as { span_id: string; released_at: Date | null }[];

/** E's store as S2's role, with one statement replaced by another inside each transaction. */
function faulty(replace: (statement: Statement) => Statement | undefined): {
  store: Store;
  statements: Statement[];
  transactions: number;
} {
  const out = {
    store: undefined as unknown as Store,
    statements: [] as Statement[],
    transactions: 0,
  };
  const wrap = (tx: Queryable): Queryable => ({
    query: (statement, params) => {
      out.statements.push(statement);
      const instead = replace(statement);
      return instead === undefined ? tx.query(statement, params) : tx.query(instead, []);
    },
  });
  out.store = {
    query: (statement: Statement, params?: unknown[]) => m.app.query(statement, params),
    transaction: <T>(work: (tx: Queryable) => Promise<T>) => {
      out.transactions += 1;
      return m.app.transaction((tx) => work(wrap(tx)));
    },
    close: () => Promise.resolve(),
  } as unknown as Store;
  return out;
}
const FAIL = 'SELECT 1 / 0' as Statement;

describe('approve (BR-MC-16 to 21, 30, 31; TC-MC-005, 014)', () => {
  it('settles approved: the record semantic and environment-scoped, its approval record, pins kept', async () => {
    const { candidacy, proposal } = await candidate();
    const { calls, promotion } = countingSeam();
    const outcome = await approveAs(S, candidacy, 'semantic', deps({ promotion }));
    const [attribution, ...others] = (await recordsFor(m, E, 'approveCandidate')).filter(
      (r) => r.target_id === candidacy,
    );
    expect(others).toEqual([]);
    const record = (await row('memory_candidacies', candidacy)).record as string;
    expect(outcome).toEqual({
      kind: 'settled',
      approval: {
        id: expect.any(String),
        record,
        candidacy,
        outcome: 'approved',
        domain: 'tax',
        approver: S.principal,
        grantProvenance: [
          {
            grant: sGrant,
            grantedBy: {
              kind: 'principal',
              principal: 'admin@example.com',
              credential: 'ec-admin',
            },
            grantedAt: expect.any(Date),
            selfGrant: false,
          },
        ],
        decidedBy: 'core.single-actor.v1',
        recordedAt: new Date(AT),
        attribution: attribution?.id,
      },
    });
    expect(attribution).toMatchObject({
      request_id: 'r-act',
      principal: S.principal,
      target_kind: 'memoryCandidacy',
    });
    expect(await row('memory_records', record)).toMatchObject({
      approval_state: 'approved',
      tier: 'semantic',
      scope: 'environment',
      session_id: null,
      domain: 'tax',
      current_candidacy: candidacy,
      writer_registration: AGENT,
      writer_instance: 'i-w',
    });
    expect(await row('memory_candidacies', candidacy)).toMatchObject({
      outcome: 'approved',
      settled_at: new Date(AT),
      reject_reason: null,
    });
    expect(await approvalsOf(record)).toHaveLength(1);
    expect((await pinsOf(candidacy)).every((p) => p.released_at === null)).toBe(true);
    for (const s of spans.slice(0, 2))
      expect(await withTransaction(m.owner, (tx) => isKept(tx, E, s.traceId, s.spanId))).toBe(true);
    // The seam was given references and platform facts only (BR-MC-20, 24).
    expect(calls).toEqual([
      {
        environment: E,
        candidacy,
        record,
        domain: 'tax',
        act: { kind: 'approve', tier: 'semantic' },
        approver: { principal: S.principal },
        actAttribution: attribution?.id,
        writer: { logicalAgent: AGENT, sponsor: 'd@example.com' },
        proposalAttribution: proposal,
      },
    ]);
  });

  it('a settled candidacy: approve and reject are not_a_candidate, and the record keeps one approval record', async () => {
    const { candidacy } = await candidate();
    expect((await approveAs(S, candidacy)).kind).toBe('settled');
    const records = await attributionCount(m);
    expect(await approveAs(S, candidacy)).toEqual({ kind: 'not_a_candidate' });
    expect(await rejectAs(S, candidacy)).toEqual({ kind: 'not_a_candidate' });
    expect(await attributionCount(m)).toBe(records);
    const record = (await row('memory_candidacies', candidacy)).record as string;
    expect(await approvalsOf(record)).toHaveLength(1);
  });

  it('as procedural under two grants: both recorded, by grantedAt then grant (TC-MC-020)', async () => {
    const self = await grant(m, E, R.principal, ['memory:approve:tax'], R.principal);
    const other = await grant(m, E, R.principal, ['memory:approve:tax'], S.principal);
    const { candidacy } = await candidate();
    const outcome = await approveAs(R, candidacy, 'procedural');
    expect(outcome).toMatchObject({
      kind: 'settled',
      approval: {
        approver: R.principal,
        grantProvenance: [
          {
            grant: self,
            grantedBy: { kind: 'principal', principal: R.principal },
            selfGrant: true,
          },
          {
            grant: other,
            grantedBy: { kind: 'principal', principal: S.principal },
            selfGrant: false,
          },
        ],
      },
    });
    const record = (await row('memory_candidacies', candidacy)).record as string;
    expect(await row('memory_records', record)).toMatchObject({
      approval_state: 'approved',
      tier: 'procedural',
      scope: 'environment',
    });
  });
});

describe('reject (BR-MC-22, 27; TC-MC-006, 018)', () => {
  it('settles rejected with the reason: the record none, its domain and candidacy cleared, its pins released', async () => {
    const { candidacy } = await candidate();
    const outcome = await rejectAs(S, candidacy, 'placeholder reason');
    expect(outcome).toMatchObject({
      kind: 'settled',
      approval: { candidacy, outcome: 'rejected', domain: 'tax', decidedBy: SINGLE_ACTOR },
    });
    const record = (await row('memory_candidacies', candidacy)).record as string;
    expect(await row('memory_records', record)).toMatchObject({
      approval_state: 'none',
      tier: 'episodic',
      domain: null,
      current_candidacy: null,
    });
    expect(await row('memory_candidacies', candidacy)).toMatchObject({
      outcome: 'rejected',
      settled_at: new Date(AT),
      reject_reason: 'placeholder reason',
      release_pending: false,
    });
    const pins = await pinsOf(candidacy);
    expect(pins).toHaveLength(2);
    expect(pins.every((p) => p.released_at !== null)).toBe(true);
    expect(
      (await recordsFor(m, E, 'rejectCandidate')).filter((r) => r.target_id === candidacy),
    ).toHaveLength(1);
  });

  it('without a reason: reject_reason null (TC-MC-018)', async () => {
    const { candidacy } = await candidate();
    expect((await rejectAs(S, candidacy)).kind).toBe('settled');
    expect(await row('memory_candidacies', candidacy)).toMatchObject({ reject_reason: null });
  });

  it('a reason above 1024 characters is a RangeError, before any statement (S2 refuses it first)', async () => {
    const { candidacy } = await candidate();
    const f = faulty(() => undefined);
    await expect(
      rejectAs(S, candidacy, 'x'.repeat(1025), deps({ store: f.store })),
    ).rejects.toBeInstanceOf(RangeError);
    expect(f.statements).toEqual([]);
  });

  it('a release failure: the rejection commits with release_pending true, the pins still held (BR-MC-27)', async () => {
    const { candidacy } = await candidate();
    const f = faulty((st) => (st === CONTROL_SQL.releasePins ? FAIL : undefined));
    expect((await rejectAs(S, candidacy, undefined, deps({ store: f.store }))).kind).toBe(
      'settled',
    );
    expect(await row('memory_candidacies', candidacy)).toMatchObject({
      outcome: 'rejected',
      release_pending: true,
    });
    expect((await pinsOf(candidacy)).every((p) => p.released_at === null)).toBe(true);
  });
});

describe('a re-proposal is a new candidacy; the old one acts on nothing (BR-MC-15a, 41; TC-MC-027)', () => {
  it('C1 rejected, the record proposed again as C2: acts on C1 are not_a_candidate, C2 unchanged, then settled', async () => {
    const record = await episodic(m, E, spans.slice(2, 4));
    const c1 = (await propose(m, E, record, 'tax')).candidacy;
    expect((await rejectAs(S, c1)).kind).toBe('settled');
    const proposal = await agentRecord(m, E, 'proposeCandidate');
    const again = await withTransaction(m.owner, (tx) =>
      openCandidacy(tx, E, { record, domain: 'tax', proposalAttributionRef: proposal }),
    );
    expect(again).toMatchObject({ kind: 'opened' });
    const c2 = (again as { candidacy: string }).candidacy;
    expect(c2).not.toBe(c1);
    expect(await approveAs(S, c1)).toEqual({ kind: 'not_a_candidate' });
    expect(await rejectAs(S, c1)).toEqual({ kind: 'not_a_candidate' });
    expect(await row('memory_candidacies', c2)).toMatchObject({ outcome: 'open' });
    expect(await row('memory_records', record)).toMatchObject({
      approval_state: 'candidate',
      current_candidacy: c2,
    });
    expect((await approveAs(S, c2)).kind).toBe('settled');
  });
});

describe('forbidden before the seam, alike for absent, unheld and E2’s (BR-MC-17, 44; TC-MC-024, 031, 033)', () => {
  it('an absent id, another domain’s holder, and E2’s candidacy in E: forbidden, the seam not called, nothing changed', async () => {
    const { candidacy } = await candidate();
    const e2Spans = await submitSpans(m, E2, freshTrace(), 1);
    const e2 = await candidate(e2Spans, E2);
    const { calls, promotion } = countingSeam();
    const records = await attributionCount(m);
    for (const [human, id] of [
      [S, 'AAAAAAAAAAAAAAAAAAAAAA'],
      [L, candidacy],
      [S, e2.candidacy],
    ] as const) {
      expect(await approveAs(human, id, 'semantic', deps({ promotion }))).toEqual({
        kind: 'forbidden',
      });
      expect(await rejectAs(human, id, undefined, deps({ promotion }))).toEqual({
        kind: 'forbidden',
      });
    }
    expect(calls).toEqual([]);
    expect(await attributionCount(m)).toBe(records);
    expect(await row('memory_candidacies', candidacy)).toMatchObject({ outcome: 'open' });
    expect(await row('memory_candidacies', e2.candidacy, E2)).toMatchObject({ outcome: 'open' });
  });

  it('a grant revoked between review and act: forbidden, decided before the seam (TC-MC-033)', async () => {
    const V = {
      principal: 'v@example.com',
      credential: { kind: 'environmentCredential' as const, id: 'ec-v' },
    };
    const only = await grant(m, E, V.principal, ['memory:approve:tax']);
    const { candidacy } = await candidate();
    expect((await review(m.deps(AT), { environment: E, human: V, candidacy })).kind).toBe('review');
    await revoke(m, only);
    const { calls, promotion } = countingSeam();
    expect(await approveAs(V, candidacy, 'semantic', deps({ promotion }))).toEqual({
      kind: 'forbidden',
    });
    expect(calls).toEqual([]);
    expect(await row('memory_candidacies', candidacy)).toMatchObject({ outcome: 'open' });
    const record = (await row('memory_candidacies', candidacy)).record as string;
    expect(await approvalsOf(record)).toEqual([]);
  });

  it('an empty grant provenance refuses the act as forbidden, before the seam (BR-MC-19; row 4b)', async () => {
    const { candidacy } = await candidate();
    const { calls, promotion } = countingSeam();
    const f = faulty((st) =>
      st === REGISTRY_SQL.grantProvenance ? ('SELECT 1 WHERE false' as Statement) : undefined,
    );
    expect(await approveAs(S, candidacy, 'semantic', deps({ store: f.store, promotion }))).toEqual({
      kind: 'forbidden',
    });
    expect(calls).toEqual([]);
    expect(await row('memory_candidacies', candidacy)).toMatchObject({ outcome: 'open' });
  });
});

describe('one transaction: serialized, atomic, authority inside it (BR-MC-16, 17, 25, 45; NFR-MC-02)', () => {
  it('two concurrent approvals: one settled, one not_a_candidate', async () => {
    const { candidacy } = await candidate();
    const outcomes = await Promise.all([approveAs(S, candidacy), approveAs(S, candidacy)]);
    expect(outcomes.map((o) => o.kind).sort()).toEqual(['not_a_candidate', 'settled']);
  });

  it('a concurrent approval and rejection: one settles, the other is not_a_candidate', async () => {
    const { candidacy } = await candidate();
    const outcomes = await Promise.all([approveAs(S, candidacy), rejectAs(S, candidacy)]);
    expect(outcomes.map((o) => o.kind).sort()).toEqual(['not_a_candidate', 'settled']);
  });

  it('a failure injected after the approval record: unavailable, and nothing changed', async () => {
    const { candidacy } = await candidate();
    const record = (await row('memory_candidacies', candidacy)).record as string;
    const records = await attributionCount(m);
    let written = false;
    const f = faulty((st) => {
      if (st === MEMORY_SQL.insertApproval) written = true;
      else if (written) return FAIL;
      return undefined;
    });
    await expect(
      approveAs(S, candidacy, 'semantic', deps({ store: f.store })),
    ).rejects.toMatchObject({
      name: 'UnavailableError',
    });
    expect(written).toBe(true);
    expect(await row('memory_candidacies', candidacy)).toMatchObject({ outcome: 'open' });
    expect(await row('memory_records', record)).toMatchObject({ approval_state: 'candidate' });
    expect(await approvalsOf(record)).toEqual([]);
    expect(await attributionCount(m)).toBe(records);
  });

  it('a failed attribution record: unavailable, and nothing changed (BR-MC-45; C-1)', async () => {
    const { candidacy } = await candidate();
    const record = (await row('memory_candidacies', candidacy)).record as string;
    const f = faulty((st) => (st === ATTRIBUTION_SQL.insertRecord ? FAIL : undefined));
    await expect(rejectAs(S, candidacy, undefined, deps({ store: f.store }))).rejects.toMatchObject(
      {
        name: 'UnavailableError',
      },
    );
    expect(await row('memory_candidacies', candidacy)).toMatchObject({ outcome: 'open' });
    expect(await approvalsOf(record)).toEqual([]);
    expect((await pinsOf(candidacy)).every((p) => p.released_at === null)).toBe(true);
  });

  it('the authority and grant provenance are read inside the act’s one transaction, after the locks', async () => {
    const { candidacy } = await candidate();
    const f = faulty(() => undefined);
    expect((await approveAs(S, candidacy, 'semantic', deps({ store: f.store }))).kind).toBe(
      'settled',
    );
    expect(f.transactions).toBe(1);
    const order = [
      MEMORY_SQL.lockCandidacy,
      MEMORY_SQL.lockRecord,
      REGISTRY_SQL.heldSet,
      REGISTRY_SQL.grantProvenance,
      ATTRIBUTION_SQL.insertRecord,
      MEMORY_SQL.insertApproval,
    ];
    const at = order.map((st) => f.statements.indexOf(st));
    expect(at.every((i) => i >= 0)).toBe(true);
    expect([...at].sort((a, b) => a - b)).toEqual(at);
  });
});

describe('approvalHistory (BR-MC-32, 33; TC-MC-007, 018)', () => {
  it('D’s approval records by recordedAt then id, each as its act answered, unchanged after a revocation', async () => {
    const H2 = {
      principal: 'h2@example.com',
      credential: { kind: 'environmentCredential' as const, id: 'ec-h2' },
    };
    const first = await grant(m, E, H2.principal, ['memory:approve:legal']);
    const legal = async () => propose(m, E, await episodic(m, E, spans.slice(4, 6)), 'legal');
    const a = await approve(deps({ clock: clockAt('2026-12-31T12:00:01Z') }), {
      environment: E,
      human: H2,
      candidacy: (await legal()).candidacy,
      tier: 'semantic',
    });
    const b = await reject(deps({ clock: clockAt('2026-12-31T12:00:02Z') }), {
      environment: E,
      human: H2,
      candidacy: (await legal()).candidacy,
      reason: 'placeholder reason',
    });
    const c = await reject(deps({ clock: clockAt('2026-12-31T12:00:03Z') }), {
      environment: E,
      human: H2,
      candidacy: (await legal()).candidacy,
    });
    // A simulated revocation (MC-QA-1 A): a second grant, then the first removed by the owner.
    await grant(m, E, H2.principal, ['memory:approve:legal']);
    await revoke(m, first);
    const before = (await recordsFor(m, E, 'readApprovalHistory')).length;
    const page = await approvalHistory(m.deps(), { environment: E, human: H2, domain: 'legal' });
    const approval = (o: unknown) => (o as { approval: unknown }).approval;
    expect(page).toEqual({
      items: [
        { approvalRecord: approval(a) },
        { approvalRecord: approval(b), rejectionReason: 'placeholder reason' },
        { approvalRecord: approval(c) },
      ],
    });
    expect(page.items[0]!.approvalRecord.grantProvenance.map((g) => g.grant)).toEqual([first]);
    const records = await recordsFor(m, E, 'readApprovalHistory');
    expect(records).toHaveLength(before + 1);
    expect(records.at(-1)).toMatchObject({ target_kind: 'knowledgeDomain', target_id: 'legal' });
  });

  it('holds none of E2’s records, nor another domain’s (TC-MC-031 step 3)', async () => {
    const e2Spans = await submitSpans(m, E2, freshTrace(), 1);
    await grant(m, E2, S.principal, ['memory:approve:tax']);
    const e2 = await candidate(e2Spans, E2);
    expect(
      (
        await approve(deps(), {
          environment: E2,
          human: S,
          candidacy: e2.candidacy,
          tier: 'semantic',
        })
      ).kind,
    ).toBe('settled');
    const inE = await approvalHistory(m.deps(), { environment: E, human: S, domain: 'tax' });
    const e2Approvals = (
      await m.t.owner.query(`SELECT id FROM approval_records WHERE environment = $1`, [
        E2.environment,
      ])
    ).rows.map((r) => (r as { id: string }).id);
    expect(e2Approvals).toHaveLength(1);
    expect(inE.items.map((i) => i.approvalRecord.id)).not.toContain(e2Approvals[0]);
    expect(inE.items.every((i) => i.approvalRecord.domain === 'tax')).toBe(true);
  });
});
