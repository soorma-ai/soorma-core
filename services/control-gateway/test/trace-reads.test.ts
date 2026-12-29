// SPDX-License-Identifier: FSL-1.1-ALv2
//
// G4.2: the human's readTraces at S2's wire (BR-TC-13 to 16, 28; NFR-TC-11),
// raw HTTP with no SDK (I2), over U4's readItems with a human reader:
// TC-TC-004, 010, 013 (step 2), 020, 021, 022, 030 (step 2). S2 builds each
// HumanReadRequest from the verified principal and the presented credential
// only: a body carrying a human or agent member is refused at step 6 and
// reaches no read (the review's, from G3).
import { readItems } from '@soorma/trace';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { sponsorForRecord } from '../../../packages/registry/src/registrations.ts';
import { recorded, recordsFor, seedItem } from '../../../packages/trace/test/control-support.ts';
import { clockAt, registeredAgent } from '../../../packages/trace/test/store.ts';
import { problem, type Gateway } from './support.ts';
import {
  envOf,
  eventsNamed,
  humanWith,
  openTraceStore,
  readTraces,
  traceGateway,
  type TraceStore,
} from './trace-support.ts';

let s: TraceStore;
let g: Gateway;
let statements: unknown[];
const TRACE = '7e7e7e7e7e7e7e7e7e7e7e7e7e7e7ec1';
const TRACE_7 = '7e7e7e7e7e7e7e7e7e7e7e7e7e7e7ec7';
const sid = (i: number): string => (0xc0 + i).toString(16).padStart(16, '0');
const SPANS = [sid(0), sid(1)];
beforeAll(async () => {
  s = await openTraceStore();
  const watching = recorded(s.db.store);
  statements = watching.statements;
  g = await traceGateway(s, { store: watching.store });
  const env = envOf(g);
  await seedItem(s, env, TRACE, SPANS[0]!, null, '2026-12-27T08:00:00.001Z');
  await seedItem(s, env, TRACE, SPANS[1]!, SPANS[0], '2026-12-27T08:00:00.002Z');
  for (let i = 0; i < 7; i++)
    await seedItem(s, env, TRACE_7, sid(0x10 + i), null, `2026-12-27T09:00:00.00${i}Z`);
});
afterAll(async () => {
  await g?.close();
  await s?.close();
});

const idsOf = (body: unknown): string[] =>
  ((body as { items?: { span: { spanId: string } }[] }).items ?? []).map((i) => i.span.spanId);
const pointers = (r: { body: any }): unknown[] =>
  ((r.body?.errors ?? []) as { pointer?: unknown }[]).map((e) => e.pointer);
const byRequest = async (requestId: string) =>
  (await recordsFor(s, envOf(g), 'readTraces')).filter((r) => r['request_id'] === requestId);
const readsSince = (mark: number): number =>
  statements.slice(mark).filter((st) => String(st).includes('FROM trace_items')).length;

describe('TC-TC-004: a human reads a trace under trace:read (BR-TC-13 to 15)', () => {
  it('200 TracePage in order, stamped; one readTraces record naming the human, no envelope', async () => {
    const h = await humanWith(g, ['trace:read']);
    const r = await readTraces(g, h.credential, { traceId: TRACE });
    expect(r.status).toBe(200);
    expect(r.headers['content-type']).toMatch(/^application\/json/);
    expect(r.body.nextCursor).toBeUndefined();
    expect(idsOf(r.body)).toEqual(SPANS);
    const keys = (r.body.items[0].span.attributes as { key: string }[]).map((a) => a.key);
    expect(keys).toContain('soorma.logical_agent');
    const records = await byRequest(String(r.headers['soorma-request-id']));
    expect(records).toHaveLength(1);
    expect(records[0]).toMatchObject({
      actor_kind: 'human',
      principal: h.principal,
      credential_kind: 'environmentCredential',
      registration: null,
      sponsor: null,
      chain: null,
      origin: null,
    });
  });
});

describe('TC-TC-010: without trace:read, no item (BR-TC-14)', () => {
  it('403 forbidden; no read, no record; traces.human_read_denied with code forbidden and the pseudonym', async () => {
    const other = await humanWith(g, ['trace:configure']);
    const mark = statements.length;
    const before = (await recordsFor(s, envOf(g), 'readTraces')).length;
    const r = await readTraces(g, other.credential, { traceId: TRACE });
    expect(problem(r)).toEqual({ status: 403, code: 'forbidden' });
    expect(r.body.items).toBeUndefined();
    expect(readsSince(mark)).toBe(0);
    expect(await recordsFor(s, envOf(g), 'readTraces')).toHaveLength(before);
    const denied = eventsNamed(g, 'traces.human_read_denied').at(-1);
    expect(denied).toMatchObject({ code: 'forbidden' });
    expect(Object.keys(denied!).sort()).toEqual(['code', 'event', 'pseudonym', 'requestId']);
    expect(eventsNamed(g, 'traces.read_denied')).toEqual([]);
  });
});

