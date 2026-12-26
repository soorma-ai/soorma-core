// SPDX-License-Identifier: FSL-1.1-ALv2
//
// S5's limits (NFR-TD-01 to 05, 17; BR-TD-19, 32): the 64 request permits, the
// byte budget equal to the body bound, the 4 read permits, the 10 s deadline.
// Every overload is 503 unavailable with Retry-After 5, nothing recorded, no
// attribution record, no settings, and one throttle.refused naming its limit.
// The counts are S5's; the waits are shortened here (quickLimits), and their
// values are asserted from settings.ts. TC-TD-012: an attribution write that
// fails is 503, nothing recorded.
import { connect, type Socket } from 'node:net';
import { setTimeout as sleep } from 'node:timers/promises';
import { Store } from '@soorma/service-kit';
import { BOUNDS } from '@soorma/trace';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  testEnvDatabase,
  type TestEnvDatabase,
} from '../../../packages/env-store/test/harness/database.ts';
import { ByteBudget, reservationOf } from '../src/budget.ts';
import { defaultLimits } from '../src/runtime.ts';
import * as settings from '../src/settings.ts';
import {
  agentWith,
  draft,
  freshTrace,
  plane,
  planeStore,
  quickLimits,
  read,
  READER,
  recordsOf,
  requestIdOf,
  requestOf,
  sid,
  span,
  submit,
  SUBMIT_HEADERS,
  totals,
  type Plane,
  type Response,
} from './support.ts';

const WAIT = 250;
let db: TestEnvDatabase;

beforeAll(async () => {
  db = await testEnvDatabase();
});
afterAll(async () => {
  await db?.drop();
});

/** An overload: 503, Retry-After 5, no settings, nothing recorded, throttle.refused naming the limit. */
async function overloaded(g: Plane, r: Response, limit: string, before: unknown): Promise<void> {
  expect(r.status, r.text).toBe(503);
  expect(r.headers['retry-after']).toBe('5');
  expect(r.body.code).toBe('unavailable');
  expect(r.body).not.toHaveProperty('settings');
  expect(await totals(g)).toEqual(before);
  expect(g.log.named('throttle.refused').filter((e) => e.requestId === requestIdOf(r))).toEqual([
    expect.objectContaining({ code: limit }),
  ]);
}

describe("S5's values (NFR-TD-01 to 05)", () => {
  it('64 permits and 1 s; a budget of the body bound and 1 s; 4 reads and 1 s; 10 s; Retry-After 5', () => {
    expect(settings.REQUEST_PERMITS).toBe(64);
    expect(settings.PERMIT_WAIT_MS).toBe(1000);
    expect(settings.BYTE_BUDGET).toBe(BOUNDS.bodyBound);
    expect(BOUNDS.bodyBound).toBe(16_777_216);
    expect(settings.BUDGET_WAIT_MS).toBe(1000);
    expect(settings.READ_PERMITS).toBe(4);
    expect(settings.READ_WAIT_MS).toBe(1000);
    expect(settings.INGEST_DEADLINE_MS).toBe(10_000);
    expect(settings.RETRY_AFTER_SECONDS).toBe(5);
    const d = defaultLimits();
    expect([d.requests.permits, d.budget.capacity, d.reads.permits, d.deadlineMs]).toEqual([
      64, 16_777_216, 4, 10_000,
    ]);
  });
});

describe('NFR-TD-01: the request throttle (BR-TD-32)', () => {
  it('the 65th request in flight waits, and past the wait is 503 with Retry-After 5', async () => {
    const limits = quickLimits({ waitMs: WAIT });
    const g = await plane(db, { limits });
    try {
      const c = await agentWith(g);
      const held = await Promise.all(Array.from({ length: 64 }, () => limits.requests.acquire()));
      const before = await totals(g);
      const started = Date.now();
      const r = await submit(g, c, requestOf([span(freshTrace(), sid(0))]));
      expect(Date.now() - started).toBeGreaterThanOrEqual(WAIT - 20);
      await overloaded(g, r, 'requests', before);
      held.forEach((release) => release());
      expect((await submit(g, c, requestOf([span(freshTrace(), sid(0))]))).status).toBe(200);
    } finally {
      await g.close();
    }
  });
});

