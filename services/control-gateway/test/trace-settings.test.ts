// SPDX-License-Identifier: FSL-1.1-ALv2
//
// G4.1: setTraceSettings and readTraceSettings at S2's wire (BR-TC-03, 05 to 12,
// 28; NFR-TC-03, 10), raw HTTP through S2's own edge with no SDK (I2), each in an
// environment of its own: TC-TC-001, 007, 008, 009, 014 to 019, 030 (413). Every
// refusal writes no row and no record; from step 9 on it logs the operation's
// event with the Problem code and the pseudonym, before step 9 none (CG-TC-E4 A).
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { recordsFor, settingsRows } from '../../../packages/trace/test/control-support.ts';
import { register } from './registration-support.ts';
import { problem, unique, type Gateway } from './support.ts';
import {
  call,
  envOf,
  eventsNamed,
  humanWith,
  openTraceStore,
  readSettings,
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
async function fresh(): Promise<Gateway> {
  const g = await traceGateway(s);
  gateways.push(g);
  return g;
}

const DEFAULTS = {
  current: {
    sampling: { threshold: '0', effectiveFrom: null, setBy: null },
    capture: { value: 'keep_content', effectiveFrom: null, setBy: null },
  },
};
const pointers = (r: { body: any }): unknown[] =>
  ((r.body?.errors ?? []) as { pointer?: unknown }[]).map((e) => e.pointer);
const setBy = (record: string, principal: string) => ({
  record,
  principal: { organization: 'o1', principal },
});
/** Nothing of a refused change: no row and no setTraceSettings record. */
async function nothingWritten(g: Gateway): Promise<void> {
  expect(await settingsRows(s, envOf(g))).toEqual([]);
  expect(await recordsFor(s, envOf(g), 'setTraceSettings')).toEqual([]);
}

describe('TC-TC-001: a human sets both settings; the platform’s time; read back (BR-TC-03, 08, 09, 11, 12)', () => {
  it('200 with the view; one row and one record; the GET shows the same and is recorded; trace_settings.set by pseudonym', async () => {
    const g = await fresh();
    const h = await humanWith(g, ['trace:configure']);
    const r = await setSettings(g, h.credential, {
      sampling: { threshold: '8' },
      capture: 'drop_content',
    });
    expect(r.status).toBe(200);
    expect(r.headers['content-type']).toMatch(/^application\/json/);
    const at = g.clock.now().toISOString();
    const rows = await settingsRows(s, envOf(g));
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      sampling_threshold: '8',
      capture_value: 'drop_content',
      changed: ['sampling', 'capture'],
    });
    expect(rows[0]!.effective_from.toISOString()).toBe(at);
    const records = await recordsFor(s, envOf(g), 'setTraceSettings');
    expect(records).toHaveLength(1);
    expect(records[0]).toMatchObject({
      id: rows[0]!.set_by,
      actor_kind: 'human',
      principal: h.principal,
      credential_kind: 'environmentCredential',
      target_kind: null,
      chain: null,
      origin: null,
    });
    const view = {
      current: {
        sampling: { threshold: '8', effectiveFrom: at, setBy: setBy(rows[0]!.set_by, h.principal) },
        capture: {
          value: 'drop_content',
          effectiveFrom: at,
          setBy: setBy(rows[0]!.set_by, h.principal),
        },
      },
    };
    expect(r.body).toEqual(view);
    const read = await readSettings(g, h.credential);
    expect(read.status).toBe(200);
    expect(read.body).toEqual(view);
    expect(await recordsFor(s, envOf(g), 'readTraceSettings')).toHaveLength(1);
    const set = eventsNamed(g, 'trace_settings.set');
    expect(set).toHaveLength(1);
    expect(Object.keys(set[0]!).sort()).toEqual(['event', 'pseudonym', 'requestId']);
  });
});

describe('TC-TC-007: without trace:configure, the change is denied (BR-TC-06)', () => {
  it('403 forbidden; nothing written; trace_settings.refused with code forbidden and the pseudonym only', async () => {
    const g = await fresh();
    const reader = await humanWith(g, ['trace:read']);
    const r = await setSettings(g, reader.credential, { capture: 'drop_content' });
    expect(problem(r)).toEqual({ status: 403, code: 'forbidden' });
    await nothingWritten(g);
    const refused = eventsNamed(g, 'trace_settings.refused');
    expect(refused).toHaveLength(1);
    expect(refused[0]).toMatchObject({ code: 'forbidden' });
    expect(Object.keys(refused[0]!).sort()).toEqual(['code', 'event', 'pseudonym', 'requestId']);
    expect(String(refused[0]!.pseudonym)).toMatch(/^hp_/);
    expect((await readSettings(g, reader.credential)).body).toEqual(DEFAULTS);
  });
});

