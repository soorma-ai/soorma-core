// SPDX-License-Identifier: FSL-1.1-ALv2
//
// G3.3: pin, release and isKept (BR-TC-18 to 23; NFR-TC-12), run as the store's owner (no role holds
// the pin table at U5, BR-TC-24): TC-TC-005, 012, 023 to 026; a 1-span and a 64-span pin issue the
// same statement count; two pins over overlapping spans in opposite orders complete without a
// deadlock; an empty span list is RangeError with no statement (CG-TC-D6 A); the pin's and the
// release's times are the transaction's (CG-TC-D7 A).
import { withTransaction } from '@soorma/env-store';
import type { Queryable, Store } from '@soorma/service-kit';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { isKept, pin, release, type CitingRecord, type SpanRef } from '../src/pins.ts';
import { ownerStore, seedItem, watched, type Env } from './control-support.ts';
import { E, E2, openTraceStore, type TraceStore } from './store.ts';

let s: TraceStore;
let owner: Store;
beforeAll(async () => {
  s = await openTraceStore();
  owner = ownerStore(s);
});
afterAll(async () => {
  await owner?.close();
  await s?.close();
});

let traces = 0;
const freshTrace = (): string => (++traces).toString(16).padStart(32, 'd');
const sid = (i: number): string => (0x100 + i).toString(16).padStart(16, '0');
const tx = <T>(work: (q: Queryable) => Promise<T>) => withTransaction(owner, work);
const X: CitingRecord = { plane: 'memory', id: 'x-1' };
const Y: CitingRecord = { plane: 'eval', id: 'y-1' };
const ref = (traceId: string, spanId: string): SpanRef => ({ traceId, spanId });

interface PinRow {
  trace_id: string;
  span_id: string;
  citing_plane: string;
  citing_id: string;
  pinned_at: Date;
  released_at: Date | null;
}
const pinsOf = async (env: Env, traceId: string): Promise<PinRow[]> =>
  (
    await s.owner.query<PinRow>(
      `SELECT trace_id, span_id, citing_plane, citing_id, pinned_at, released_at FROM trace_pins
        WHERE organization = $1 AND project = $2 AND environment = $3 AND trace_id = $4
        ORDER BY pinned_at, citing_plane, citing_id, span_id`,
      [env.organization, env.project, env.environment, traceId],
    )
  ).rows;
const records = async (): Promise<number> =>
  Number((await s.owner.query('SELECT count(*) AS n FROM attribution_records')).rows[0].n);
const kept = (traceId: string, spanId: string, env: Env = E) =>
  tx((q) => isKept(q, env, traceId, spanId));

/** root ← child ← leaf, and a sibling of the leaf. */
async function family(): Promise<{
  t: string;
  root: string;
  child: string;
  leaf: string;
  sib: string;
}> {
  const t = freshTrace();
  const [root, child, leaf, sib] = [sid(0), sid(1), sid(2), sid(3)];
  await seedItem(s, E, t, root);
  await seedItem(s, E, t, child, root);
  await seedItem(s, E, t, leaf, child);
  await seedItem(s, E, t, sib, child);
  return { t, root, child, leaf, sib };
}

describe('TC-TC-005: a pinned span and its ancestors are kept until released (BR-TC-19 to 21, 23)', () => {
  it('pinned; the leaf, child and root kept, a sibling not; after release, none; no record', async () => {
    const { t, root, child, leaf, sib } = await family();
    const before = await records();
    expect(await tx((q) => pin(q, E, [ref(t, leaf)], X))).toBe('pinned');
    const rows = await pinsOf(E, t);
    expect(rows.map((r) => [r.span_id, r.citing_plane, r.citing_id, r.released_at])).toEqual([
      [leaf, 'memory', 'x-1', null],
    ]);
    for (const span of [leaf, child, root]) expect(await kept(t, span), span).toBe(true);
    expect(await kept(t, sib)).toBe(false);
    expect(await tx((q) => release(q, E, X))).toBe(1);
    for (const span of [leaf, child, root, sib]) expect(await kept(t, span), span).toBe(false);
    expect((await pinsOf(E, t))[0]!.released_at).not.toBeNull();
    expect(await records()).toBe(before);
  });
});

describe('TC-TC-023: a pin naming an unrecorded span creates nothing (BR-TC-19)', () => {
  it('three spans, one never recorded: absent, no row for any', async () => {
    const { t, root, child } = await family();
    expect(await tx((q) => pin(q, E, [ref(t, root), ref(t, child), ref(t, sid(9))], X))).toBe(
      'absent',
    );
    expect(await pinsOf(E, t)).toEqual([]);
  });
});

describe('TC-TC-024: a repeat is one pin; a release with none held succeeds; a new citation pins anew (BR-TC-19, 20)', () => {
  it('X twice, released twice, then Y: X released, Y held, the span kept', async () => {
    const { t, leaf } = await family();
    expect(await tx((q) => pin(q, E, [ref(t, leaf)], X))).toBe('pinned');
    expect(await tx((q) => pin(q, E, [ref(t, leaf)], X))).toBe('pinned');
    expect((await pinsOf(E, t)).filter((r) => r.released_at === null)).toHaveLength(1);
    expect(await tx((q) => release(q, E, X))).toBe(1);
    expect(await tx((q) => release(q, E, X))).toBe(0);
    expect(await tx((q) => pin(q, E, [ref(t, leaf)], Y))).toBe('pinned');
    const rows = await pinsOf(E, t);
    expect(rows.map((r) => [r.citing_plane, r.released_at === null])).toEqual([
      ['memory', false],
      ['eval', true],
    ]);
    expect(await kept(t, leaf)).toBe(true);
  });

  it('a pin and its release in one transaction share the transaction’s time (CG-TC-D7 A)', async () => {
    const { t, leaf } = await family();
    const Z: CitingRecord = { plane: 'memory', id: 'z-1' };
    await tx(async (q) => {
      await pin(q, E, [ref(t, leaf)], Z);
      await release(q, E, Z);
    });
    const [row] = await pinsOf(E, t);
    expect(row!.released_at).toEqual(row!.pinned_at);
  });
});

