// SPDX-License-Identifier: FSL-1.1-ALv2
//
// G4.3: the limits of S2's trace operations (NFR-TC-02, 06, 09, 15; CG-TC-E3 A),
// in S2's handlers: the 1 read permit (CG-TC-F1 A; NFR-TC-06 approved as 4), taken
// after step 9 just before readItems, a second read refused at 1 s; the settings
// write's 5 s deadline over
// its transaction; a store failure in the read or the write. Each is 503
// unavailable with Retry-After 5, nothing returned or written and no
// attribution record; the permit and the deadline log throttle.refused with
// their codes, a store failure store.unavailable. src/deadline.ts's own tests
// hold E's write lock for real.
import { withTransaction } from '@soorma/env-store';
import { UnavailableError, type Queryable, type Statement, type Store } from '@soorma/service-kit';
import { setSettings as setTrace } from '@soorma/trace';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  recordsFor,
  seedItem,
  settingsRows,
} from '../../../packages/trace/test/control-support.ts';
import { clockAt } from '../../../packages/trace/test/store.ts';
import { withinDeadline, DeadlineExpiredError } from '../src/deadline.ts';
import { problem, type Gateway } from './support.ts';
import {
  envOf,
  eventsNamed,
  humanWith,
  openTraceStore,
  readTraces,
  setSettings,
  traceGateway,
  type TraceStore,
} from './trace-support.ts';

let s: TraceStore;
const gateways: Gateway[] = [];
beforeAll(async () => {
  s = await openTraceStore();
});
afterAll(async () => {
  for (const g of gateways) await g.close();
  await s?.close();
});

/** E's store, each statement in a transaction first passed to `rule` (which may wait, or throw). */
function ruled(store: Store, rule: (statement: Statement) => Promise<void> | void): Store {
  return {
    query: (statement: Statement, params?: unknown[]) => store.query(statement, params),
    transaction: <T>(work: (tx: Queryable) => Promise<T>) =>
      store.transaction((tx) =>
        work({
          query: async (statement, params) => {
            await rule(statement);
            return tx.query(statement, params);
          },
        }),
      ),
    close: () => store.close(),
  } as unknown as Store;
}
const reads = (st: Statement): boolean => String(st).includes('FROM trace_items');
const recordInsert = (st: Statement): boolean =>
  String(st).includes('INSERT INTO attribution_records');
const TRACE = '7e7e7e7e7e7e7e7e7e7e7e7e7e7e7ed1';

/** A gateway whose store applies `rule` once `arm` is called, after the set-up's own writes. */
async function withRule(
  rule: (statement: Statement) => Promise<void> | void,
): Promise<Gateway & { arm: () => void }> {
  let armed = false;
  const g = await traceGateway(s, {
    store: ruled(s.db.store, (st) => (armed ? rule(st) : undefined)),
  });
  gateways.push(g);
  await seedItem(s, envOf(g), TRACE, '00000000000000d1');
  return Object.assign(g, { arm: () => (armed = true) });
}

describe('NFR-TC-06, CG-TC-F1 A: one read permit per S2; a second read waits, and at 1 s is refused', () => {
  it('one read held in flight; the second: 503, Retry-After 5, no items, no record, throttle.refused reads; then the first completes', async () => {
    let open!: () => void;
    const gate = new Promise<void>((r) => (open = r));
    let held = 0;
    let entered!: () => void;
    const allIn = new Promise<void>((r) => (entered = r));
    const g = await withRule(async (st) => {
      if (!reads(st)) return;
      held += 1;
      if (held === 1) {
        entered();
        await gate;
      }
    });
    const readers = await Promise.all([0, 1].map(() => humanWith(g, ['trace:read'])));
    g.arm();
    const first = readTraces(g, readers[0]!.credential, { traceId: TRACE });
    await allIn;
    const started = Date.now();
    const second = await readTraces(g, readers[1]!.credential, { traceId: TRACE });
    const waited = Date.now() - started;
    expect(problem(second)).toEqual({ status: 503, code: 'unavailable', retryAfter: '5' });
    expect(second.body.items).toBeUndefined();
    expect(waited).toBeGreaterThanOrEqual(950);
    expect(eventsNamed(g, 'throttle.refused').map((e) => e.code)).toEqual(['reads']);
    open();
    expect((await first).status).toBe(200);
    const records = await recordsFor(s, envOf(g), 'readTraces');
    expect(records.map((r) => r['principal'])).toEqual([readers[0]!.principal]);
    // The permit was released once: two more reads at once both pass, the second after the first.
    const again = await Promise.all(
      readers.map((h) => readTraces(g, h.credential, { traceId: TRACE })),
    );
    expect(again.map((r) => r.status)).toEqual([200, 200]);
  });

  it('a refused read (403) takes no permit: five denied reads while one read is held are all 403, none waits', async () => {
    let open!: () => void;
    const gate = new Promise<void>((r) => (open = r));
    let entered!: () => void;
    const allIn = new Promise<void>((r) => (entered = r));
    const g = await withRule(async (st) => {
      if (!reads(st)) return;
      entered();
      await gate;
    });
    const reader = await humanWith(g, ['trace:read']);
    const denied = await humanWith(g, ['trace:configure']);
    g.arm();
    const held = readTraces(g, reader.credential, { traceId: TRACE });
    await allIn;
    const started = Date.now();
    const refused = await Promise.all(
      [0, 1, 2, 3, 4].map(() => readTraces(g, denied.credential, { traceId: TRACE })),
    );
    expect(refused.map((r) => r.status)).toEqual([403, 403, 403, 403, 403]);
    expect(Date.now() - started).toBeLessThan(950);
    open();
    expect((await held).status).toBe(200);
  });
});

