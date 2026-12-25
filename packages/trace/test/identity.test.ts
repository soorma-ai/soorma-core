// SPDX-License-Identifier: FSL-1.1-ALv2
//
// G3.4: the identity rule (BR-TD-20, 33, 34; NFR-TD-07; L1 rows 1a to 1e), against the store as
// soorma_env_plane: TC-TD-019 (a retry from either instance is already recorded and writes
// nothing), 020 (another agent's or another structure's item is duplicate), 021 (submission
// order; a rejected item spends no identity), 023 (another environment is another identity); a
// seeded identity with no item is spent; two racing submissions in opposite orders both complete,
// one item per identity; and the statement count is the same for 1 and 512 items.
import { withTransaction } from '@soorma/env-store';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { capture } from '../src/capture.ts';
import { recordUnderIdentityRule, type Candidate, type IdentityOutcome } from '../src/identity.ts';
import { createJudge } from '../src/judge.ts';
import { stampsFor, type Submitter } from '../src/stamp.ts';
import { clone, fixture, requestOf, spanOf } from './support.ts';
import { counting, E, E2, openTraceStore, type TraceStore } from './store.ts';

let s: TraceStore;
beforeAll(async () => {
  s = await openTraceStore();
});
afterAll(async () => {
  await s?.close();
});

type Json = Record<string, unknown>;
const judge = createJudge();
const A1: Submitter = { registration: 'agent-a', instance: 'i-1' };
const A2: Submitter = { registration: 'agent-a', instance: 'i-2' };
const B1: Submitter = { registration: 'agent-b', instance: 'j-1' };

let n = 0;
/** A fresh trace identifier, so each test owns its identities. */
const freshTrace = (): string => (++n).toString(16).padStart(32, 'a');

const span = (traceId: string, spanId: string, over: Json = {}): Json => ({
  ...spanOf(fixture('valid/01-well-formed-item.json')),
  traceId,
  spanId,
  ...over,
});

/** The kept candidates of a request, as ingest builds them under keep_content. */
function candidates(request: unknown): Candidate[] {
  return judge
    .judge(request, 1, () => {})
    .flatMap((o) =>
      o.outcome === 'accepted'
        ? [
            {
              traceId: o.traceId,
              spanId: o.spanId,
              kind: o.kind,
              item: capture(o.item, 'keep_content').item,
            },
          ]
        : [],
    );
}

async function submit(
  env: typeof E,
  who: Submitter,
  spans: unknown[],
  at = '2026-12-25T10:00:00Z',
  resource?: unknown,
): Promise<IdentityOutcome[]> {
  return withTransaction(s.plane, (tx) =>
    recordUnderIdentityRule(tx, {
      environment: env,
      stamps: stampsFor(env, who, 'captured', new Date(at), 1),
      candidates: candidates(requestOf(spans, resource)),
    }),
  );
}

const rowsOf = async (env: typeof E, traceId: string) =>
  (
    await s.owner.query(
      `SELECT span_id, instance, logical_agent, recorded_at, item FROM trace_items
        WHERE organization = $1 AND project = $2 AND environment = $3 AND trace_id = $4
        ORDER BY span_id`,
      [env.organization, env.project, env.environment, traceId],
    )
  ).rows as {
    span_id: string;
    instance: string;
    logical_agent: string;
    recorded_at: Date;
    item: string;
  }[];

describe('TC-TD-019: a retry by the same logical agent, from either instance, writes nothing', () => {
  it('recorded once; then already recorded from i-1 and from i-2, the record unchanged', async () => {
    const t = freshTrace();
    const x = span(t, '00000000000000a1');
    const y = span(t, '00000000000000a2');
    expect(await submit(E, A1, [x, y])).toEqual(['recorded', 'recorded']);
    const before = await rowsOf(E, t);
    expect(await submit(E, A1, [x, y], '2026-12-25T10:05:00Z')).toEqual([
      'alreadyRecorded',
      'alreadyRecorded',
    ]);
    // From the other instance, with other content and another service.instance.id claimed.
    const x2 = clone(x);
    (x2.attributes as Json[])[0]!.value = { stringValue: 'other content' };
    const claims = { attributes: [{ key: 'service.instance.id', value: { stringValue: 'i-9' } }] };
    expect(await submit(E, A2, [x2, y], '2026-12-25T10:10:00Z', claims)).toEqual([
      'alreadyRecorded',
      'alreadyRecorded',
    ]);
    expect(await rowsOf(E, t)).toEqual(before);
    expect(before.map((r) => r.instance)).toEqual(['i-1', 'i-1']);
  });
});

describe('TC-TD-020: another agent, or other structure, under a recorded identity is duplicate', () => {
  it('both duplicate; Z recorded; X unchanged', async () => {
    const t = freshTrace();
    const x = span(t, '00000000000000b1');
    expect(await submit(E, A1, [x])).toEqual(['recorded']);
    const before = await rowsOf(E, t);
    const z = span(t, '00000000000000b2');
    expect(await submit(E, B1, [x, z])).toEqual(['duplicate', 'recorded']);
    expect(await submit(E, A1, [span(t, '00000000000000b1', { name: 'renamed' })])).toEqual([
      'duplicate',
    ]);
    const after = await rowsOf(E, t);
    expect(after.find((r) => r.span_id === '00000000000000b1')).toEqual(before[0]);
    expect(after.map((r) => r.span_id)).toEqual(['00000000000000b1', '00000000000000b2']);
  });
});

