// SPDX-License-Identifier: FSL-1.1-ALv2
//
// G3.2 (F-1; BR-TC-15, 16; CG-TC-D1 A): readItems with a human reader, as S2 calls it, against
// E's store as S2's role, soorma_env_app: TC-TC-004 (the items, one readTraces record naming the
// human, no envelope), 020 (pages of a trace, each item once), 022 (a cursor of another reader
// refused), the human path never calling sponsorOf, and I1. The control (I7): a cursor U4's code
// wrote for an agent, kept below as written by read.ts at 6c41f3f, still reads after F-1; U4's
// read.test.ts and S5's tests run unedited beside this file.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { sponsorForRecord } from '../../registry/src/registrations.ts';
import {
  CursorError,
  readItems,
  type HumanReadRequest,
  type ReadDeps,
  type ReadRequest,
} from '../src/read.ts';
import { H, recordsFor, S, seedItem } from './control-support.ts';
import { clockAt, E, E2, openTraceStore, registeredAgent, type TraceStore } from './store.ts';

let s: TraceStore;

/** The I7 trace: two items at fixed times, so U4's cursor for it is one fixed text. */
const I7_TRACE = '7e7e7e7e7e7e7e7e7e7e7e7e7e7e7e01';
const I7_SPANS = ['00000000000000a1', '00000000000000a2'];
/** Written by U4's readItems (read.ts at 6c41f3f) for agent-r, selection { traceId: I7_TRACE }, limit 1. */
const U4_CURSOR =
  'WyIxNzk4MzU4NDAwMDAxMDAwIiwiN2U3ZTdlN2U3ZTdlN2U3ZTdlN2U3ZTdlN2U3ZTdlMDEiLCIwMDAwMDAwMDAwMDAwMGExIiwiX2F0NnJBY0RlVElHTDdydmJtU0RvTGNweXJ0RkJyT1pSV3pkQ3ZmZW90QSJd';

/** TC-TC-020's trace: seven items. */
const TRACE_7 = '7e7e7e7e7e7e7e7e7e7e7e7e7e7e7e07';
const sid = (i: number): string => (0xb0 + i).toString(16).padStart(16, '0');

beforeAll(async () => {
  s = await openTraceStore();
  await registeredAgent(s, E, 'agent-r', 'h@example.com');
  await seedItem(s, E, I7_TRACE, I7_SPANS[0]!, null, '2026-12-27T08:00:00.001Z');
  await seedItem(s, E, I7_TRACE, I7_SPANS[1]!, I7_SPANS[0], '2026-12-27T08:00:00.002Z');
  for (let i = 0; i < 7; i++)
    await seedItem(s, E, TRACE_7, sid(i), null, `2026-12-27T09:00:00.00${i}Z`);
});
afterAll(async () => {
  await s?.close();
});

/** S2's deps: E's store as soorma_env_app, and a sponsorOf the human path must never call. */
const humanDeps = (): ReadDeps => ({
  store: s.db.store,
  clock: clockAt('2026-12-30T00:00:00Z'),
  sponsorOf: () => {
    throw new Error('sponsorOf called on the human path');
  },
});
/** S5's deps: E's store as soorma_env_plane (U4's). */
const agentDeps = (): ReadDeps => ({
  store: s.plane,
  clock: clockAt('2026-12-30T00:00:00Z'),
  sponsorOf: sponsorForRecord,
});
const ENVELOPE = {
  chain: [{ agent: 'agent-r', instance: 'r-1' }],
  origin: { originMode: 'autonomous' },
  reBroadening: { loadBearing: false },
};
const agentRead = (over: Partial<ReadRequest> = {}): ReadRequest => ({
  environment: E,
  agent: {
    registration: 'agent-r',
    instance: 'r-1',
    credential: { kind: 'agentCredential', id: 'c-r' },
  },
  envelope: ENVELOPE,
  selection: { traceId: I7_TRACE },
  ...over,
});
const humanRead = (over: Partial<HumanReadRequest> = {}, human = H): HumanReadRequest => ({
  environment: E,
  human,
  selection: { traceId: I7_TRACE },
  ...over,
});
const idsOf = (items: readonly unknown[]): string[] =>
  items.map((i) => (i as { span: { spanId: string } }).span.spanId);