describe('TC-TC-025: an ancestor recorded after the pin is kept (BR-TC-21)', () => {
  it('the leaf pinned before its parent is recorded; once recorded, the parent is kept', async () => {
    const t = freshTrace();
    const [parent, leaf] = [sid(0), sid(1)];
    await seedItem(s, E, t, leaf, parent);
    expect(await tx((q) => pin(q, E, [ref(t, leaf)], X))).toBe('pinned');
    const pinned = await pinsOf(E, t);
    expect(await kept(t, parent)).toBe(false);
    await seedItem(s, E, t, parent);
    expect(await kept(t, parent)).toBe(true);
    expect(await pinsOf(E, t)).toEqual(pinned);
  });
});

describe('TC-TC-026: a cycle in parent links does not hang the kept rule (BR-TC-21)', () => {
  it('P and Q name each other as parent; P pinned: both kept, one query each', async () => {
    const t = freshTrace();
    const [p, q2] = [sid(0), sid(1)];
    await seedItem(s, E, t, p, q2);
    await seedItem(s, E, t, q2, p);
    expect(await tx((q) => pin(q, E, [ref(t, p)], X))).toBe('pinned');
    for (const span of [p, q2]) {
      const w = await tx(async (q) => {
        const counted = watched(q);
        const answer = await isKept(counted, E, t, span);
        return { answer, statements: counted.statements.length };
      });
      expect(w, span).toEqual({ answer: true, statements: 1 });
    }
  });
});

describe('TC-TC-012: a pin in another environment is refused (BR-TC-22; I1)', () => {
  it('E2’s span pinned in E: absent; nothing in E or E2; E’s release and isKept never reach E2', async () => {
    const t = freshTrace();
    await seedItem(s, E2, t, sid(0));
    expect(await tx((q) => pin(q, E, [ref(t, sid(0))], X))).toBe('absent');
    expect(await pinsOf(E, t)).toEqual([]);
    expect(await pinsOf(E2, t)).toEqual([]);
    expect(await tx((q) => pin(q, E2, [ref(t, sid(0))], X))).toBe('pinned');
    expect(await kept(t, sid(0), E)).toBe(false);
    await tx((q) => release(q, E, X));
    expect((await pinsOf(E2, t))[0]!.released_at).toBeNull();
    expect(await kept(t, sid(0), E2)).toBe(true);
  });
});

describe('NFR-TC-12: the pin path’s cost', () => {
  it('a 1-span and a 64-span pin each issue two statements; release one; isKept one', async () => {
    const t = freshTrace();
    for (let i = 0; i < 64; i++) await seedItem(s, E, t, sid(i));
    const count = (work: (q: Queryable) => Promise<unknown>) =>
      tx(async (q) => {
        const counted = watched(q);
        await work(counted);
        return counted.statements.length;
      });
    const C: CitingRecord = { plane: 'eval', id: 'cost-1' };
    const D: CitingRecord = { plane: 'eval', id: 'cost-64' };
    expect(await count((q) => pin(q, E, [ref(t, sid(0))], C))).toBe(2);
    const all = Array.from({ length: 64 }, (_, i) => ref(t, sid(i)));
    expect(await count((q) => pin(q, E, all, D))).toBe(2);
    expect((await pinsOf(E, t)).filter((r) => r.citing_id === 'cost-64')).toHaveLength(64);
    expect(await count((q) => release(q, E, D))).toBe(1);
    expect(await count((q) => isKept(q, E, t, sid(5)))).toBe(1);
  });

  it('two pins of one citing record over overlapping spans, in opposite orders, both complete', async () => {
    const t = freshTrace();
    for (let i = 0; i < 16; i++) await seedItem(s, E, t, sid(i));
    const spans = Array.from({ length: 16 }, (_, i) => ref(t, sid(i)));
    const R: CitingRecord = { plane: 'memory', id: 'race-1' };
    const results = await Promise.all([
      tx((q) => pin(q, E, spans, R)),
      tx((q) => pin(q, E, [...spans].reverse(), R)),
    ]);
    expect(results).toEqual(['pinned', 'pinned']);
    expect((await pinsOf(E, t)).filter((r) => r.released_at === null)).toHaveLength(16);
  });
});

describe('a pin’s inputs (CG-TC-D6 A)', () => {
  it('an empty span list: RangeError, no statement issued', async () => {
    const statements = await tx(async (q) => {
      const counted = watched(q);
      await expect(pin(counted, E, [], X)).rejects.toBeInstanceOf(RangeError);
      return counted.statements.length;
    });
    expect(statements).toBe(0);
  });

  it('a citing identifier outside 1 to 128 characters: RangeError, no statement issued', async () => {
    const t = freshTrace();
    await seedItem(s, E, t, sid(0));
    for (const id of ['', 'x'.repeat(129)]) {
      const statements = await tx(async (q) => {
        const counted = watched(q);
        await expect(
          pin(counted, E, [ref(t, sid(0))], { plane: 'memory', id }),
        ).rejects.toBeInstanceOf(RangeError);
        return counted.statements.length;
      });
      expect(statements, `length ${id.length}`).toBe(0);
    }
  });
});