describe('NFR-TC-09: a store failure in the human read is unavailable, no items', () => {
  it.each([
    ['the read’s statement times out', reads],
    ['the attribution record cannot be written', recordInsert],
  ])('%s: 503, Retry-After 5, no items, no record', async (_name, which) => {
    const g = await withRule((st) => {
      if (which(st))
        throw new UnavailableError('the env store cannot be reached or refused the statement');
    });
    const h = await humanWith(g, ['trace:read']);
    g.arm();
    const r = await readTraces(g, h.credential, { traceId: TRACE });
    expect(problem(r)).toEqual({ status: 503, code: 'unavailable', retryAfter: '5' });
    expect(r.body.items).toBeUndefined();
    expect(await recordsFor(s, envOf(g), 'readTraces')).toEqual([]);
    expect(eventsNamed(g, 'store.unavailable')).toHaveLength(1);
  });
});

describe('NFR-TC-02: the settings write’s 5 s deadline at S2', () => {
  it('a statement held past 5 s: 503 at the deadline, Retry-After 5; no row, no record; throttle.refused deadline', async () => {
    const g = await withRule(async (st) => {
      if (recordInsert(st)) await new Promise((r) => setTimeout(r, 5_600));
    });
    const h = await humanWith(g, ['trace:configure']);
    g.arm();
    const started = Date.now();
    const r = await setSettings(g, h.credential, { capture: 'drop_content' });
    const took = Date.now() - started;
    expect(problem(r)).toEqual({ status: 503, code: 'unavailable', retryAfter: '5' });
    expect(took).toBeGreaterThanOrEqual(4_950);
    expect(took).toBeLessThan(5_500);
    expect(eventsNamed(g, 'throttle.refused').map((e) => e.code)).toEqual(['deadline']);
    expect(eventsNamed(g, 'store.unavailable')).toEqual([]);
    await new Promise((r) => setTimeout(r, 1_200));
    expect(await settingsRows(s, envOf(g))).toEqual([]);
    expect(await recordsFor(s, envOf(g), 'setTraceSettings')).toEqual([]);
  });

  it('the attribution record failing: 503, no row, no record (BR-TC-08)', async () => {
    const g = await withRule((st) => {
      if (recordInsert(st))
        throw new UnavailableError('the env store cannot be reached or refused the statement');
    });
    const h = await humanWith(g, ['trace:configure']);
    g.arm();
    const r = await setSettings(g, h.credential, { capture: 'drop_content' });
    expect(problem(r)).toEqual({ status: 503, code: 'unavailable', retryAfter: '5' });
    expect(await settingsRows(s, envOf(g))).toEqual([]);
    expect(await recordsFor(s, envOf(g), 'setTraceSettings')).toEqual([]);
  });
});

describe('src/deadline.ts: E’s write lock held by another write (T-TC-04)', () => {
  const env = { organization: 'o1', project: 'p1', environment: 'dl-lock' };
  const human = {
    principal: 'h@example.com',
    credential: { kind: 'environmentCredential' as const, id: 'ec-h' },
  };

  it('a write waiting on the lock past its deadline is refused, rolls back whole, and the lock is free after the holder ends', async () => {
    let release!: () => void;
    const holding = new Promise<void>((r) => (release = r));
    let locked!: () => void;
    const hasLock = new Promise<void>((r) => (locked = r));
    const holder = withTransaction(s.db.store, async (tx) => {
      const v = await setTrace({ clock: clockAt('2026-12-27T10:00:00.000Z') }, tx, env, human, {
        capture: 'drop_content',
      });
      locked();
      await holding;
      return v;
    });
    await hasLock;
    let expired = 0;
    const started = Date.now();
    await expect(
      withinDeadline(
        s.db.store,
        300,
        () => (expired += 1),
        (tx) =>
          setTrace({ clock: clockAt('2026-12-27T10:00:05.000Z') }, tx, env, human, {
            sampling: { threshold: '8' },
          }),
      ),
    ).rejects.toBeInstanceOf(DeadlineExpiredError);
    expect(Date.now() - started).toBeLessThan(1_000);
    expect(expired).toBe(1);
    release();
    await holder;
    await new Promise((r) => setTimeout(r, 200));
    const rows = await settingsRows(s, env);
    expect(rows.map((r) => r.changed)).toEqual([['capture']]);
    // The refused write's transaction rolled back, so the lock is free: a later write proceeds at once.
    const quick = Date.now();
    await withinDeadline(
      s.db.store,
      2_000,
      () => (expired += 1),
      (tx) =>
        setTrace({ clock: clockAt('2026-12-27T10:00:09.000Z') }, tx, env, human, {
          capture: 'keep_content',
        }),
    );
    expect(Date.now() - quick).toBeLessThan(1_000);
    expect(expired).toBe(1);
    expect(await settingsRows(s, env)).toHaveLength(2);
  });

  it('within the deadline, the work’s answer; once committing, the deadline stays silent', async () => {
    let expired = 0;
    const answer = await withinDeadline(
      s.db.store,
      1_000,
      () => (expired += 1),
      () => Promise.resolve('done'),
    );
    expect(answer).toBe('done');
    await new Promise((r) => setTimeout(r, 1_100));
    expect(expired).toBe(0);
  });
});