const byRequest = async (requestId: string) =>
  (await recordsFor(s, E, 'readTraces')).filter((r) => r['request_id'] === requestId);

describe('I7: a cursor written by U4’s code for an agent still reads', () => {
  it('U4’s cursor for agent-r is the text it wrote, and it reads the next item', async () => {
    const first = await readItems(agentDeps(), agentRead({ limit: 1 }));
    expect(first.nextCursor).toBe(U4_CURSOR);
    const next = await readItems(agentDeps(), agentRead({ cursor: U4_CURSOR }));
    expect(idsOf(next.items)).toEqual([I7_SPANS[1]]);
  });
});

describe('TC-TC-004: a human reads a trace, as S2 (BR-TC-15)', () => {
  it('the items in order, stamped; one readTraces record naming the human, no envelope; sponsorOf never called', async () => {
    const page = await readItems(humanDeps(), humanRead({ requestId: 'h-004' }));
    expect(page.nextCursor).toBeUndefined();
    expect(idsOf(page.items)).toEqual(I7_SPANS);
    const stamps = (
      page.items[0] as { span: { attributes: { key: string }[] } }
    ).span.attributes.map((a) => a.key);
    expect(stamps).toContain('soorma.logical_agent');
    const records = await byRequest('h-004');
    expect(records).toHaveLength(1);
    expect(records[0]).toMatchObject({
      actor_kind: 'human',
      principal: H.principal,
      credential_kind: 'environmentCredential',
      credential_id: H.credential.id,
      registration: null,
      instance: null,
      sponsor: null,
      chain: null,
      origin: null,
    });
  });
});

describe('TC-TC-020: a human pages through a trace, each item once', () => {
  it('limit 3 over seven items: 3, 3 and 1, in order, each page one record', async () => {
    const seen: string[] = [];
    const sizes: number[] = [];
    let cursor: string | undefined;
    let pages = 0;
    do {
      const page = await readItems(
        humanDeps(),
        humanRead({
          requestId: `h-020-${pages}`,
          selection: { traceId: TRACE_7 },
          limit: 3,
          ...(cursor ? { cursor } : {}),
        }),
      );
      sizes.push(page.items.length);
      seen.push(...idsOf(page.items));
      expect(await byRequest(`h-020-${pages}`)).toHaveLength(1);
      cursor = page.nextCursor;
      pages += 1;
    } while (cursor);
    expect(sizes).toEqual([3, 3, 1]);
    expect(seen).toEqual([0, 1, 2, 3, 4, 5, 6].map(sid));
  });
});

describe('TC-TC-022: a cursor presented by another reader is refused (BR-TC-16)', () => {
  it('a human’s cursor by an agent, an agent’s by a human, a human’s by another human: CursorError, no record', async () => {
    const h = await readItems(humanDeps(), humanRead({ limit: 1 }));
    const r = await readItems(agentDeps(), agentRead({ limit: 1 }));
    expect(h.nextCursor).toBeDefined();
    expect(r.nextCursor).toBeDefined();
    expect(h.nextCursor).not.toBe(r.nextCursor);
    const cases: [ReadDeps, unknown][] = [
      [agentDeps(), agentRead({ cursor: h.nextCursor, requestId: 'x-022-0' })],
      [humanDeps(), humanRead({ cursor: r.nextCursor, requestId: 'x-022-1' })],
      [humanDeps(), humanRead({ cursor: h.nextCursor, requestId: 'x-022-2' }, S)],
      [
        humanDeps(),
        humanRead({ cursor: h.nextCursor, requestId: 'x-022-3', selection: { traceId: TRACE_7 } }),
      ],
    ];
    for (const [i, [deps, request]] of cases.entries()) {
      await expect(readItems(deps, request as never), String(i)).rejects.toBeInstanceOf(
        CursorError,
      );
      expect(await byRequest(`x-022-${i}`)).toEqual([]);
    }
    const next = await readItems(humanDeps(), humanRead({ cursor: h.nextCursor }));
    expect(idsOf(next.items)).toEqual([I7_SPANS[1]]);
  });
});

describe('I1: a human of E2 reads nothing of E', () => {
  it('E’s trace identifier read in E2: no items', async () => {
    const page = await readItems(humanDeps(), humanRead({ environment: E2 }));
    expect(page.items).toEqual([]);
  });
});
