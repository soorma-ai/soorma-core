// SPDX-License-Identifier: FSL-1.1-ALv2
//
// G3.1 (M2 U6 memory-control; BR-MC-12a as amended, 12b; F-1): renderSpans, the rendering review
// uses for the reached citations, against E's store as S2's role, soorma_env_app. Each given span
// recorded in E rendered as readItems renders it; one not recorded in E omitted; in the given
// order while the serialized total stays within the budget, always at least one, the rest
// returned as references; only the items that can fit read (the budget plus one item held); no
// attribution record; every statement keyed on E (BR-MC-12b (1)). The roles (CG-TD-B4 A's rule):
// every statement it runs succeeds as soorma_env_app, and fails as a role holding nothing on
// trace_items (S4's). U4's and U5's tests run unedited beside this file, but T-8.
import { connectEnvStore, withTransaction } from '@soorma/env-store';
import type { Queryable, Statement, Store } from '@soorma/service-kit';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { ENV_INGEST } from '../../env-store/test/harness/roles.ts';
import { readItems, renderSpans } from '../src/read.ts';
import { RENDER_SQL, SQL } from '../src/sql.ts';
import { H, recorded, seedItem } from './control-support.ts';
import { clockAt, E, E2, openTraceStore, type TraceStore } from './store.ts';

let s: TraceStore;
let ingestRole: Store;

const T = '7e7e7e7e7e7e7e7e7e7e7e7e7e7e7ec1';
const [A, B, C] = ['00000000000000e1', '00000000000000e2', '00000000000000e3'];
const ONLY_IN_E2 = '00000000000000e4';
const UNRECORDED = '00000000000000ef';
const ref = (spanId: string) => ({ traceId: T, spanId });

beforeAll(async () => {
  s = await openTraceStore();
  ingestRole = connectEnvStore({
    ...s.db.settings,
    user: ENV_INGEST,
    password: s.db.info.ingestPassword,
  });
  // Recorded in the reverse of (trace, span) order, so the given order is not the read's.
  await seedItem(s, E, T, C, null, '2026-12-31T08:00:00.001Z');
  await seedItem(s, E, T, B, null, '2026-12-31T08:00:00.002Z');
  await seedItem(s, E, T, A, null, '2026-12-31T08:00:00.003Z');
  await seedItem(s, E2, T, ONLY_IN_E2);
});
afterAll(async () => {
  await ingestRole?.close();
  await s?.close();
});

const render = (spans: readonly { traceId: string; spanId: string }[], budget: number) =>
  withTransaction(s.db.store, (tx) => renderSpans(tx, E, spans, budget));

/** Each recorded item as readItems renders it for a human (S2's read), by span. */
async function asReadItemsRenders(): Promise<Map<string, unknown>> {
  const page = await readItems(
    {
      store: s.db.store,
      clock: clockAt('2026-12-31T09:00:00Z'),
      sponsorOf: () => {
        throw new Error('sponsorOf called on the human path');
      },
    },
    { environment: E, human: H, selection: { traceId: T } },
  );
  const bySpan = new Map<string, unknown>();
  for (const item of page.items)
    bySpan.set((item as { span: { spanId: string } }).span.spanId, item);
  return bySpan;
}

const size = (item: unknown) => Buffer.byteLength(JSON.stringify(item), 'utf8');
const attributionCount = async () =>
  Number((await s.owner.query('SELECT count(*) AS n FROM attribution_records')).rows[0].n);

