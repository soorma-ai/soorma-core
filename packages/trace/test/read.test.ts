// SPDX-License-Identifier: FSL-1.1-ALv2
//
// G3.6: the agent's read (BR-TD-25 to 29; NFR-TD-10; L1 rows 13, 15; I1) and Eval's facts
// (BR-TD-30; L1 row 16), against the store as soorma_env_plane: TC-TD-003 (a trace read, with
// the seven stamps and one readTraces record), 004 (facts only, no record), 024 (pages of a
// window in order, each item once), 026 (a cursor bound to its caller and selection), the page
// bounds (512 items; 4 MiB; one larger item alone), E2's trace asked in E (no facts, no items),
// and two parentless items from two instances (no rootSubmittingInstance, CG-TD-C4 B).
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { sponsorForRecord } from '../../registry/src/registrations.ts';
import { traceFactsForEval } from '../src/facts.ts';
import { ingest, type IngestDeps, type Submission } from '../src/ingest.ts';
import { CursorError, readItems, type ReadDeps, type ReadRequest } from '../src/read.ts';
import { fixture, requestOf, spanOf } from './support.ts';
import {
  clockAt,
  E,
  E2,
  openTraceStore,
  registeredAgent,
  seedSettings,
  type TraceStore,
} from './store.ts';

type Json = Record<string, unknown>;
let s: TraceStore;
beforeAll(async () => {
  s = await openTraceStore();
  await registeredAgent(s, E, 'agent-a', 'h@example.com');
  await registeredAgent(s, E, 'agent-r', 'h@example.com');
  await registeredAgent(s, E2, 'agent-a', 'h2@example.com');
});
afterAll(async () => {
  await s?.close();
});

const ingestDeps = (at: string): IngestDeps => ({
  store: s.plane,
  clock: clockAt(at),
  sponsorOf: sponsorForRecord,
  log: { dropped: () => undefined },
});
const submit = (body: unknown, at: string, instance = 'i-1', env = E, agent = 'agent-a') =>
  ingest(ingestDeps(at), {
    environment: env,
    agent: { registration: agent, instance, credential: { kind: 'agentCredential', id: 'c-1' } },
    spanContractVersion: 1,
    body,
  } satisfies Submission);

const readDeps = (at = '2026-12-30T00:00:00Z'): ReadDeps => ({
  store: s.plane,
  clock: clockAt(at),
  sponsorOf: sponsorForRecord,
});
const ENVELOPE = {
  chain: [{ agent: 'agent-r', instance: 'r-1' }],
  origin: { originMode: 'autonomous' },
  reBroadening: { loadBearing: false },
};
const reader = (over: Partial<ReadRequest> = {}): ReadRequest => ({
  requestId: 'read-1',
  environment: E,
  agent: {
    registration: 'agent-r',
    instance: 'r-1',
    credential: { kind: 'agentCredential', id: 'c-r' },
  },
  envelope: ENVELOPE,
  selection: { traceId: '0'.repeat(32) },
  ...over,
});

let n = 0x200;
const freshTrace = (): string => (++n).toString(16).padStart(32, 'c');
const sid = (i: number): string => (i + 1).toString(16).padStart(16, '0');
const span = (traceId: string, spanId: string, over: Json = {}): Json => ({
  ...spanOf(fixture('valid/01-well-formed-item.json')),
  traceId,
  spanId,
  ...over,
});
const attr = (item: unknown, key: string): unknown =>
  (
    (item as { span: { attributes: { key: string; value: unknown }[] } }).span.attributes.find(
      (a) => a.key === key,
    ) ?? {}
  ).value;
const idsOf = (items: readonly unknown[]): string[] =>
  items.map((i) => (i as { span: { spanId: string } }).span.spanId);
const recordsOf = async (operation: string, requestId: string) =>
  (
    await s.owner.query(
      'SELECT * FROM attribution_records WHERE operation = $1 AND request_id = $2',
      [operation, requestId],
    )
  ).rows as Json[];