describe('TC-TC-008: no agent configures trace settings', () => {
  it('a registration naming trace:configure is human_only_permission; an agent credential is 401 at step 2', async () => {
    const g = await fresh();
    const sponsor = await humanWith(g, ['agent:register']);
    const reg = await register(g, sponsor.credential, {
      agent: `a-${unique().slice(0, 8)}`,
      standingPermissions: ['trace:configure'],
    });
    expect(problem(reg)).toEqual({ status: 400, code: 'human_only_permission' });
    const agent = `soorma_ac_${'A'.repeat(40)}`;
    expect(problem(await setSettings(g, agent, { capture: 'drop_content' }))).toEqual({
      status: 401,
      code: 'credential_refused',
    });
    expect(problem(await readSettings(g, agent))).toEqual({
      status: 401,
      code: 'credential_refused',
    });
    await nothingWritten(g);
    expect(await recordsFor(s, envOf(g), 'readTraceSettings')).toEqual([]);
  });
});

describe('TC-TC-009: invalid settings are refused at step 6 (BR-TC-05)', () => {
  it('keep half at /capture, a malformed threshold at /sampling/threshold: 400 malformed_request, nothing written, no event', async () => {
    const g = await fresh();
    const h = await humanWith(g, ['trace:configure']);
    const half = await setSettings(g, h.credential, { capture: 'keep half' });
    expect(problem(half)).toEqual({ status: 400, code: 'malformed_request' });
    expect(pointers(half)).toEqual(['/capture']);
    for (const threshold of ['G', '1'.repeat(15), ''])
      expect(
        pointers(await setSettings(g, h.credential, { sampling: { threshold } })),
        threshold,
      ).toEqual(['/sampling/threshold']);
    await nothingWritten(g);
    expect(eventsNamed(g, 'trace_settings.refused')).toEqual([]);
  });
});

describe('TC-TC-014: either permission reads the settings; the defaults with no author (BR-TC-10 to 12)', () => {
  it('trace:read only and trace:configure only: 200 with the defaults; one readTraceSettings record each; no row', async () => {
    const g = await fresh();
    const reader = await humanWith(g, ['trace:read']);
    const configurer = await humanWith(g, ['trace:configure']);
    for (const h of [reader, configurer]) {
      const r = await readSettings(g, h.credential);
      expect(r.status, h.principal).toBe(200);
      expect(r.body).toEqual(DEFAULTS);
    }
    const records = await recordsFor(s, envOf(g), 'readTraceSettings');
    // Both at the test clock's one instant: compared as a set.
    expect(
      records.map((r) => [r['principal'], r['actor_kind'], r['credential_kind']]).sort(),
    ).toEqual(
      [
        [reader.principal, 'human', 'environmentCredential'],
        [configurer.principal, 'human', 'environmentCredential'],
      ].sort(),
    );
    expect(await settingsRows(s, envOf(g))).toEqual([]);
  });
});

describe('TC-TC-015: neither permission: the settings read is denied (BR-TC-10)', () => {
  it('403 forbidden; no view, no record; trace_settings.read_denied with code forbidden and the pseudonym', async () => {
    const g = await fresh();
    const l = await humanWith(g, ['agent:register']);
    const r = await readSettings(g, l.credential);
    expect(problem(r)).toEqual({ status: 403, code: 'forbidden' });
    expect(r.body.current).toBeUndefined();
    expect(await recordsFor(s, envOf(g), 'readTraceSettings')).toEqual([]);
    const denied = eventsNamed(g, 'trace_settings.read_denied');
    expect(denied).toHaveLength(1);
    expect(Object.keys(denied[0]!).sort()).toEqual(['code', 'event', 'pseudonym', 'requestId']);
    expect(denied[0]).toMatchObject({ code: 'forbidden' });
  });
});

describe('TC-TC-016: one setting’s change carries the other; each names its own change (BR-TC-01, 11)', () => {
  it('H sets both, S capture only: sampling from H’s row, capture from S’s', async () => {
    const g = await fresh();
    const h = await humanWith(g, ['trace:configure']);
    const sec = await humanWith(g, ['trace:configure']);
    await setSettings(g, h.credential, { sampling: { threshold: '8' }, capture: 'drop_content' });
    const t1 = g.clock.now().toISOString();
    g.clock.advance(5);
    const t2 = g.clock.now().toISOString();
    expect((await setSettings(g, sec.credential, { capture: 'keep_content' })).status).toBe(200);
    const rows = await settingsRows(s, envOf(g));
    expect(rows.map((r) => [r.sampling_threshold, r.capture_value, r.changed])).toEqual([
      ['8', 'drop_content', ['sampling', 'capture']],
      ['8', 'keep_content', ['capture']],
    ]);
    expect((await readSettings(g, h.credential)).body).toEqual({
      current: {
        sampling: { threshold: '8', effectiveFrom: t1, setBy: setBy(rows[0]!.set_by, h.principal) },
        capture: {
          value: 'keep_content',
          effectiveFrom: t2,
          setBy: setBy(rows[1]!.set_by, sec.principal),
        },
      },
    });
  });
});

