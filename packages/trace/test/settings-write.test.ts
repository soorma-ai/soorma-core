// SPDX-License-Identifier: FSL-1.1-ALv2
//
// G3.1: setSettings and settingsView (BR-TC-01, 03, 07 to 09, 11; NFR-TC-01; TC-NFR-B2), against E's
// store as S2's role, soorma_env_app, in the caller's transaction: TC-TC-001, 003, 014 (the
// defaults with nulls), 016, 017, 019 (an injected clock at and before the latest row), 029; the
// attribution insert failing (nothing written); two concurrent writes, one per setting (both rows,
// the later carrying the earlier's value; BR-TC-07); no request time read (no parameter exists);
// a row whose record names no human (UnavailableError, CG-TC-D3 A); I1. Each test writes in its
// own environment, so their histories never meet.
import { withTransaction } from '@soorma/env-store';
import type { Queryable } from '@soorma/service-kit';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  settingsInEffect,
  setSettings,
  SettingsNotLaterError,
  settingsView,
  type SettingsChange,
} from '../src/settings.ts';
import {
  H,
  humanRecord,
  recordsFor,
  S,
  seedSettingsRow,
  settingsRows,
  watched,
  type Env,
} from './control-support.ts';
import { clockAt, E, openTraceStore, seedSettings, type TraceStore } from './store.ts';

let s: TraceStore;
beforeAll(async () => {
  s = await openTraceStore();
});
afterAll(async () => {
  await s?.close();
});

let envs = 0;
const freshEnv = (): Env => ({ ...E, environment: `w${++envs}` });
const T1 = '2026-12-27T10:00:00.000Z';
const T2 = '2026-12-27T10:00:05.000Z';
const T0 = '2026-12-27T09:59:59.000Z';

const write = (
  env: Env,
  at: string,
  change: SettingsChange,
  human = H,
  tx?: (inner: Queryable) => Queryable,
) =>
  withTransaction(s.db.store, (inner) =>
    setSettings({ clock: clockAt(at) }, tx ? tx(inner) : inner, env, human, change),
  );
const view = (env: Env, at: string) =>
  withTransaction(s.db.store, (tx) => settingsView(tx, env, new Date(at)));
const setBy = (record: unknown, principal: string) => ({
  record,
  principal: { organization: E.organization, principal },
});

describe('TC-TC-014: an empty history reads both defaults, with no author (BR-TC-11)', () => {
  it('threshold "0" and keep_content, effectiveFrom and setBy null', async () => {
    expect(await view(freshEnv(), T1)).toEqual({
      current: {
        sampling: { threshold: '0', effectiveFrom: null, setBy: null },
        capture: { value: 'keep_content', effectiveFrom: null, setBy: null },
      },
    });
  });
});

describe('TC-TC-001: a change of both settings (BR-TC-03, 08, 09)', () => {
  it('one row (both values, changed both, set_by the record), one setTraceSettings record naming the human; the view as written', async () => {
    const env = freshEnv();
    const result = await write(env, T1, { sampling: { threshold: '8' }, capture: 'drop_content' });
    const rows = await settingsRows(s, env);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      sampling_threshold: '8',
      capture_value: 'drop_content',
      changed: ['sampling', 'capture'],
    });
    expect(rows[0]!.effective_from.toISOString()).toBe(T1);
    const records = await recordsFor(s, env, 'setTraceSettings');
    expect(records).toHaveLength(1);
    expect(records[0]).toMatchObject({
      id: rows[0]!.set_by,
      actor_kind: 'human',
      principal: H.principal,
      credential_kind: 'environmentCredential',
      credential_id: H.credential.id,
      target_kind: null,
      target_id: null,
      chain: null,
      origin: null,
    });
    const expected = {
      current: {
        sampling: { threshold: '8', effectiveFrom: T1, setBy: setBy(rows[0]!.set_by, H.principal) },
        capture: {
          value: 'drop_content',
          effectiveFrom: T1,
          setBy: setBy(rows[0]!.set_by, H.principal),
        },
      },
    };
    expect(result).toEqual(expected);
    expect(await view(env, T2)).toEqual(expected);
  });
});

