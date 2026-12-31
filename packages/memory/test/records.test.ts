// SPDX-License-Identifier: FSL-1.1-ALv2
//
// G4.3 (M2 U6 memory-control): the record shape's data-access functions for U7 (BR-MC-40, 41;
// domain-entities §1; NFR-MC-10), as the store's owner (D-ID-MC-03), on spans submitted through
// U4's ingest. insertAgentRecord writes an agent-written record, approval state none, with its
// citations; each record rule refused as a typed outcome with nothing written; 64 citations
// written, 65 a RangeError with nothing written. openCandidacy opens a candidacy and pins every
// citation under {memory, candidacy id} in the same transaction; a span no longer recorded
// refuses it whole, with no candidacy and no pin (FR-014). A re-proposal after rejection opening a
// new candidacy is in acts.test.ts, with the rejection.
import { withTransaction } from '@soorma/env-store';
import { isKept, type SpanRef } from '@soorma/trace';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { registerDomain } from '../src/domains.ts';
import { insertAgentRecord, openCandidacy, type AgentRecordInput } from '../src/records.ts';
import {
  agentRecord,
  AGENT,
  countIn,
  E,
  E2,
  episodic,
  freshTrace,
  H,
  openMemoryStore,
  submitSpans,
  type MemoryStore,
} from './support.ts';

let m: MemoryStore;
let spans: SpanRef[];
let e2Spans: SpanRef[];
let write: string;
beforeAll(async () => {
  m = await openMemoryStore();
  spans = await submitSpans(m, E, freshTrace(), 65);
  e2Spans = await submitSpans(m, E2, freshTrace(), 1);
  write = await agentRecord(m, E, 'writeMemoryRecord');
  await registerDomain(m.deps(), { environment: E, human: H, name: 'tax' });
});
afterAll(async () => {
  await m?.close();
});

const ACCEPTED = new Date('2026-12-31T09:20:00Z');
const cite = (refs: readonly SpanRef[]) => refs.map((s) => ({ ...s, acceptedAt: ACCEPTED }));
const input = (over: Partial<AgentRecordInput> = {}): AgentRecordInput => ({
  tier: 'episodic',
  scope: 'agent',
  content: 'placeholder content',
  writer: { registration: AGENT, instance: 'i-w' },
  citations: cite(spans.slice(0, 2)),
  attributionRef: write,
  ...over,
});
const insert = (over: Partial<AgentRecordInput> = {}, env = E) =>
  withTransaction(m.owner, (tx) => insertAgentRecord(tx, env, input(over)));
const counts = async () => [
  await countIn(m, E, 'memory_records'),
  await countIn(m, E, 'memory_citations'),
  await countIn(m, E, 'memory_candidacies'),
  await countIn(m, E, 'trace_pins'),
];
const row = async (table: string, id: string) =>
  (
    await m.t.owner.query(
      `SELECT * FROM ${table} WHERE organization = $1 AND project = $2 AND environment = $3
          AND id = $4`,
      [E.organization, E.project, E.environment, id],
    )
  ).rows[0] as Record<string, unknown> | undefined;

describe('insertAgentRecord (BR-MC-40; domain-entities §1.1 to §1.3)', () => {
  it('writes an agent-written episodic record, approval state none, with its citations', async () => {
    const outcome = await insert();
    expect(outcome).toMatchObject({ kind: 'written' });
    const id = (outcome as { id: string }).id;
    expect(await row('memory_records', id)).toMatchObject({
      tier: 'episodic',
      provenance: 'agent-written',
      scope: 'agent',
      session_id: null,
      approval_state: 'none',
      domain: null,
      content: 'placeholder content',
      writer_registration: AGENT,
      writer_instance: 'i-w',
      writer_principal: null,
      attribution_ref: write,
      current_candidacy: null,
    });
    const { rows } = await m.t.owner.query(
      `SELECT trace_id, span_id, accepted_at FROM memory_citations WHERE record = $1
        ORDER BY span_id`,
      [id],
    );
    expect(rows).toEqual(
      spans
        .slice(0, 2)
        .map((s) => ({ trace_id: s.traceId, span_id: s.spanId, accepted_at: ACCEPTED })),
    );
  });

  it('writes a working session-scoped record with its session and no citation', async () => {
    const outcome = await insert({
      tier: 'working',
      scope: 'session',
      sessionId: 'session-1',
      citations: [],
    });
    expect(outcome).toMatchObject({ kind: 'written' });
    expect(await row('memory_records', (outcome as { id: string }).id)).toMatchObject({
      tier: 'working',
      scope: 'session',
      session_id: 'session-1',
    });
  });

  it('refuses each record rule as a typed outcome, writing nothing', async () => {
    const before = await counts();
    const refusals: [Partial<AgentRecordInput>, string][] = [
      [{ tier: 'semantic' as AgentRecordInput['tier'] }, 'invalid_tier'],
      [{ scope: 'environment' as AgentRecordInput['scope'] }, 'invalid_scope'],
      [{ scope: 'session' }, 'session_mismatch'],
      [{ scope: 'agent', sessionId: 'session-1' }, 'session_mismatch'],
      [{ tier: 'working', citations: cite(spans.slice(0, 1)) }, 'citations_not_episodic'],
      [
        { citations: cite([{ traceId: spans[0]!.traceId, spanId: 'ffffffffffffffff' }]) },
        'span_not_recorded',
      ],
      [{ citations: cite(e2Spans) }, 'span_not_recorded'],
    ];
    for (const [over, reason] of refusals)
      expect(await insert(over), reason).toEqual({ kind: 'refused', reason });
    expect(await counts()).toEqual(before);
  });

  it('64 citations are written; 65 are a RangeError, with nothing written (NFR-MC-10)', async () => {
    const written = await insert({ citations: cite(spans.slice(0, 64)) });
    expect(written).toMatchObject({ kind: 'written' });
    const { rows } = await m.t.owner.query(
      'SELECT count(*)::int AS n FROM memory_citations WHERE record = $1',
      [(written as { id: string }).id],
    );
    expect(rows[0]).toEqual({ n: 64 });
    const before = await counts();
    await expect(insert({ citations: cite(spans) })).rejects.toBeInstanceOf(RangeError);
    expect(await counts()).toEqual(before);
  });

  it('a span cited twice is a RangeError, with nothing written', async () => {
    const before = await counts();
    await expect(insert({ citations: cite([spans[0]!, spans[0]!]) })).rejects.toBeInstanceOf(
      RangeError,
    );
    expect(await counts()).toEqual(before);
  });
});

