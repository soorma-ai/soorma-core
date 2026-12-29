// SPDX-License-Identifier: FSL-1.1-ALv2
//
// G4.5: isolation per access path at S2 (I1; BR-TC-27; TC-TC-013): each S2
// serves one environment. E2's environment credential is refused at E's S2 on
// all three operations; a supplied scope is unknown_field; a human of E2,
// reading E's trace identifier at E2's S2, receives nothing of E's; a change in
// one environment changes nothing in the other.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  recordsFor,
  seedItem,
  settingsRows,
} from '../../../packages/trace/test/control-support.ts';
import { problem, type Gateway } from './support.ts';
import {
  envOf,
  humanWith,
  openTraceStore,
  readSettings,
  readTraces,
  setSettings,
  traceGateway,
  type TraceStore,
} from './trace-support.ts';

let s: TraceStore;
let e: Gateway;
let e2: Gateway;
const TRACE = '7e7e7e7e7e7e7e7e7e7e7e7e7e7e7ee1';
beforeAll(async () => {
  s = await openTraceStore();
  e = await traceGateway(s);
  e2 = await traceGateway(s);
  await seedItem(s, envOf(e), TRACE, '00000000000000e1');
});
afterAll(async () => {
  await e?.close();
  await e2?.close();
  await s?.close();
});

describe('I1: E2’s credential at E’s S2, on each of the three operations', () => {
  it('401 credential_refused for the change, the settings read and the human read; nothing written or recorded in E', async () => {
    const other = await humanWith(e2, ['trace:configure', 'trace:read']);
    expect(problem(await setSettings(e, other.credential, { capture: 'drop_content' }))).toEqual({
      status: 401,
      code: 'credential_refused',
    });
    expect(problem(await readSettings(e, other.credential))).toEqual({
      status: 401,
      code: 'credential_refused',
    });
    expect(problem(await readTraces(e, other.credential, { traceId: TRACE }))).toEqual({
      status: 401,
      code: 'credential_refused',
    });
    expect(await settingsRows(s, envOf(e))).toEqual([]);
    for (const op of ['setTraceSettings', 'readTraceSettings', 'readTraces'])
      expect(await recordsFor(s, envOf(e), op), op).toEqual([]);
  });
});

describe('I1: a supplied scope beside the credential is refused (BR-TC-27)', () => {
  it('naming E2 in the change or the read: 400 unknown_field at /scope', async () => {
    const h = await humanWith(e, ['trace:configure', 'trace:read']);
    const scope = { organization: 'o1', project: 'p1', environment: envOf(e2).environment };
    for (const r of [
      await setSettings(e, h.credential, { capture: 'drop_content', scope }),
      await readTraces(e, h.credential, { traceId: TRACE, scope }),
    ])
      expect(problem(r)).toEqual({ status: 400, code: 'unknown_field' });
    expect(await settingsRows(s, envOf(e))).toEqual([]);
  });
});

describe('TC-TC-013 (step 1): a human of E2 reads E’s trace identifier at E2’s S2', () => {
  it('200 with no item: E2’s store holds nothing of E’s; the record is E2’s', async () => {
    const other = await humanWith(e2, ['trace:read']);
    const r = await readTraces(e2, other.credential, { traceId: TRACE });
    expect(r.status).toBe(200);
    expect(r.body.items).toEqual([]);
    expect(await recordsFor(s, envOf(e2), 'readTraces')).toHaveLength(1);
    expect(await recordsFor(s, envOf(e), 'readTraces')).toEqual([]);
  });
});

describe('I1: a change in E2 changes nothing in E', () => {
  it('E2’s change is E2’s row; E’s view keeps its defaults', async () => {
    const other = await humanWith(e2, ['trace:configure']);
    expect((await setSettings(e2, other.credential, { capture: 'drop_content' })).status).toBe(200);
    expect(await settingsRows(s, envOf(e2))).toHaveLength(1);
    const h = await humanWith(e, ['trace:read']);
    const view = await readSettings(e, h.credential);
    expect(view.body.current.capture).toEqual({
      value: 'keep_content',
      effectiveFrom: null,
      setBy: null,
    });
    expect(await settingsRows(s, envOf(e))).toEqual([]);
  });
});
