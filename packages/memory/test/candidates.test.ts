// SPDX-License-Identifier: FSL-1.1-ALv2
//
// G4.4 (M2 U6 memory-control): listing and review (BR-MC-10 to 12, 45; NFR-MC-11), against E's
// store as S2's role, on fixture candidates written through insertAgentRecord and openCandidacy as
// the store's owner. The package halves of TC-MC-004 (list and review), 019 (the 4 MiB rendering
// budget), 024 (another domain's holder), 028 (an unreached citation), 030 (a reached citation not
// recorded in E) and 031 (E2's candidacy identifier in E). Review decides its own authority inside
// its transaction, from the candidacy's D (MC-Q5 A); an absent, another environment's or an unheld
// candidacy is forbidden alike; a refusal writes no record; the read writes one.
import { recordAttribution } from '@soorma/attribution';
import { newRecordId, withTransaction } from '@soorma/env-store';
import { ingest, renderSpans, type SpanRef } from '@soorma/trace';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { sponsorForRecord } from '../../registry/src/registrations.ts';
import { maximumSizeRequest } from '../../trace/test/support.ts';
import { listCandidates, review, WIDENING } from '../src/candidates.ts';
import { registerDomain } from '../src/domains.ts';
import {
  AGENT,
  attributionCount,
  clockAt,
  E,
  E2,
  episodic,
  freshTrace,
  grant,
  H,
  N,
  openMemoryStore,
  propose,
  PROPOSAL_ENVELOPE,
  recordsFor,
  S,
  sid,
  submitSpans,
  type MemoryStore,
} from './support.ts';

const L = {
  principal: 'l@example.com',
  credential: { kind: 'environmentCredential' as const, id: 'ec-l' },
};
let m: MemoryStore;
let spans: SpanRef[];
let first: { candidacy: string; record: string };
beforeAll(async () => {
  m = await openMemoryStore();
  for (const env of [E, E2])
    for (const name of ['tax', 'legal'])
      await registerDomain(m.deps(), { environment: env, human: H, name });
  await grant(m, E, S.principal, ['memory:approve:tax', 'trace:read']);
  await grant(m, E, N.principal, ['memory:approve:tax']);
  await grant(m, E, L.principal, ['memory:approve:legal', 'trace:read']);
  spans = await submitSpans(m, E, freshTrace(), 4);
  // Cited out of (trace, span) order: review returns them in order.
  const record = await episodic(m, E, [spans[1]!, spans[0]!], 'placeholder content: a lesson');
  first = { record, candidacy: (await propose(m, E, record, 'tax')).candidacy };
});
afterAll(async () => {
  await m?.close();
});

const reviewAs = (human: typeof S, candidacy: string, env = E) =>
  review(m.deps(), { environment: env, human, requestId: 'r-rev', candidacy });
const rendered = async (span: SpanRef) =>
  (await withTransaction(m.app, (tx) => renderSpans(tx, E, [span], 4 * 1024 * 1024))).items[0]
    ?.item;

describe('listCandidates (BR-MC-10; TC-MC-004)', () => {
  it('D’s open candidacies by proposedAt then id, each a summary; one listCandidates record naming D', async () => {
    const second = await propose(m, E, await episodic(m, E, [spans[2]!]), 'tax');
    await propose(m, E, await episodic(m, E, [spans[2]!]), 'legal');
    const before = (await recordsFor(m, E, 'listCandidates')).length;
    const page = await listCandidates(m.deps(), { environment: E, human: S, domain: 'tax' });
    expect(page.nextCursor).toBeUndefined();
    expect(page.items.map((c) => c.id)).toEqual([first.candidacy, second.candidacy]);
    expect(page.items[0]).toEqual({
      id: first.candidacy,
      record: first.record,
      domain: 'tax',
      proposedAt: expect.any(Date),
      tier: 'episodic',
      writer: { logicalAgent: AGENT, instance: 'i-w' },
    });
    expect(page.items[0]!.proposedAt.getTime()).toBeLessThanOrEqual(
      page.items[1]!.proposedAt.getTime(),
    );
    const records = await recordsFor(m, E, 'listCandidates');
    expect(records).toHaveLength(before + 1);
    expect(records.at(-1)).toMatchObject({ target_kind: 'knowledgeDomain', target_id: 'tax' });
  });
});