describe('NFR-TD-02: the byte budget', () => {
  it('reservations wait in arrival order and are admitted as earlier ones release, each once', async () => {
    const b = new ByteBudget({ capacity: 100, waitMs: 5_000 });
    const first = await b.reserve(60);
    const order: string[] = [];
    const big = b.reserve(80).then((r) => (order.push('big'), r));
    const small = b.reserve(10).then((r) => (order.push('small'), r));
    await sleep(20);
    // 40 bytes are free, and the small one fits, but it arrived behind the big one.
    expect(order).toEqual([]);
    first();
    first();
    const bigRelease = await big;
    const smallRelease = await small;
    expect(order).toEqual(['big', 'small']);
    expect(b.available).toBe(10);
    bigRelease();
    smallRelease();
    smallRelease();
    expect(b.available).toBe(100);
  });

  it('a wait past its limit is UnavailableError; an aborted waiter leaves the queue', async () => {
    const b = new ByteBudget({ capacity: 10, waitMs: 50 });
    const all = await b.reserve(10);
    await expect(b.reserve(1)).rejects.toMatchObject({
      name: 'UnavailableError',
      message: 'bytes',
    });
    const controller = new AbortController();
    const waiting = b.reserve(5, controller.signal);
    controller.abort();
    await expect(waiting).rejects.toMatchObject({ name: 'AcquireAbortedError' });
    all();
    expect(b.available).toBe(10);
  });

  it('a declared length is reserved; none declared reserves the bound; above the bound reserves nothing', () => {
    const req = (length?: string) =>
      ({ headers: length === undefined ? {} : { 'content-length': length } }) as never;
    expect(reservationOf(req('1234'), 100_000)).toBe(1234);
    expect(reservationOf(req(), 100_000)).toBe(100_000);
    expect(reservationOf(req('100001'), 100_000)).toBeUndefined();
  });

  it('a 16 MiB body waits behind another holding the budget, and past the wait is 503', async () => {
    const limits = quickLimits({ waitMs: WAIT });
    const g = await plane(db, { limits });
    try {
      const c = await agentWith(g);
      const release = await limits.budget.reserve(limits.budget.capacity);
      const before = await totals(g);
      const r = await submit(g, c, requestOf([span(freshTrace(), sid(0))]));
      await overloaded(g, r, 'bytes', before);
      release();
      expect(limits.budget.available).toBe(BOUNDS.bodyBound);
    } finally {
      await g.close();
    }
  });

  it('an over-bound declared length is 413 with no reservation taken', async () => {
    const limits = quickLimits({ waitMs: WAIT });
    const g = await plane(db, { limits });
    try {
      const c = await agentWith(g);
      // Everything but one byte is held: any reservation at all would wait, then 503.
      const release = await limits.budget.reserve(limits.budget.capacity - 1);
      const r = await submit(g, c, Buffer.alloc(BOUNDS.bodyBound + 1, 0x20));
      expect(r.status).toBe(413);
      release();
      expect(limits.budget.available).toBe(BOUNDS.bodyBound);
    } finally {
      await g.close();
    }
  });

  it('every reservation is released after its response', async () => {
    const limits = quickLimits({ waitMs: WAIT });
    const g = await plane(db, { limits });
    try {
      const c = await agentWith(g);
      for (const body of [requestOf([span(freshTrace(), sid(0))]), '{not json', {}])
        await submit(g, c, body);
      await submit(g, 'nope', {});
      expect(limits.budget.available).toBe(BOUNDS.bodyBound);
    } finally {
      await g.close();
    }
  });
});

describe('NFR-TD-03: the read permits', () => {
  it('a fifth read waits, and past the wait is 503: no items, no attribution record', async () => {
    const limits = quickLimits({ waitMs: WAIT });
    const g = await plane(db, { limits });
    try {
      const reader = await agentWith(g, READER);
      const held = await Promise.all(Array.from({ length: 4 }, () => limits.reads.acquire()));
      const before = await totals(g);
      const r = await read(g, reader, { draft: draft(), traceId: freshTrace() });
      await overloaded(g, r, 'reads', before);
      expect(r.body).not.toHaveProperty('items');
      held.forEach((release) => release());
      expect((await read(g, reader, { draft: draft(), traceId: freshTrace() })).status).toBe(200);
    } finally {
      await g.close();
    }
  });
});

/** The test store, its attribution insert held `ms` (or failing) on its way to the database. */
function storeWithAttribution(
  db: TestEnvDatabase,
  on: { delayMs?: number; fail?: boolean },
): Store {
  const pool = planeStore(db).pool;
  const proxied = new Proxy(pool, {
    get(target, property) {
      if (property === 'connect')
        return async () => {
          const client = await target.connect();
          return new Proxy(client, {
            get(c, p) {
              if (p === 'query')
                return async (text: unknown, params?: unknown[]) => {
                  if (String(text).includes('INSERT INTO attribution_records')) {
                    if (on.delayMs !== undefined) await sleep(on.delayMs);
                    if (on.fail) throw new Error('connection terminated');
                  }
                  return c.query(text as string, params);
                };
              const v = Reflect.get(c, p) as unknown;
              return typeof v === 'function' ? (v as (...a: unknown[]) => unknown).bind(c) : v;
            },
          });
        };
      const v = Reflect.get(target, property) as unknown;
      return typeof v === 'function' ? (v as (...a: unknown[]) => unknown).bind(target) : v;
    },
  });
  return new Store(proxied, { name: 'env' });
}

