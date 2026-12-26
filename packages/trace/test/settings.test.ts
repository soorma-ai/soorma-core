// SPDX-License-Identifier: FSL-1.1-ALv2
//
// G3.3: the settings in effect (BR-TD-16; L1 row 7; TC-TD-022's store half), read as
// soorma_env_plane inside a transaction at the transaction's time: the built-in defaults when
// no row applies, never a row from the future, and the latest row at or before the time.
import { withTransaction } from '@soorma/env-store';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, settingsInEffect } from '../src/settings.ts';
import { E, E2, openTraceStore, seedSettings, type TraceStore } from './store.ts';

let s: TraceStore;
beforeAll(async () => {
  s = await openTraceStore();
});
afterAll(async () => {
  await s?.close();
});

const at = (iso: string) => new Date(iso);
const read = (env: typeof E, when: string) =>
  withTransaction(s.plane, (tx) => settingsInEffect(tx, env, at(when)));

describe('the settings in effect (BR-TD-16)', () => {
  it('the built-in defaults are th = 0 and keep_content (TC-TD-002)', () => {
    expect(DEFAULT_SETTINGS).toEqual({ sampling: { threshold: '0' }, capture: 'keep_content' });
  });

  it('an empty table: the built-in defaults', async () => {
    expect(await read(E, '2026-12-25T10:00:00Z')).toEqual(DEFAULT_SETTINGS);
  });

  it('a row from the future does not apply yet; then it does, from its own effective from', async () => {
    await seedSettings(s, E, at('2026-12-25T12:00:00Z'), 'ffffffffffffff', 'drop_content');
    expect(await read(E, '2026-12-25T11:59:59.999Z')).toEqual(DEFAULT_SETTINGS);
    expect(await read(E, '2026-12-25T12:00:00Z')).toEqual({
      sampling: { threshold: 'ffffffffffffff' },
      capture: 'drop_content',
    });
  });

  it('the latest row at or before the time applies; an earlier row is superseded', async () => {
    await seedSettings(s, E, at('2026-12-25T13:00:00Z'), '8', 'keep_content');
    expect(await read(E, '2026-12-25T12:30:00Z')).toEqual({
      sampling: { threshold: 'ffffffffffffff' },
      capture: 'drop_content',
    });
    expect(await read(E, '2026-12-25T14:00:00Z')).toEqual({
      sampling: { threshold: '8' },
      capture: 'keep_content',
    });
  });

  it('a stored threshold that is not a SamplingThreshold cannot be read: unavailable (BR-TD-19)', async () => {
    const E3 = { ...E, environment: 'e3' };
    await seedSettings(s, E3, at('2026-12-25T15:00:00Z'), 'FF', 'keep_content');
    await expect(read(E3, '2026-12-25T16:00:00Z')).rejects.toMatchObject({
      name: 'UnavailableError',
    });
  });

  it('another environment’s rows never apply in E2 (I1)', async () => {
    expect(await read(E2, '2026-12-25T14:00:00Z')).toEqual(DEFAULT_SETTINGS);
  });
});