describe('openCandidacy (BR-MC-41; FR-014)', () => {
  it('opens a candidacy, sets the record candidate in D, and pins every citation under it', async () => {
    const record = await episodic(m, E, spans.slice(2, 5));
    const proposal = await agentRecord(m, E, 'proposeCandidate');
    const outcome = await withTransaction(m.owner, (tx) =>
      openCandidacy(tx, E, { record, domain: 'tax', proposalAttributionRef: proposal }),
    );
    expect(outcome).toMatchObject({ kind: 'opened' });
    const candidacy = (outcome as { candidacy: string }).candidacy;
    expect(await row('memory_candidacies', candidacy)).toMatchObject({
      record,
      domain: 'tax',
      proposal_attribution_ref: proposal,
      outcome: 'open',
      settled_at: null,
      reject_reason: null,
      release_pending: false,
    });
    expect(await row('memory_records', record)).toMatchObject({
      approval_state: 'candidate',
      domain: 'tax',
      current_candidacy: candidacy,
    });
    const { rows } = await m.t.owner.query(
      `SELECT trace_id, span_id FROM trace_pins
        WHERE citing_plane = 'memory' AND citing_id = $1 AND released_at IS NULL
        ORDER BY span_id`,
      [candidacy],
    );
    expect(rows).toEqual(
      spans.slice(2, 5).map((s) => ({ trace_id: s.traceId, span_id: s.spanId })),
    );
    for (const s of spans.slice(2, 5))
      expect(await withTransaction(m.owner, (tx) => isKept(tx, E, s.traceId, s.spanId))).toBe(true);
  });

  it('refuses each candidacy rule as a typed outcome, creating nothing', async () => {
    const working = await withTransaction(m.owner, (tx) =>
      insertAgentRecord(tx, E, input({ tier: 'working', citations: [] })),
    );
    const bare = await withTransaction(m.owner, (tx) =>
      insertAgentRecord(tx, E, input({ citations: [] })),
    );
    const candidate = await episodic(m, E, spans.slice(5, 6));
    const proposal = await agentRecord(m, E, 'proposeCandidate');
    const open = (record: string, domain = 'tax', env = E) =>
      withTransaction(m.owner, (tx) =>
        openCandidacy(tx, env, { record, domain, proposalAttributionRef: proposal }),
      );
    expect(await open(candidate)).toMatchObject({ kind: 'opened' });
    const fresh = await episodic(m, E, spans.slice(6, 7));
    const e2Record = await episodic(m, E2, e2Spans);
    const before = await counts();
    const refusals: [Promise<unknown>, string][] = [
      [open('AAAAAAAAAAAAAAAAAAAAAA'), 'not_found'],
      [open(e2Record), 'not_found'],
      [open((working as { id: string }).id), 'not_episodic'],
      [open((bare as { id: string }).id), 'no_citations'],
      [open(candidate), 'not_none'],
      [open(fresh, 'nope'), 'domain_inactive'],
    ];
    for (const [outcome, reason] of refusals)
      expect(await outcome, reason).toEqual({ kind: 'refused', reason });
    expect(await counts()).toEqual(before);
    expect(await row('memory_records', fresh)).toMatchObject({ approval_state: 'none' });
  });

  it('a cited span no longer recorded in E refuses the candidacy whole: no candidacy, no pin', async () => {
    const [kept, gone] = [spans[7]!, spans[8]!];
    const record = await episodic(m, E, [kept, gone]);
    // The window's expiry, simulated by the store's owner on U4's table (not a memory row).
    await m.t.owner.query(
      `DELETE FROM trace_items WHERE organization = $1 AND project = $2 AND environment = $3
          AND trace_id = $4 AND span_id = $5`,
      [E.organization, E.project, E.environment, gone.traceId, gone.spanId],
    );
    const proposal = await agentRecord(m, E, 'proposeCandidate');
    const before = await counts();
    expect(
      await withTransaction(m.owner, (tx) =>
        openCandidacy(tx, E, { record, domain: 'tax', proposalAttributionRef: proposal }),
      ),
    ).toEqual({ kind: 'refused', reason: 'span_not_recorded' });
    expect(await counts()).toEqual(before);
    expect(await row('memory_records', record)).toMatchObject({
      approval_state: 'none',
      current_candidacy: null,
    });
  });
});