describe('TC-TC-016: a change of one setting carries the other; each names its own change (BR-TC-01, 11)', () => {
  it('H sets both, then S capture only: sampling from H’s row, capture from S’s', async () => {
    const env = freshEnv();
    await write(env, T1, { sampling: { threshold: '8' }, capture: 'drop_content' });
    await write(env, T2, { capture: 'keep_content' }, S);
    const rows = await settingsRows(s, env);
    expect(rows.map((r) => [r.sampling_threshold, r.capture_value, r.changed])).toEqual([
      ['8', 'drop_content', ['sampling', 'capture']],
      ['8', 'keep_content', ['capture']],
    ]);
    expect(await view(env, '2026-12-27T11:00:00.000Z')).toEqual({
      current: {
        sampling: { threshold: '8', effectiveFrom: T1, setBy: setBy(rows[0]!.set_by, H.principal) },
        capture: {
          value: 'keep_content',
          effectiveFrom: T2,
          setBy: setBy(rows[1]!.set_by, S.principal),
        },
      },
    });
  });

  it('a sampling-only change with no row before carries the built-in capture default', async () => {
    const env = freshEnv();
    await write(env, T1, { sampling: { threshold: 'ff' } });
    const rows = await settingsRows(s, env);
    expect(rows.map((r) => [r.sampling_threshold, r.capture_value, r.changed])).toEqual([
      ['ff', 'keep_content', ['sampling']],
    ]);
    const v = await view(env, T2);
    expect(v.current.capture).toEqual({ value: 'keep_content', effectiveFrom: null, setBy: null });
  });
});

describe('TC-TC-017: setting the value already in effect is recorded as a change (BR-TC-08)', () => {
  it('the defaults set explicitly: one row and one record; the same values, now with an author', async () => {
    const env = freshEnv();
    await write(env, T1, { sampling: { threshold: '0' }, capture: 'keep_content' });
    expect(await settingsRows(s, env)).toHaveLength(1);
    expect(await recordsFor(s, env, 'setTraceSettings')).toHaveLength(1);
    const v = await view(env, T2);
    expect(v.current.sampling).toMatchObject({ threshold: '0', effectiveFrom: T1 });
    expect(v.current.capture).toMatchObject({ value: 'keep_content', effectiveFrom: T1 });
    expect(v.current.sampling.setBy).not.toBeNull();
  });
});

describe('TC-TC-019: a time not later than the latest change is refused (BR-TC-07)', () => {
  it('the clock at, then before, the latest row: SettingsNotLaterError, nothing written, the lock released', async () => {
    const env = freshEnv();
    await write(env, T1, { capture: 'drop_content' });
    for (const at of [T1, T0]) {
      await expect(write(env, at, { capture: 'keep_content' }), at).rejects.toBeInstanceOf(
        SettingsNotLaterError,
      );
      await expect(write(env, at, { capture: 'keep_content' }), at).rejects.toMatchObject({
        name: 'SettingsNotLaterError',
      });
    }
    expect(await settingsRows(s, env)).toHaveLength(1);
    expect(await recordsFor(s, env, 'setTraceSettings')).toHaveLength(1);
    // The rollback released E's lock: a later write proceeds at once.
    const started = Date.now();
    await write(env, T2, { capture: 'keep_content' });
    expect(Date.now() - started).toBeLessThan(2000);
    expect(await settingsRows(s, env)).toHaveLength(2);
  });
});

describe('TC-TC-029: a row written before U5 reads as a change of both (BR-TC-01)', () => {
  it('a row inserted without changed: changed {sampling, capture}; the view names it for both', async () => {
    const env = freshEnv();
    const record = await humanRecord(s, env);
    await seedSettingsRow(s, env, T1, '8', 'drop_content', record);
    const rows = await settingsRows(s, env);
    expect(rows[0]!.changed).toEqual(['sampling', 'capture']);
    expect(await view(env, T2)).toEqual({
      current: {
        sampling: { threshold: '8', effectiveFrom: T1, setBy: setBy(record, H.principal) },
        capture: { value: 'drop_content', effectiveFrom: T1, setBy: setBy(record, H.principal) },
      },
    });
  });
});