describe('NFR-TD-05: the ingest deadline', () => {
  it('a statement held past the deadline: 503 at the deadline, rolled back, nothing recorded, the budget free', async () => {
    const store = storeWithAttribution(db, { delayMs: 600 });
    const limits = quickLimits({ waitMs: WAIT, deadlineMs: 300 });
    const g = await plane(db, { store, limits });
    try {
      const c = await agentWith(g);
      const t = freshTrace();
      const before = await totals(g);
      const started = Date.now();
      const r = await submit(g, c, requestOf([span(t, sid(0))]));
      const took = Date.now() - started;
      expect(took).toBeGreaterThanOrEqual(280);
      expect(took).toBeLessThan(600);
      await overloaded(g, r, 'deadline', before);
      expect(limits.budget.available).toBe(BOUNDS.bodyBound);
      // The held statement completes, the transaction then rolls back.
      await sleep(700);
      expect(await totals(g)).toEqual(before);
      expect(await recordsOf(g, requestIdOf(r))).toEqual([]);
    } finally {
      await g.close();
      await store.close();
    }
  });

  it('a body that stops arriving holds its reservation only to the deadline, then 503 and the budget free', async () => {
    const limits = quickLimits({ waitMs: WAIT, deadlineMs: 300 });
    const g = await plane(db, { limits });
    let socket: Socket | undefined;
    try {
      const c = await agentWith(g);
      const url = new URL(await g.listen());
      socket = connect(Number(url.port), url.hostname);
      const received: Buffer[] = [];
      socket.on('data', (d: Buffer) => received.push(d));
      const closed = new Promise<'closed'>((resolve) =>
        socket?.on('close', () => resolve('closed')),
      );
      await new Promise<void>((resolve) => socket?.once('connect', () => resolve()));
      const headers = {
        ...SUBMIT_HEADERS,
        authorization: `Bearer ${c.token}`,
        'content-type': 'application/json',
        'content-length': '100000',
      };
      socket.write(
        `POST /spans HTTP/1.1\r\nHost: x\r\n${Object.entries(headers)
          .map(([k, v]) => `${k}: ${v}`)
          .join('\r\n')}\r\n\r\n{"resourceSpans":[`,
      );
      await sleep(100);
      expect(limits.budget.available).toBe(BOUNDS.bodyBound - 100_000);
      // S5 answers at the deadline and closes the connection; a bounded wait, never a hang.
      expect(await Promise.race([closed, sleep(2_000).then(() => 'open')])).toBe('closed');
      const text = Buffer.concat(received).toString('utf8');
      expect(text).toMatch(/^HTTP\/1\.1 503/);
      expect(text).toMatch(/retry-after: 5/i);
      expect(limits.budget.available).toBe(BOUNDS.bodyBound);
      expect(g.log.named('throttle.refused').map((e) => e.code)).toContain('deadline');
    } finally {
      socket?.destroy();
      await g.close();
    }
  });
});

describe('TC-TD-012: an attribution write that fails is an availability failure (BR-TD-19)', () => {
  it('503 unavailable with Retry-After 5: no result, no item, no identity, no record, no settings', async () => {
    const store = storeWithAttribution(db, { fail: true });
    const g = await plane(db, { store });
    try {
      const c = await agentWith(g);
      const t = freshTrace();
      const before = await totals(g);
      const r = await submit(g, c, requestOf([span(t, sid(0))]));
      expect(r.status, r.text).toBe(503);
      expect(r.headers['retry-after']).toBe('5');
      expect(r.body.code).toBe('unavailable');
      expect(r.body).not.toHaveProperty('settings');
      expect(r.body).not.toHaveProperty('accepted');
      expect(await totals(g)).toEqual(before);
      expect(g.log.named('store.unavailable').map((e) => e.requestId)).toContain(requestIdOf(r));
      expect(g.log.named('spans.refused').filter((e) => e.requestId === requestIdOf(r))).toEqual(
        [],
      );
    } finally {
      await g.close();
      await store.close();
    }
  });
});