describe('TC-TC-017: setting the value already in effect is a change (BR-TC-08)', () => {
  it('the defaults set explicitly: one row and one record; the same values, now with an author', async () => {
    const g = await fresh();
    const h = await humanWith(g, ['trace:configure']);
    const r = await setSettings(g, h.credential, {
      sampling: { threshold: '0' },
      capture: 'keep_content',
    });
    expect(r.status).toBe(200);
    expect(await settingsRows(s, envOf(g))).toHaveLength(1);
    expect(await recordsFor(s, envOf(g), 'setTraceSettings')).toHaveLength(1);
    expect(r.body.current.sampling).toMatchObject({ threshold: '0' });
    expect(r.body.current.capture).toMatchObject({ value: 'keep_content' });
    expect(r.body.current.sampling.setBy.principal.principal).toBe(h.principal);
  });
});

describe('TC-TC-018: a settings request outside its form is refused; nothing written (BR-TC-05, 10)', () => {
  it('{} malformed; effectiveFrom and scope unknown_field at their pointers; a query string or a body on the GET malformed', async () => {
    const g = await fresh();
    const h = await humanWith(g, ['trace:configure']);
    expect(problem(await setSettings(g, h.credential, {}))).toEqual({
      status: 400,
      code: 'malformed_request',
    });
    const stated = await setSettings(g, h.credential, {
      capture: 'drop_content',
      effectiveFrom: '2026-12-27T00:00:00Z',
    });
    expect(problem(stated)).toEqual({ status: 400, code: 'unknown_field' });
    expect(pointers(stated)).toEqual(['/effectiveFrom']);
    const scoped = await setSettings(g, h.credential, {
      capture: 'drop_content',
      scope: { environment: 'e2' },
    });
    expect(problem(scoped)).toEqual({ status: 400, code: 'unknown_field' });
    expect(pointers(scoped)).toEqual(['/scope']);
    const queried = await readSettings(g, h.credential, '/trace-settings?environment=e2');
    expect(problem(queried)).toEqual({ status: 400, code: 'malformed_request' });
    const bodied = await call(g.edge, 'GET', '/trace-settings', {
      credential: h.credential,
      body: { environment: 'e2' },
    });
    expect(problem(bodied)).toEqual({ status: 400, code: 'malformed_request' });
    await nothingWritten(g);
    expect(await recordsFor(s, envOf(g), 'readTraceSettings')).toEqual([]);
    expect(eventsNamed(g, 'trace_settings.refused')).toEqual([]);
    expect(eventsNamed(g, 'trace_settings.read_denied')).toEqual([]);
  });

  it('a request at 0.1.0 is unsupported_contract_version (the operations are since 0.2.0)', async () => {
    const g = await fresh();
    const h = await humanWith(g, ['trace:configure']);
    for (const r of [
      await call(g.edge, 'POST', '/trace-settings', {
        credential: h.credential,
        body: { capture: 'drop_content' },
        headers: { 'soorma-contract-version': '0.1.0' },
      }),
      await call(g.edge, 'GET', '/trace-settings', {
        credential: h.credential,
        headers: { 'soorma-contract-version': '0.1.0' },
      }),
    ])
      expect(problem(r).code).toBe('unsupported_contract_version');
    await nothingWritten(g);
  });
});

describe('TC-TC-019: a time not later than the latest change is refused at S2 (BR-TC-07)', () => {
  it('a second change at the same instant: 409 condition_not_met, settings_not_later at ""; nothing more written; its event', async () => {
    const g = await fresh();
    const h = await humanWith(g, ['trace:configure']);
    expect((await setSettings(g, h.credential, { capture: 'drop_content' })).status).toBe(200);
    const again = await setSettings(g, h.credential, { capture: 'keep_content' });
    expect(problem(again)).toEqual({ status: 409, code: 'condition_not_met' });
    expect(again.body.errors).toEqual([{ pointer: '', reason: 'settings_not_later' }]);
    expect(await settingsRows(s, envOf(g))).toHaveLength(1);
    expect(await recordsFor(s, envOf(g), 'setTraceSettings')).toHaveLength(1);
    expect(eventsNamed(g, 'trace_settings.refused').map((e) => e.code)).toEqual([
      'condition_not_met',
    ]);
    g.clock.advance(1);
    expect((await setSettings(g, h.credential, { capture: 'keep_content' })).status).toBe(200);
  });
});

describe('TC-TC-030 (step 1): a settings body over S2’s 16 KiB bound (NFR-TC-10)', () => {
  it('16 KiB + 1 byte: 413 payload_too_large at step 1; nothing written', async () => {
    const g = await fresh();
    const h = await humanWith(g, ['trace:configure']);
    const head = '{"capture":"';
    const tail = '"}';
    const body = head + 'x'.repeat(16 * 1024 + 1 - head.length - tail.length) + tail;
    expect(Buffer.byteLength(body)).toBe(16 * 1024 + 1);
    expect(problem(await setSettings(g, h.credential, body))).toEqual({
      status: 413,
      code: 'payload_too_large',
    });
    await nothingWritten(g);
  });
});
