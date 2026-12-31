// SPDX-License-Identifier: FSL-1.1-ALv2
//
// G3.5 (CG-TC-D4 A; U4's CG-TD-B4 rule for U5): every statement of src/sql.ts's CONTROL_SQL, run
// through packages/trace's own functions, succeeds under the role it will run under: the settings
// write and read, the human's read and spanExists as S2's role soorma_env_app (0009's grants); the
// release as soorma_env_app too, under 0010's grant (M2 U6, T-8; BR-MC-50 as amended); and the pin,
// its existence check and isKept as the store's owner (no role holds INSERT on the pin table until
// U7). So a statement no grant fits fails here, as G2's privilege tests catch a grant no statement
// needs. The control: the same calls as a role holding nothing on them fail (S4's role, for S2's
// paths and for the pins).
// U4's grants.test.ts runs U4's SQL as soorma_env_plane, unchanged beside this file.
import { connectEnvStore } from '@soorma/env-store';
import type { Statement, Store } from '@soorma/service-kit';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { ENV_INGEST } from '../../env-store/test/harness/roles.ts';
import { isKept, pin, release } from '../src/pins.ts';
import { spanExists } from '../src/reach.ts';
import { readItems } from '../src/read.ts';
import { setSettings, settingsView } from '../src/settings.ts';
import { CONTROL_SQL } from '../src/sql.ts';
import { H, ownerStore, recorded, seedItem } from './control-support.ts';
import { clockAt, E, openTraceStore, type TraceStore } from './store.ts';

let s: TraceStore;
let owner: Store;
let ingestRole: Store;
const T = '7e7e7e7e7e7e7e7e7e7e7e7e7e7e7eb1';
const [ROOT, LEAF] = ['00000000000000d1', '00000000000000d2'];
beforeAll(async () => {
  s = await openTraceStore();
  owner = ownerStore(s);
  ingestRole = connectEnvStore({
    ...s.db.settings,
    user: ENV_INGEST,
    password: s.db.info.ingestPassword,
  });
  await seedItem(s, E, T, ROOT);
  await seedItem(s, E, T, LEAF, ROOT);
});
afterAll(async () => {
  await ingestRole?.close();
  await owner?.close();
  await s?.close();
});

/** The pin statements run as the owner; every other CONTROL_SQL statement, releasePins included, is S2's. */
const PIN_STATEMENTS = new Set(['recordedSpans', 'insertPins', 'isKept']);

let writes = 0;
/** S2's paths: the settings write (lock, latest row, record, row, view), the view, the human read, spanExists. */
async function s2Paths(store: Store): Promise<void> {
  const at = `2026-12-27T12:00:0${writes++}.000Z`;
  await store.transaction((tx) =>
    setSettings({ clock: clockAt(at) }, tx, E, H, { capture: 'drop_content' }),
  );
  await store.transaction((tx) => settingsView(tx, E, new Date('2026-12-27T13:00:00Z')));
  await readItems(
    {
      store,
      clock: clockAt('2026-12-27T13:00:00Z'),
      sponsorOf: () => {
        throw new Error('sponsorOf called on the human path');
      },
    },
    { environment: E, human: H, selection: { traceId: T }, limit: 1 },
  );
  await store.transaction((tx) => spanExists(tx, E, { traceId: T, spanId: LEAF }));
}

/** The pins' paths: pin, isKept, release. */
async function pinPaths(store: Store): Promise<void> {
  const citing = { plane: 'memory' as const, id: `g-${writes++}` };
  await store.transaction((tx) => pin(tx, E, [{ traceId: T, spanId: LEAF }], citing));
  await store.transaction((tx) => isKept(tx, E, T, ROOT));
  await store.transaction((tx) => release(tx, E, citing));
}

describe('G3.5: CONTROL_SQL’s real statements under their roles (CG-TC-D4 A)', () => {
  it('as soorma_env_app, S2’s paths and the release; as the owner, the pin and isKept: every statement runs, and succeeds', async () => {
    const app = recorded(s.db.store);
    const own = recorded(owner);
    await s2Paths(app.store);
    await pinPaths(own.store);
    // M2 U6 (T-8; Infra §4; BR-MC-50 as amended): release runs as S2's role under 0010's grant,
    // on a pin the owner holds; pin stays the owner's until U7.
    const held = { plane: 'memory' as const, id: `g-${writes++}` };
    await own.store.transaction((tx) => pin(tx, E, [{ traceId: T, spanId: LEAF }], held));
    expect(await app.store.transaction((tx) => release(tx, E, held))).toBe(1);
    const ranAs = (statements: Statement[]) => new Set<string>(statements);
    const asApp = ranAs(app.statements);
    const asOwner = ranAs(own.statements);
    for (const [name, statement] of Object.entries(CONTROL_SQL))
      expect((PIN_STATEMENTS.has(name) ? asOwner : asApp).has(statement), name).toBe(true);
    expect(Object.keys(CONTROL_SQL).length).toBeGreaterThan(PIN_STATEMENTS.size);
  });

  it('the control: S2’s paths and the pins as S4’s role, which holds nothing on them, fail', async () => {
    await expect(s2Paths(ingestRole)).rejects.toMatchObject({ name: 'UnavailableError' });
    await expect(pinPaths(ingestRole)).rejects.toMatchObject({ name: 'UnavailableError' });
  });
});