describe('renderSpans: each recorded span as readItems renders it (BR-MC-12a)', () => {
  it('the rendering equals readItems’ for the same item, in the given order, with each item’s reference', async () => {
    const expected = await asReadItemsRenders();
    const result = await render([ref(A), ref(B), ref(C)], 4 * 1024 * 1024);
    expect(result).toEqual({
      items: [A, B, C].map((spanId) => ({ span: ref(spanId), item: expected.get(spanId) })),
      stoppedBefore: [],
    });
    expect(JSON.stringify(result.items[0]?.item)).toBe(JSON.stringify(expected.get(A)));
  });

  it('writes no attribution record (the review’s own record covers the read, BR-MC-45)', async () => {
    const before = await attributionCount();
    await render([ref(A), ref(B)], 4 * 1024 * 1024);
    expect(await attributionCount()).toBe(before);
  });

  it('a span not recorded in E is omitted, neither rendered nor returned as a reference', async () => {
    expect(await render([ref(A), ref(UNRECORDED), ref(B)], 4 * 1024 * 1024)).toMatchObject({
      items: [{ span: ref(A) }, { span: ref(B) }],
      stoppedBefore: [],
    });
  });

  it('no span given: nothing rendered and no statement run', async () => {
    const watched = recorded(s.db.store);
    expect(
      await watched.store.transaction((tx) => renderSpans(tx, E, [], 4 * 1024 * 1024)),
    ).toEqual({ items: [], stoppedBefore: [] });
    expect(watched.statements).toEqual([]);
  });
});

describe('renderSpans: the byte budget (BR-MC-12a as amended, MC-NFR-Q4)', () => {
  it('spans totalling more than the budget: those within it rendered, the rest returned as references, in order', async () => {
    const expected = await asReadItemsRenders();
    const budget = size(expected.get(A)) + size(expected.get(B));
    expect(await render([ref(A), ref(B), ref(C)], budget)).toEqual({
      items: [A, B].map((spanId) => ({ span: ref(spanId), item: expected.get(spanId) })),
      stoppedBefore: [ref(C)],
    });
  });

  it('a first span above the budget is rendered alone', async () => {
    const expected = await asReadItemsRenders();
    expect(await render([ref(B), ref(A), ref(C)], 1)).toEqual({
      items: [{ span: ref(B), item: expected.get(B) }],
      stoppedBefore: [ref(A), ref(C)],
    });
  });

  it('reads only the items that can fit: the budget plus one item, never the rest', async () => {
    const read: unknown[][] = [];
    const spy = (tx: Queryable): Queryable => ({
      query: (statement: Statement, params?: unknown[]) => {
        if (statement === SQL.readItems) read.push(params ?? []);
        return tx.query(statement, params);
      },
    });
    await withTransaction(s.db.store, (tx) => renderSpans(spy(tx), E, [ref(A), ref(B), ref(C)], 1));
    expect(read).toEqual([[...Object.values(E), [T], [A]]]);
  });
});

describe('renderSpans: isolation (BR-MC-12b (1); TC-MC-030 step 2; I1)', () => {
  it('asked in E for a span recorded only in E2: nothing rendered, nothing returned', async () => {
    expect(await render([ref(ONLY_IN_E2)], 4 * 1024 * 1024)).toEqual({
      items: [],
      stoppedBefore: [],
    });
    const inE2 = await withTransaction(s.db.store, (tx) =>
      renderSpans(tx, E2, [ref(ONLY_IN_E2)], 4 * 1024 * 1024),
    );
    expect(inE2.items.map((i) => i.span)).toEqual([ref(ONLY_IN_E2)]);
  });
});

describe('renderSpans: its statements under S2’s role (CG-TD-B4 A’s rule)', () => {
  it('as soorma_env_app, every statement it runs succeeds: RENDER_SQL.spanSizes, then SQL.readItems', async () => {
    const app = recorded(s.db.store);
    await app.store.transaction((tx) => renderSpans(tx, E, [ref(A), ref(B)], 4 * 1024 * 1024));
    expect(app.statements).toEqual([RENDER_SQL.spanSizes, SQL.readItems]);
  });

  it('the control: as S4’s role, which holds nothing on trace_items, it fails', async () => {
    await expect(
      ingestRole.transaction((tx) => renderSpans(tx, E, [ref(A)], 4 * 1024 * 1024)),
    ).rejects.toMatchObject({ name: 'UnavailableError' });
  });
});