describe('TC-TD-021: submission order within one submission; a rejected item spends no identity', () => {
  it('P recorded, P again already recorded, P differing duplicate; Q and R recorded after their rejected items', async () => {
    const t = freshTrace();
    const P = '00000000000000c1';
    const Q = '00000000000000c2';
    const R = '00000000000000c3';
    const malformedQ = span(t, Q, {
      kind: 3,
      name: 'chat m',
      attributes: [{ key: 'gen_ai.operation.name', value: { stringValue: 'chat' } }],
    });
    const reservedR = span(t, R, {
      attributes: [{ key: 'soorma.class', value: { stringValue: 'x' } }],
    });
    const request = requestOf([
      span(t, P),
      span(t, P),
      span(t, P, { name: 'differs' }),
      malformedQ,
      span(t, Q),
      reservedR,
      span(t, R),
    ]);
    const judged = judge.judge(request, 1, () => {});
    expect(judged.map((o) => (o.outcome === 'rejected' ? o.reason : 'accepted'))).toEqual([
      'accepted',
      'accepted',
      'accepted',
      'required_attribute_missing',
      'accepted',
      'reserved_attribute',
      'accepted',
    ]);
    const outcomes = await withTransaction(s.plane, (tx) =>
      recordUnderIdentityRule(tx, {
        environment: E,
        stamps: stampsFor(E, A1, 'captured', new Date('2026-12-25T10:00:00Z'), 1),
        candidates: candidates(request),
      }),
    );
    expect(outcomes).toEqual(['recorded', 'alreadyRecorded', 'duplicate', 'recorded', 'recorded']);
    const rows = await rowsOf(E, t);
    expect(rows.map((r) => r.span_id)).toEqual([P, Q, R]);
    expect(rows.map((r) => (JSON.parse(r.item) as { span: Json }).span.name)).toEqual([
      'compute totals',
      'compute totals',
      'compute totals',
    ]);
  });
});

describe('TC-TD-023: the same identifiers in another environment are another identity (I1)', () => {
  it('recorded in E, then recorded in E2, each seen only in its own environment', async () => {
    const t = freshTrace();
    expect(await submit(E, A1, [span(t, '00000000000000d1')])).toEqual(['recorded']);
    expect(await submit(E2, B1, [span(t, '00000000000000d1')])).toEqual(['recorded']);
    expect((await rowsOf(E, t)).map((r) => r.logical_agent)).toEqual(['agent-a']);
    expect((await rowsOf(E2, t)).map((r) => r.logical_agent)).toEqual(['agent-b']);
  });
});

describe('row 1e: a spent identity (an identity row with no item) answers duplicate (BR-TD-34)', () => {
  it('the seeded identity: duplicate, and no item written', async () => {
    const t = freshTrace();
    await s.owner.query(
      `INSERT INTO trace_identities (organization, project, environment, trace_id, span_id, recorded_at)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [
        E.organization,
        E.project,
        E.environment,
        t,
        '00000000000000e1',
        new Date('2026-12-01T00:00:00Z'),
      ],
    );
    expect(await submit(E, A1, [span(t, '00000000000000e1')])).toEqual(['duplicate']);
    expect(await rowsOf(E, t)).toEqual([]);
  });
});

describe('NFR-TD-07: batched, deadlock-free, one item per identity', () => {
  it('two racing submissions, overlapping identities in opposite orders: both complete', async () => {
    for (let round = 0; round < 5; round += 1) {
      const t = freshTrace();
      const ids = Array.from({ length: 40 }, (_, i) => (i + 1).toString(16).padStart(16, '0'));
      const spans = ids.map((id) => span(t, id));
      let arrived = 0;
      let release!: () => void;
      const together = new Promise<void>((r) => (release = r));
      const race = (who: Submitter, list: Json[]) =>
        withTransaction(s.plane, async (tx) => {
          arrived += 1;
          if (arrived === 2) release();
          await together;
          return recordUnderIdentityRule(tx, {
            environment: E,
            stamps: stampsFor(E, who, 'captured', new Date('2026-12-25T10:00:00Z'), 1),
            candidates: candidates(requestOf(list)),
          });
        });
      const [a, b] = await Promise.all([race(A1, spans), race(A2, [...spans].reverse())]);
      const bInOrder = [...b].reverse();
      for (let i = 0; i < ids.length; i += 1) {
        expect([a[i], bInOrder[i]].sort(), ids[i]).toEqual(['alreadyRecorded', 'recorded']);
      }
      expect((await rowsOf(E, t)).map((r) => r.span_id)).toEqual(ids);
    }
  });

  it('the same number of statements for 1 item and for 512', async () => {
    const count = async (k: number): Promise<number> => {
      const t = freshTrace();
      const spans = Array.from({ length: k }, (_, i) =>
        span(t, (i + 1).toString(16).padStart(16, '0')),
      );
      return withTransaction(s.plane, async (tx) => {
        const c = counting(tx);
        await recordUnderIdentityRule(c, {
          environment: E,
          stamps: stampsFor(E, A1, 'captured', new Date('2026-12-25T10:00:00Z'), 1),
          candidates: candidates(requestOf(spans)),
        });
        return c.statements.length;
      });
    };
    const one = await count(1);
    expect(await count(512)).toBe(one);
    expect(one).toBe(3);
  });
});
