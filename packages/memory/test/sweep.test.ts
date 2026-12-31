// SPDX-License-Identifier: FSL-1.1-ALv2
//
// G4.6 (M2 U6 memory-control): the release-pending sweep's pass (BR-MC-28, 29; NFR-MC-15), driven
// directly, against E's store as S2's role. A pass selects at most 64 rejected candidacies with
// release_pending (FOR UPDATE SKIP LOCKED), releasing each in its own transaction through U5's
// release, then clearing release_pending; a failure leaves it pending for the next pass. 65
// pending take two passes; two passes at once never release one twice. No attribution record
// (internal, no principal). S2's timer that drives the passes is G5's.
import type { Queryable, Statement, Store } from '@soorma/service-kit';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { CONTROL_SQL } from '../../trace/src/sql.ts';
import { reject } from '../src/acts.ts';
import { registerDomain } from '../src/domains.ts';
import { SINGLE_ACTOR_PROMOTION } from '../src/single-actor.ts';
import { releasePending, SWEEP_BATCH } from '../src/sweep.ts';
import {
  attributionCount,
  clockAt,
  E,
  E2,
  episodic,
  freshTrace,
  grant,
  H,
  openMemoryStore,
  propose,
  S,
  submitSpans,
  type Env,
  type MemoryStore,
} from './support.ts';

let m: MemoryStore;
beforeAll(async () => {
  m = await openMemoryStore();
  for (const env of [E, E2]) {
    await registerDomain(m.deps(), { environment: env, human: H, name: 'tax' });
    await grant(m, env, S.principal, ['memory:approve:tax']);
  }
});
afterAll(async () => {
  await m?.close();
});

/** E's store as S2's role, with U5's release statement failing inside each transaction. */
function failingRelease(): Store {
  return {
    query: (statement: Statement, params?: unknown[]) => m.app.query(statement, params),
    transaction: <T>(work: (tx: Queryable) => Promise<T>) =>
      m.app.transaction((tx) =>
        work({
          query: (statement, params) =>
            statement === CONTROL_SQL.releasePins
              ? tx.query('SELECT 1 / 0' as Statement, [])
              : tx.query(statement, params),
        }),
      ),
    close: () => Promise.resolve(),
  } as unknown as Store;
}

/** A rejected candidacy whose release failed, so it is pending (BR-MC-27). */
async function pendingRejection(env: Env = E): Promise<string> {
  const spans = await submitSpans(m, env, freshTrace(), 1);
  const { candidacy } = await propose(m, env, await episodic(m, env, spans), 'tax');
  const outcome = await reject(
    {
      store: failingRelease(),
      clock: clockAt('2026-12-31T11:00:00Z'),
      promotion: SINGLE_ACTOR_PROMOTION,
    },
    { environment: env, human: S, candidacy },
  );
  if (outcome.kind !== 'settled') throw new Error('fixture rejection not settled');
  return candidacy;
}
const pendingIn = async (env: Env) =>
  (
    await m.t.owner.query(
      `SELECT id FROM memory_candidacies WHERE organization = $1 AND project = $2
          AND environment = $3 AND release_pending`,
      [env.organization, env.project, env.environment],
    )
  ).rows.map((r) => (r as { id: string }).id);
const heldPins = async (candidacy: string) =>
  Number(
    (
      await m.t.owner.query(
        'SELECT count(*)::int AS n FROM trace_pins WHERE citing_id = $1 AND released_at IS NULL',
        [candidacy],
      )
    ).rows[0].n,
  );

describe('releasePending: one pass (BR-MC-28, 29; NFR-MC-15)', () => {
  it('releases a pending rejection’s pins and clears release_pending; E2’s is left alone; no record', async () => {
    const pending = await pendingRejection();
    const other = await pendingRejection(E2);
    expect(await heldPins(pending)).toBe(1);
    const records = await attributionCount(m);
    expect(await releasePending({ store: m.app }, E)).toEqual({ released: 1, failed: 0 });
    expect(await pendingIn(E)).toEqual([]);
    expect(await heldPins(pending)).toBe(0);
    expect(await pendingIn(E2)).toEqual([other]);
    expect(await heldPins(other)).toBe(1);
    expect(await attributionCount(m)).toBe(records);
    expect(await releasePending({ store: m.app }, E2)).toEqual({ released: 1, failed: 0 });
  });

  it('a failed release is left pending for the next pass', async () => {
    const pending = await pendingRejection();
    expect(await releasePending({ store: failingRelease() }, E)).toEqual({
      released: 0,
      failed: 1,
    });
    expect(await pendingIn(E)).toEqual([pending]);
    expect(await heldPins(pending)).toBe(1);
    expect(await releasePending({ store: m.app }, E)).toEqual({ released: 1, failed: 0 });
    expect(await pendingIn(E)).toEqual([]);
  });

  it('65 pending take two passes of at most 64; a third finds none', async () => {
    expect(SWEEP_BATCH).toBe(64);
    for (let i = 0; i < 65; i++) await pendingRejection();
    expect(await releasePending({ store: m.app }, E)).toEqual({ released: 64, failed: 0 });
    expect(await pendingIn(E)).toHaveLength(1);
    expect(await releasePending({ store: m.app }, E)).toEqual({ released: 1, failed: 0 });
    expect(await releasePending({ store: m.app }, E)).toEqual({ released: 0, failed: 0 });
  }, 120_000);

  it('two passes at once skip each other’s locks: each pending released once', async () => {
    for (let i = 0; i < 6; i++) await pendingRejection();
    const [a, b] = await Promise.all([
      releasePending({ store: m.app }, E),
      releasePending({ store: m.app }, E),
    ]);
    expect(a.released + b.released).toBe(6);
    expect(a.failed + b.failed).toBe(0);
    expect(await pendingIn(E)).toEqual([]);
  });
});