describe('TC-TC-003: a change is never retroactive (BR-TC-04)', () => {
  it('the earlier row is unchanged, and ingest’s read before the change still applies it', async () => {
    const env = freshEnv();
    await write(env, T1, { sampling: { threshold: '8' }, capture: 'keep_content' });
    const before = await settingsRows(s, env);
    await write(env, T2, { capture: 'drop_content' });
    const after = await settingsRows(s, env);
    expect(after[0]).toEqual(before[0]);
    const at = (iso: string) =>
      withTransaction(s.plane, (tx) => settingsInEffect(tx, env, new Date(iso)));
    expect(await at('2026-12-27T10:00:04.999Z')).toEqual({
      sampling: { threshold: '8' },
      capture: 'keep_content',
    });
    expect(await at(T2)).toEqual({ sampling: { threshold: '8' }, capture: 'drop_content' });
  });
});

describe('the attribution insert failing: nothing written (BR-TC-08; C-1)', () => {
  it('the write rejects; no row and no record', async () => {
    const env = freshEnv();
    await expect(
      write(env, T1, { capture: 'drop_content' }, H, (inner) =>
        watched(inner, (st) => String(st).includes('INSERT INTO attribution_records')),
      ),
    ).rejects.toThrow('injected failure');
    expect(await settingsRows(s, env)).toEqual([]);
    expect(await recordsFor(s, env, 'setTraceSettings')).toEqual([]);
  });
});

describe('two concurrent writes, one per setting (BR-TC-07)', () => {
  it('the second waits for the first’s lock, then carries its value: both rows', async () => {
    const env = freshEnv();
    let release!: () => void;
    const gate = new Promise<void>((r) => (release = r));
    let entered!: () => void;
    const firstIn = new Promise<void>((r) => (entered = r));
    const first = withTransaction(s.db.store, async (tx) => {
      const v = await setSettings({ clock: clockAt(T1) }, tx, env, H, { capture: 'drop_content' });
      entered();
      await gate;
      return v;
    });
    await firstIn;
    let secondDone = false;
    const second = write(env, T2, { sampling: { threshold: '8' } }, S).then((v) => {
      secondDone = true;
      return v;
    });
    await new Promise((r) => setTimeout(r, 300));
    expect(secondDone).toBe(false);
    release();
    await Promise.all([first, second]);
    const rows = await settingsRows(s, env);
    expect(rows.map((r) => [r.sampling_threshold, r.capture_value, r.changed])).toEqual([
      ['0', 'drop_content', ['capture']],
      ['8', 'drop_content', ['sampling']],
    ]);
  });
});

describe('the platform sets the time (BR-TC-03)', () => {
  it('setSettings takes no time: five parameters, and a stray effectiveFrom in the change is not read', async () => {
    expect(setSettings.length).toBe(5);
    const env = freshEnv();
    await write(env, T1, {
      capture: 'drop_content',
      effectiveFrom: '2020-01-01T00:00:00Z',
    } as SettingsChange);
    const rows = await settingsRows(s, env);
    expect(rows[0]!.effective_from.toISOString()).toBe(T1);
  });

  it('a change naming neither setting is refused before any write (RangeError)', async () => {
    const env = freshEnv();
    await expect(write(env, T1, {})).rejects.toBeInstanceOf(RangeError);
    expect(await settingsRows(s, env)).toEqual([]);
  });
});

describe('a row whose record names no human cannot be attributed (CG-TC-D3 A)', () => {
  it('U4’s configuration-record row: the view is UnavailableError, never a false author', async () => {
    const env = freshEnv();
    await seedSettings(s, env, new Date(T1), '8', 'drop_content');
    await expect(view(env, T2)).rejects.toMatchObject({ name: 'UnavailableError' });
  });
});

describe('I1: E’s history is E’s', () => {
  it('a write in one environment changes nothing in another', async () => {
    const env = freshEnv();
    const other = freshEnv();
    await write(env, T1, { capture: 'drop_content' });
    expect((await view(other, T2)).current.capture.setBy).toBeNull();
    expect(await settingsRows(s, other)).toEqual([]);
  });
});