describe('review (BR-MC-11, 12; TC-MC-004, 024, 028, 031)', () => {
  it('shows the record whole, the proposer from its attribution record, each reached citation rendered, in order', async () => {
    const before = (await recordsFor(m, E, 'reviewCandidate')).length;
    const outcome = await reviewAs(S, first.candidacy);
    expect(outcome).toEqual({
      kind: 'review',
      review: {
        candidacy: first.candidacy,
        record: first.record,
        content: 'placeholder content: a lesson',
        tier: 'episodic',
        writer: { logicalAgent: AGENT, instance: 'i-w' },
        proposer: { origin: PROPOSAL_ENVELOPE.origin, chain: PROPOSAL_ENVELOPE.chain },
        domain: 'tax',
        citations: [
          { ...spans[0]!, item: await rendered(spans[0]!) },
          { ...spans[1]!, item: await rendered(spans[1]!) },
        ],
        widening: WIDENING,
      },
    });
    expect(WIDENING).toMatch(/environment/);
    expect(WIDENING).toMatch(/memory:read/);
    const records = await recordsFor(m, E, 'reviewCandidate');
    expect(records).toHaveLength(before + 1);
    expect(records.at(-1)).toMatchObject({
      request_id: 'r-rev',
      principal: S.principal,
      target_kind: 'memoryCandidacy',
      target_id: first.candidacy,
    });
  });

  it('a reviewer whose trace read does not reach the spans: each citation its reference, unreached (TC-MC-028)', async () => {
    const outcome = await reviewAs(N, first.candidacy);
    expect(outcome).toMatchObject({
      kind: 'review',
      review: {
        content: 'placeholder content: a lesson',
        citations: [
          { ...spans[0]!, notRendered: 'unreached' },
          { ...spans[1]!, notRendered: 'unreached' },
        ],
      },
    });
    for (const c of (outcome as unknown as { review: { citations: object[] } }).review.citations)
      expect(c).not.toHaveProperty('item');
  });

  it('an absent id, another domain’s holder, and E2’s candidacy in E: forbidden alike, no record (TC-MC-024, 031)', async () => {
    const e2Spans = await submitSpans(m, E2, freshTrace(), 1);
    const e2 = await propose(m, E2, await episodic(m, E2, e2Spans), 'tax');
    const records = await attributionCount(m);
    expect(await reviewAs(S, 'AAAAAAAAAAAAAAAAAAAAAA')).toEqual({ kind: 'forbidden' });
    expect(await reviewAs(L, first.candidacy)).toEqual({ kind: 'forbidden' });
    expect(await reviewAs(S, e2.candidacy)).toEqual({ kind: 'forbidden' });
    expect(await attributionCount(m)).toBe(records);
  });

  it('a reached citation whose span is not recorded in E: its reference, not_recorded (TC-MC-030)', async () => {
    const [kept, gone] = [spans[3]!, { traceId: spans[3]!.traceId, spanId: sid(9) }];
    expect(await submitSpans(m, E, gone.traceId, 1, 9)).toEqual([gone]);
    const record = await episodic(m, E, [kept, gone]);
    const { candidacy } = await propose(m, E, record, 'tax');
    // A fault simulated by the store's owner on U5's and U4's tables: the pin, then the item, gone.
    await m.t.owner.query(`DELETE FROM trace_pins WHERE citing_id = $1 AND span_id = $2`, [
      candidacy,
      gone.spanId,
    ]);
    await m.t.owner.query(
      `DELETE FROM trace_items WHERE organization = $1 AND project = $2 AND environment = $3
          AND trace_id = $4 AND span_id = $5`,
      [E.organization, E.project, E.environment, gone.traceId, gone.spanId],
    );
    expect(await reviewAs(S, candidacy)).toMatchObject({
      kind: 'review',
      review: {
        citations: [
          { ...kept, item: await rendered(kept) },
          { ...gone, notRendered: 'not_recorded' },
        ],
      },
    });
  });
});

describe('review’s rendering budget: 4 MiB as serialized, always one (BR-MC-12 as amended; TC-MC-019)', () => {
  let small: SpanRef[];
  let big: SpanRef;
  beforeAll(async () => {
    const t = freshTrace();
    small = await submitSpans(m, E, t, 1);
    const body = maximumSizeRequest();
    const scope = (
      (body.resourceSpans as Record<string, unknown>[])[0]!.scopeSpans as Record<string, unknown>[]
    )[0]!;
    big = { traceId: t, spanId: sid(5) };
    Object.assign((scope.spans as Record<string, unknown>[])[0]!, big);
    const result = await ingest(
      {
        store: m.t.plane,
        clock: clockAt('2026-12-31T09:00:00Z'),
        sponsorOf: sponsorForRecord,
        log: { dropped: () => undefined },
      },
      {
        environment: E,
        agent: {
          registration: AGENT,
          instance: 'i-w',
          credential: { kind: 'agentCredential', id: 'c-w' },
        },
        spanContractVersion: 1,
        body,
      },
    );
    expect(result.accepted).toBe(1);
    small.push(...(await submitSpans(m, E, t, 1, 6)));
  });

  it('spans totalling more than the budget: those within it rendered, the rest over_budget, every citation returned', async () => {
    const { candidacy } = await propose(
      m,
      E,
      await episodic(m, E, [small[0]!, big, small[1]!]),
      'tax',
    );
    expect(await reviewAs(S, candidacy)).toMatchObject({
      kind: 'review',
      review: {
        citations: [
          { ...small[0]!, item: await rendered(small[0]!) },
          { ...big, notRendered: 'over_budget' },
          { ...small[1]!, notRendered: 'over_budget' },
        ],
      },
    });
  });

  it('a first reached span above the budget: rendered alone, the rest over_budget', async () => {
    const { candidacy } = await propose(m, E, await episodic(m, E, [big, small[1]!]), 'tax');
    const outcome = (await reviewAs(S, candidacy)) as unknown as {
      review: { citations: { item?: unknown; notRendered?: string }[] };
    };
    expect(outcome).toMatchObject({ kind: 'review' });
    expect(outcome.review.citations.map((c) => [c.item !== undefined, c.notRendered])).toEqual([
      [true, undefined],
      [false, 'over_budget'],
    ]);
  });
});

describe('the proposer, from the proposal’s attribution record only (BR-MC-12; MC-Q4 A)', () => {
  it('a proposal record without an envelope’s chain and origin fails closed: unavailable', async () => {
    const proposal = newRecordId();
    await withTransaction(m.app, (tx) =>
      recordAttribution(tx, {
        id: proposal,
        recordedAt: new Date('2026-12-31T09:40:00Z'),
        environment: E,
        operation: 'proposeCandidate',
        actor: { kind: 'human', principal: H.principal, credential: H.credential },
      }),
    );
    const record = await episodic(m, E, [spans[2]!]);
    const { openCandidacy } = await import('../src/records.ts');
    const opened = await withTransaction(m.owner, (tx) =>
      openCandidacy(tx, E, { record, domain: 'tax', proposalAttributionRef: proposal }),
    );
    await expect(reviewAs(S, (opened as { candidacy: string }).candidacy)).rejects.toMatchObject({
      name: 'UnavailableError',
    });
  });
});