/** One recorded item seeded by the owner, with an item text of about `bytes` bytes. */
async function seedItem(traceId: string, spanId: string, at: string, bytes: number): Promise<void> {
  const item = JSON.stringify({
    resource: {},
    scope: {},
    span: {
      traceId,
      spanId,
      name: 'big',
      kind: 1,
      startTimeUnixNano: '1798000000000000000',
      endTimeUnixNano: '1798000000001000000',
      attributes: [{ key: 'pad', value: { stringValue: 'x'.repeat(bytes) } }],
    },
  });
  const env = [E.organization, E.project, E.environment];
  await s.owner.query(
    `INSERT INTO trace_identities (organization, project, environment, trace_id, span_id, recorded_at)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [...env, traceId, spanId, new Date(at)],
  );
  await s.owner.query(
    `INSERT INTO trace_items (organization, project, environment, trace_id, span_id, name, kind,
       start_time_unix_nano, end_time_unix_nano, status_code, recognised_kind, logical_agent,
       instance, item_class, content_state, recorded_at, span_contract_version, item)
     VALUES ($1, $2, $3, $4, $5, 'big', 1, 1798000000000000000, 1798000000001000000, 0,
       'unrecognised', 'agent-a', 'i-1', 'asserted', 'captured', $6, '1', $7)`,
    [...env, traceId, spanId, new Date(at), item],
  );
}

describe('TC-TD-003: a trace read, with the seven stamps (BR-TD-25, 27, 29)', () => {
  it('the items as recorded, in order, stamped; one readTraces record with chain and origin', async () => {
    const t = freshTrace();
    await submit(requestOf([span(t, sid(1)), span(t, sid(0))]), '2026-12-29T10:00:00.123Z');
    const page = await readItems(
      readDeps(),
      reader({ requestId: 'read-003', selection: { traceId: t } }),
    );
    expect(page.nextCursor).toBeUndefined();
    expect(idsOf(page.items)).toEqual([sid(0), sid(1)]);
    const [first] = page.items;
    expect(attr(first, 'order.id')).toEqual({ stringValue: 'o-1' });
    expect(
      (first as { span: { attributes: { key: string }[] } }).span.attributes.slice(-7),
    ).toEqual([
      { key: 'soorma.environment', value: { stringValue: 'e' } },
      { key: 'soorma.logical_agent', value: { stringValue: 'agent-a' } },
      { key: 'soorma.instance', value: { stringValue: 'i-1' } },
      { key: 'soorma.class', value: { stringValue: 'asserted' } },
      { key: 'soorma.content_state', value: { stringValue: 'captured' } },
      { key: 'soorma.recorded_at', value: { intValue: '1798538400123000000' } },
      { key: 'soorma.span_contract_version', value: { intValue: '1' } },
    ]);
    const [record, ...more] = await recordsOf('readTraces', 'read-003');
    expect(more).toEqual([]);
    expect(record).toMatchObject({
      actor_kind: 'agent',
      registration: 'agent-r',
      instance: 'r-1',
      sponsor: 'h@example.com',
      chain: ENVELOPE.chain,
      origin: ENVELOPE.origin,
      rebroadening_load_bearing: false,
    });
  });

  it('numbers are returned exactly as stored, as JSON text', async () => {
    const t = freshTrace();
    await submit(
      requestOf([
        span(t, sid(0), {
          startTimeUnixNano: 1798000000000000000,
          endTimeUnixNano: '1798000000001000000',
        }),
      ]),
      '2026-12-29T10:00:01Z',
    );
    const page = await readItems(readDeps(), reader({ selection: { traceId: t } }));
    const text = JSON.stringify(page.items[0]);
    expect(text).toContain('"startTimeUnixNano":1798000000000000000');
    expect(text).toContain('"endTimeUnixNano":"1798000000001000000"');
  });

  it('under drop_content, read back without content and not_captured (TC-TD-033)', async () => {
    const t = freshTrace();
    await seedSettings(s, E, new Date('2026-12-29T11:00:00Z'), '0', 'drop_content');
    await submit(requestOf([span(t, sid(0))]), '2026-12-29T11:00:01Z');
    await seedSettings(s, E, new Date('2026-12-29T11:00:02Z'), '0', 'keep_content');
    const [item] = (await readItems(readDeps(), reader({ selection: { traceId: t } }))).items;
    expect(attr(item, 'order.id')).toBeUndefined();
    expect(attr(item, 'soorma.content_state')).toEqual({ stringValue: 'not_captured' });
  });
});

describe('TC-TD-024: a window paged in order, each item once (BR-TD-26; NFR-TD-10)', () => {
  it('limit 3: pages of at most 3, every item once, in order; only the last without nextCursor', async () => {
    const t1 = freshTrace();
    const t2 = freshTrace();
    await submit(
      requestOf([span(t1, sid(0)), span(t1, sid(1)), span(t2, sid(0))]),
      '2027-01-01T00:00:01Z',
    );
    await submit(requestOf([span(t2, sid(1)), span(t1, sid(2))]), '2027-01-01T00:00:02Z');
    await submit(requestOf([span(t2, sid(2)), span(t2, sid(3))]), '2027-01-01T00:00:03Z');
    const selection = { from: '2027-01-01T00:00:00Z', to: '2027-01-01T00:00:04Z' };
    const seen: string[] = [];
    let cursor: string | undefined;
    let pages = 0;
    do {
      const page = await readItems(
        readDeps(),
        reader({
          requestId: `read-024-${pages}`,
          selection,
          limit: 3,
          ...(cursor ? { cursor } : {}),
        }),
      );
      expect(page.items.length).toBeLessThanOrEqual(3);
      for (const i of page.items) {
        const sp = (i as { span: { traceId: string; spanId: string } }).span;
        seen.push(`${JSON.stringify(attr(i, 'soorma.recorded_at'))}|${sp.traceId}|${sp.spanId}`);
      }
      expect(await recordsOf('readTraces', `read-024-${pages}`)).toHaveLength(1);
      cursor = page.nextCursor;
      pages += 1;
    } while (cursor);
    expect(pages).toBe(3);
    expect(seen).toHaveLength(7);
    expect(new Set(seen).size).toBe(7);
    const keys = seen.map((k) => k.split('|').slice(1).join('|'));
    expect(keys).toEqual([
      `${t1}|${sid(0)}`,
      `${t1}|${sid(1)}`,
      `${t2}|${sid(0)}`,
      `${t1}|${sid(2)}`,
      `${t2}|${sid(1)}`,
      `${t2}|${sid(2)}`,
      `${t2}|${sid(3)}`,
    ]);
    // No limit: the default page, 512, holds the whole window.
    const all = await readItems(readDeps(), reader({ selection }));
    expect(all.items).toHaveLength(7);
    expect(all.nextCursor).toBeUndefined();
  });

  it('the window narrowed by logical agent and by kind', async () => {
    const t = freshTrace();
    await submit(requestOf([span(t, sid(0))]), '2027-01-02T00:00:01Z', 'r-1', E, 'agent-r');
    await submit(
      requestOf([span(t, sid(1), { kind: 3, name: 'registerAgent' })]),
      '2027-01-02T00:00:02Z',
    );
    const window = { from: '2027-01-02T00:00:00Z', to: '2027-01-02T00:00:03Z' };
    const byAgent = await readItems(
      readDeps(),
      reader({ selection: { ...window, logicalAgents: ['agent-r'] } }),
    );
    expect(idsOf(byAgent.items)).toEqual([sid(0)]);
    const byKind = await readItems(
      readDeps(),
      reader({ selection: { ...window, kinds: ['platform_call'] } }),
    );
    expect(idsOf(byKind.items)).toEqual([sid(1)]);
  });
});

describe('the page bounds (NFR-TD-10)', () => {
  it('513 items available: a page of 512 and a nextCursor, then the 513th', async () => {
    const t = freshTrace();
    await submit(
      requestOf(Array.from({ length: 512 }, (_, i) => span(t, sid(i)))),
      '2027-01-03T00:00:01Z',
    );
    await submit(requestOf([span(t, sid(512))]), '2027-01-03T00:00:02Z');
    const first = await readItems(readDeps(), reader({ selection: { traceId: t } }));
    expect(first.items).toHaveLength(512);
    expect(first.nextCursor).toBeDefined();
    const second = await readItems(
      readDeps(),
      reader({ selection: { traceId: t }, cursor: first.nextCursor! }),
    );
    expect(idsOf(second.items)).toEqual([sid(512)]);
    expect(second.nextCursor).toBeUndefined();
  });

  it('a page closes before the item that would take it over 4 MiB; a larger item is a page alone', async () => {
    const t = freshTrace();
    const MiB = 1024 * 1024;
    await seedItem(t, sid(0), '2027-01-04T00:00:01Z', 1.5 * MiB);
    await seedItem(t, sid(1), '2027-01-04T00:00:02Z', 1.5 * MiB);
    await seedItem(t, sid(2), '2027-01-04T00:00:03Z', 1.5 * MiB);
    await seedItem(t, sid(3), '2027-01-04T00:00:04Z', 5 * MiB);
    await seedItem(t, sid(4), '2027-01-04T00:00:05Z', 10);
    const pages: string[][] = [];
    let cursor: string | undefined;
    do {
      const page = await readItems(
        readDeps(),
        reader({ selection: { traceId: t }, ...(cursor ? { cursor } : {}) }),
      );
      const bytes = page.items.reduce<number>(
        (sum, i) => sum + Buffer.byteLength(JSON.stringify(i)),
        0,
      );
      if (page.items.length > 1) expect(bytes).toBeLessThanOrEqual(4 * MiB);
      pages.push(idsOf(page.items));
      cursor = page.nextCursor;
    } while (cursor);
    expect(pages).toEqual([[sid(0), sid(1)], [sid(2)], [sid(3)], [sid(4)]]);
  });
});

describe('TC-TD-026: the cursor is bound to its caller and selection (BR-TD-26)', () => {
  it('another selection, another caller, or altered: CursorError, nothing returned', async () => {
    const t = freshTrace();
    await submit(requestOf([span(t, sid(0)), span(t, sid(1))]), '2027-01-05T00:00:01Z');
    const page = await readItems(readDeps(), reader({ selection: { traceId: t }, limit: 1 }));
    const cursor = page.nextCursor!;
    const altered = cursor.at(-1) === 'A' ? `${cursor.slice(0, -1)}B` : `${cursor.slice(0, -1)}A`;
    const cases: ReadRequest[] = [
      reader({ selection: { traceId: freshTrace() }, cursor }),
      reader({
        selection: { traceId: t },
        cursor,
        agent: { ...reader().agent, registration: 'agent-a' },
      }),
      reader({ selection: { traceId: t }, cursor, environment: E2 }),
      reader({ selection: { traceId: t }, cursor: altered }),
      reader({ selection: { traceId: t }, cursor: `${cursor}=` }),
      reader({ selection: { traceId: t }, cursor: 'not-a-cursor' }),
    ];
    for (const [i, request] of cases.entries()) {
      await expect(
        readItems(readDeps(), { ...request, requestId: `read-026-${i}` }),
        String(i),
      ).rejects.toBeInstanceOf(CursorError);
      expect(await recordsOf('readTraces', `read-026-${i}`)).toEqual([]);
    }
    const next = await readItems(readDeps(), reader({ selection: { traceId: t }, cursor }));
    expect(idsOf(next.items)).toEqual([sid(1)]);
  });
});

describe('TC-TD-004: Eval’s facts, never content, no record (BR-TD-30)', () => {
  it('the root’s instance, the acting agents sorted, the earliest recorded at', async () => {
    const t = freshTrace();
    const before = Number(
      (await s.owner.query('SELECT count(*) AS n FROM attribution_records')).rows[0].n,
    );
    await submit(requestOf([span(t, sid(0), { parentSpanId: '' })]), '2027-01-06T00:00:01Z', 'i-7');
    await submit(
      requestOf([span(t, sid(1), { parentSpanId: sid(0) })]),
      '2027-01-06T00:00:02Z',
      'r-1',
      E,
      'agent-r',
    );
    const after = Number(
      (await s.owner.query('SELECT count(*) AS n FROM attribution_records')).rows[0].n,
    );
    expect(await traceFactsForEval(s.plane, E, t)).toEqual({
      rootSubmittingInstance: 'i-7',
      actingAgents: ['agent-a', 'agent-r'],
      ingested: new Date('2027-01-06T00:00:01Z'),
    });
    expect(
      Number((await s.owner.query('SELECT count(*) AS n FROM attribution_records')).rows[0].n),
    ).toBe(after);
    expect(after - before).toBe(2);
  });

  it('two parentless items from two instances: no rootSubmittingInstance (CG-TD-C4 B)', async () => {
    const t = freshTrace();
    await submit(requestOf([span(t, sid(0), { parentSpanId: '' })]), '2027-01-07T00:00:01Z', 'i-1');
    await submit(requestOf([span(t, sid(1), { parentSpanId: '' })]), '2027-01-07T00:00:02Z', 'i-2');
    const facts = await traceFactsForEval(s.plane, E, t);
    expect(facts).toEqual({
      actingAgents: ['agent-a'],
      ingested: new Date('2027-01-07T00:00:01Z'),
    });
    expect(facts).not.toHaveProperty('rootSubmittingInstance');
  });

  it('no root recorded: no rootSubmittingInstance; nothing recorded: no facts', async () => {
    const t = freshTrace();
    await submit(requestOf([span(t, sid(0))]), '2027-01-08T00:00:01Z');
    expect(await traceFactsForEval(s.plane, E, t)).toEqual({
      actingAgents: ['agent-a'],
      ingested: new Date('2027-01-08T00:00:01Z'),
    });
    expect(await traceFactsForEval(s.plane, E, freshTrace())).toBeUndefined();
  });
});

describe('I1: an E2 trace asked in E has no facts and no items', () => {
  it('recorded in E2 only: E answers nothing, E2 answers its own', async () => {
    const t = freshTrace();
    await submit(
      requestOf([span(t, sid(0), { parentSpanId: '' })]),
      '2027-01-09T00:00:01Z',
      'i-1',
      E2,
    );
    expect(await traceFactsForEval(s.plane, E, t)).toBeUndefined();
    expect((await readItems(readDeps(), reader({ selection: { traceId: t } }))).items).toEqual([]);
    expect(await traceFactsForEval(s.plane, E2, t)).toMatchObject({
      rootSubmittingInstance: 'i-1',
    });
  });
});