describe('TC-TC-013 (step 2), TC-TC-021, and the reader’s identity: closed body at step 6 (BR-TC-13, 27)', () => {
  it.each([
    ['scope', { traceId: TRACE, scope: { environment: 'e2' } }],
    ['draft', { traceId: TRACE, draft: {} }],
    ['human', { traceId: TRACE, human: { principal: 'someone@example.org' } }],
    ['agent', { traceId: TRACE, agent: { registration: 'agent-r', instance: 'r-1' } }],
  ])(
    'a %s member: 400 unknown_field at its pointer; no read, no record, no event',
    async (member, body) => {
      const h = await humanWith(g, ['trace:read']);
      const mark = statements.length;
      const before = (await recordsFor(s, envOf(g), 'readTraces')).length;
      const deniedBefore = eventsNamed(g, 'traces.human_read_denied').length;
      const r = await readTraces(g, h.credential, body);
      expect(problem(r)).toEqual({ status: 400, code: 'unknown_field' });
      expect(pointers(r)).toEqual([`/${member}`]);
      expect(readsSince(mark)).toBe(0);
      expect(await recordsFor(s, envOf(g), 'readTraces')).toHaveLength(before);
      expect(eventsNamed(g, 'traces.human_read_denied')).toHaveLength(deniedBefore);
    },
  );

  it('two selections, or from not before to: malformed_request, no read', async () => {
    const h = await humanWith(g, ['trace:read']);
    const mark = statements.length;
    const both = await readTraces(g, h.credential, {
      traceId: TRACE,
      from: '2026-12-27T00:00:00Z',
      to: '2026-12-28T00:00:00Z',
    });
    expect(problem(both)).toEqual({ status: 400, code: 'malformed_request' });
    const backwards = await readTraces(g, h.credential, {
      from: '2026-12-28T00:00:00Z',
      to: '2026-12-27T00:00:00Z',
    });
    expect(problem(backwards)).toEqual({ status: 400, code: 'malformed_request' });
    expect(pointers(backwards)).toEqual(['/from']);
    expect(readsSince(mark)).toBe(0);
  });
});

describe('TC-TC-020: a human pages through a trace on S2, each item once (BR-TC-15)', () => {
  it('limit 3 over seven items: 3, 3 and 1, in order; each page one record naming the human', async () => {
    const h = await humanWith(g, ['trace:read']);
    const sizes: number[] = [];
    const seen: string[] = [];
    let cursor: string | undefined;
    do {
      const r = await readTraces(g, h.credential, {
        traceId: TRACE_7,
        limit: 3,
        ...(cursor ? { cursor } : {}),
      });
      expect(r.status).toBe(200);
      sizes.push((r.body as { items: unknown[] }).items.length);
      seen.push(...idsOf(r.body));
      const records = await byRequest(String(r.headers['soorma-request-id']));
      expect(records.map((x) => x['principal'])).toEqual([h.principal]);
      cursor = r.body.nextCursor as string | undefined;
    } while (cursor);
    expect(sizes).toEqual([3, 3, 1]);
    expect(seen).toEqual([0, 1, 2, 3, 4, 5, 6].map((i) => sid(0x10 + i)));
  });
});

describe('TC-TC-022: a cursor presented by another reader is refused (BR-TC-16)', () => {
  it('H’s cursor by S, an agent’s by H, H’s with another selection: 400 at /cursor, no record; its event', async () => {
    const h = await humanWith(g, ['trace:read']);
    const other = await humanWith(g, ['trace:read']);
    const first = await readTraces(g, h.credential, { traceId: TRACE, limit: 1 });
    const cursor = first.body.nextCursor as string;
    expect(cursor).toBeDefined();
    await registeredAgent(s, envOf(g), 'agent-r', h.principal);
    const agentPage = await readItems(
      { store: s.plane, clock: clockAt('2026-12-30T00:00:00Z'), sponsorOf: sponsorForRecord },
      {
        environment: envOf(g),
        agent: {
          registration: 'agent-r',
          instance: 'r-1',
          credential: { kind: 'agentCredential', id: 'c-r' },
        },
        envelope: {
          chain: [{ agent: 'agent-r', instance: 'r-1' }],
          origin: { originMode: 'autonomous' },
          reBroadening: { loadBearing: false },
        },
        selection: { traceId: TRACE },
        limit: 1,
      },
    );
    expect(agentPage.nextCursor).toBeDefined();
    const before = (await recordsFor(s, envOf(g), 'readTraces')).length;
    const deniedBefore = eventsNamed(g, 'traces.human_read_denied').length;
    const refused = [
      await readTraces(g, other.credential, { traceId: TRACE, cursor }),
      await readTraces(g, h.credential, { traceId: TRACE, cursor: agentPage.nextCursor }),
      await readTraces(g, h.credential, { traceId: TRACE_7, cursor }),
    ];
    for (const [i, r] of refused.entries()) {
      expect(problem(r), String(i)).toEqual({ status: 400, code: 'malformed_request' });
      expect(pointers(r), String(i)).toEqual(['/cursor']);
    }
    expect(await recordsFor(s, envOf(g), 'readTraces')).toHaveLength(before);
    const denied = eventsNamed(g, 'traces.human_read_denied').slice(deniedBefore);
    expect(denied.map((e) => e.code)).toEqual([
      'malformed_request',
      'malformed_request',
      'malformed_request',
    ]);
    const next = await readTraces(g, h.credential, { traceId: TRACE, cursor });
    expect(idsOf(next.body)).toEqual([SPANS[1]]);
  });
});

describe('TC-TC-030 (step 2): the largest valid read body fits S2’s bound (NFR-TC-11)', () => {
  it('64 logical agents of 64 characters, 16 kinds, both times and a 512-character cursor’s room: 200 without the cursor', async () => {
    const h = await humanWith(g, ['trace:read']);
    const body = {
      from: '2026-12-27T00:00:00.123456789+00:00',
      to: '2026-12-28T00:00:00.123456789+00:00',
      logicalAgents: Array.from({ length: 64 }, (_, i) => `a${i.toString().padStart(63, '0')}`),
      kinds: Array.from({ length: 16 }, (_, i) => `k${i.toString().padStart(63, '0')}`),
    };
    const size = Buffer.byteLength(JSON.stringify(body)) + ',"cursor":""'.length + 512;
    expect(size).toBeLessThan(16 * 1024);
    const r = await readTraces(g, h.credential, body);
    expect(r.status).toBe(200);
    expect(r.body.items).toEqual([]);
  });
});
