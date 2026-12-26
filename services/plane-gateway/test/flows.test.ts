// SPDX-License-Identifier: FSL-1.1-ALv2
//
// S5's two operations at the wire, raw HTTP with no SDK (I2): TC-TD-001, 002,
// 003, 009, 011, 013, 017, 024, 026, 028, 031, the perimeter cases of I2 (a
// flagged trace below the threshold dropped, content removed under
// drop_content, a soorma.class key rejected), and the judge's defect mapped
// to internal_error with nothing recorded (RV121).
import { recordAttribution } from '@soorma/attribution';
import { newRecordId, withTransaction } from '@soorma/env-store';
import { BOUNDS, JudgeError, type Judge } from '@soorma/trace';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { envelope, sealed } from '../../../packages/authority/test/support.ts';
import {
  testEnvDatabase,
  type TestEnvDatabase,
} from '../../../packages/env-store/test/harness/database.ts';
import { maximumSizeRequest } from '../../../packages/trace/test/support.ts';
import {
  agentWith,
  draft,
  E,
  envParts,
  freshTrace,
  identitiesOf,
  itemsOf,
  plane,
  read,
  READER,
  recordsOf,
  requestIdOf,
  requestOf,
  sid,
  span,
  submit,
  totals,
  type Credential,
  type Plane,
} from './support.ts';

type Json = Record<string, any>;
let db: TestEnvDatabase;
let g: Plane;

beforeAll(async () => {
  db = await testEnvDatabase();
  g = await plane(db);
});
afterAll(async () => {
  await g?.close();
  await db?.drop();
});

const DEFAULTS = { sampling: { threshold: '0' }, capture: 'keep_content' };
const attr = (item: Json, key: string): Json | undefined =>
  ((item.span as Json).attributes as { key: string; value: Json }[]).find((a) => a.key === key)
    ?.value;
const sum = (b: Json): number =>
  Number(b.accepted) +
  (b.rejected as unknown[]).length +
  Number(b.droppedBySampling) +
  Number(b.alreadyRecorded);

/** One settings row, written as the store's owner, its set-by a configuration record. */
async function seedSettings(at: Date, threshold: string, capture: string): Promise<void> {
  const id = newRecordId();
  await withTransaction(db.store, (tx) =>
    recordAttribution(tx, {
      id,
      recordedAt: at,
      environment: E,
      operation: 'setSettings',
      actor: { kind: 'configuration' },
    }),
  );
  await g.owner.query(
    `INSERT INTO trace_settings (organization, project, environment, effective_from,
       sampling_threshold, capture_value, set_by) VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [...envParts(E), at, threshold, capture, id],
  );
}

describe('submitSpans (BR-TD-01, 13, 17, 18, 21)', () => {
  it('TC-TD-001, 002: three items recorded and stamped from the credential; one record; the defaults', async () => {
    const c = await agentWith(g, [], { instance: 'i-7' });
    const t = freshTrace();
    const claims = {
      attributes: [{ key: 'service.instance.id', value: { stringValue: 'i-claimed' } }],
    };
    const r = await submit(
      g,
      c,
      requestOf([span(t, sid(0)), span(t, sid(1)), span(t, sid(2))], claims),
    );
    expect(r.status, r.text).toBe(200);
    expect(r.headers['content-type']).toMatch(/^application\/json/);
    expect(r.body).toEqual({
      accepted: 3,
      rejected: [],
      droppedBySampling: 0,
      alreadyRecorded: 0,
      settings: DEFAULTS,
    });
    const items = await itemsOf(g, t);
    expect(items).toHaveLength(3);
    for (const i of items) {
      expect(i).toMatchObject({
        logical_agent: c.agent,
        instance: 'i-7',
        item_class: 'asserted',
        content_state: 'captured',
      });
      expect(i.recorded_at).toEqual(items[0]!.recorded_at);
    }
    const records = await recordsOf(g, requestIdOf(r));
    expect(records).toHaveLength(1);
    expect(records[0]).toMatchObject({
      operation: 'submitSpans',
      actor_kind: 'agent',
      registration: c.agent,
      instance: 'i-7',
    });
    expect(records[0]!.chain).toBeNull();
    expect(records[0]!.origin).toBeNull();
    const accepted = g.log.named('spans.accepted').filter((e) => e.requestId === requestIdOf(r));
    expect(accepted).toEqual([
      expect.objectContaining({
        agent: c.agent,
        instance: 'i-7',
        counts: { accepted: 3, rejected: 0, droppedBySampling: 0, alreadyRecorded: 0 },
      }),
    ]);
  });

  it('TC-TD-031: {} and {"resourceSpans":[]} are accepted with zero items, attributed, with the settings', async () => {
    const c = await agentWith(g);
    for (const body of [{}, { resourceSpans: [] }]) {
      const before = await totals(g);
      const r = await submit(g, c, body);
      expect(r.status, r.text).toBe(200);
      expect(r.body).toEqual({
        accepted: 0,
        rejected: [],
        droppedBySampling: 0,
        alreadyRecorded: 0,
        settings: DEFAULTS,
      });
      const after = await totals(g);
      expect(after.items).toBe(before.items);
      expect(await recordsOf(g, requestIdOf(r))).toHaveLength(1);
    }
  });

  it('TC-TD-013: 514 items, one malformed within the bound: 511 accepted, then two beyond_bound; resubmitted, accepted', async () => {
    const c = await agentWith(g);
    const t = freshTrace();
    const spans = Array.from({ length: 514 }, (_, i) => span(t, sid(i)));
    spans[511] = { ...spans[511], spanId: 'zz' };
    const r = await submit(g, c, requestOf(spans));
    expect(r.status, r.text).toBe(200);
    expect(r.body.accepted).toBe(511);
    expect((r.body.rejected as Json[]).map((e) => [String(e.pointer), String(e.reason)])).toEqual([
      ['/resourceSpans/0/scopeSpans/0/spans/511', 'identifier_malformed'],
      ['/resourceSpans/0/scopeSpans/0/spans/512', 'beyond_bound'],
      ['/resourceSpans/0/scopeSpans/0/spans/513', 'beyond_bound'],
    ]);
    expect(sum(r.body as Json)).toBe(514);
    const again = await submit(g, c, requestOf([span(t, sid(513))]));
    expect(again.body.accepted).toBe(1);
  });

  it('TC-TD-017: the maximum-size well-formed item, submitted alone, is accepted', async () => {
    const c = await agentWith(g);
    const body = JSON.stringify(maximumSizeRequest());
    expect(Buffer.byteLength(body)).toBeLessThanOrEqual(BOUNDS.bodyBound);
    const r = await submit(g, c, body);
    expect(r.status, r.text.slice(0, 300)).toBe(200);
    expect(r.body.accepted).toBe(1);
  });

  it('I2: a soorma.class key on the resource rejects every item under it as reserved_attribute (TC-TD-005)', async () => {
    const c = await agentWith(g);
    const t = freshTrace();
    const resource = { attributes: [{ key: 'soorma.class', value: { stringValue: 'observed' } }] };
    const r = await submit(g, c, requestOf([span(t, sid(0)), span(t, sid(1))], resource));
    expect(r.status).toBe(200);
    expect(r.body.accepted).toBe(0);
    expect((r.body.rejected as Json[]).map((e) => String(e.reason))).toEqual([
      'reserved_attribute',
      'reserved_attribute',
    ]);
    expect(await identitiesOf(g, t)).toBe(0);
  });

  it('TC-TD-019 at the wire: a retry from the same agent is already recorded, nothing written', async () => {
    const c = await agentWith(g);
    const t = freshTrace();
    const body = requestOf([span(t, sid(0))]);
    expect((await submit(g, c, body)).body.accepted).toBe(1);
    const again = await submit(g, c, body);
    expect(again.body).toMatchObject({ accepted: 0, alreadyRecorded: 1, rejected: [] });
    expect(await itemsOf(g, t)).toHaveLength(1);
  });

  it("the judge's defect is internal_error with no reason, nothing recorded, no item text in the log", async () => {
    const c = await agentWith(g);
    const t = freshTrace();
    const secret = 'item-text-SECRET-42';
    const runtime = g.runtime as { judge: Judge };
    const judge = runtime.judge;
    runtime.judge = {
      judge: () => {
        throw new JudgeError(`no reason-table row for ${secret}`);
      },
    };
    try {
      const before = await totals(g);
      const r = await submit(g, c, requestOf([span(t, sid(0), { name: secret })]));
      expect(r.status).toBe(500);
      expect(r.body.code).toBe('internal_error');
      expect(r.body).not.toHaveProperty('errors');
      expect(r.body).not.toHaveProperty('settings');
      expect(await totals(g)).toEqual(before);
      expect(g.log.lines.join('\n')).not.toContain(secret);
      expect(
        g.log.events().filter((e) => e.requestId === requestIdOf(r) || e.message === requestIdOf(r))
          .length,
      ).toBeGreaterThan(0);
    } finally {
      runtime.judge = judge;
    }
  });
});

describe('submitSpans under seeded settings (I2: TC-TD-002 non-default, 033)', () => {
  it('a flagged trace below the threshold is dropped; drop_content removes content and keeps structure', async () => {
    const c = await agentWith(g);
    await seedSettings(new Date(g.clock.now().getTime() - 60_000), '8', 'drop_content');
    try {
      // R below T: the trace id's last 14 hex digits start with 0, so R < 8000…; the sampled flag set.
      const low = `${'1'.repeat(18)}0${'0'.repeat(13)}`;
      const high = `${'2'.repeat(18)}f${'0'.repeat(13)}`;
      // A model call, as G3's capture test builds one: U2's item, kind CLIENT, content appended.
      const model = (traceId: string) => {
        const s = span(traceId, sid(0), { kind: 3, name: 'chat m-1' });
        s.attributes = [
          ...(s.attributes as unknown[]),
          { key: 'gen_ai.operation.name', value: { stringValue: 'chat' } },
          { key: 'gen_ai.request.model', value: { stringValue: 'm-1' } },
          {
            key: 'gen_ai.input.messages',
            value: { arrayValue: { values: [{ stringValue: 'CONTENT-SECRET' }] } },
          },
          { key: 'tenant.field', value: { stringValue: 'TENANT-VALUE' } },
        ];
        return s;
      };
      const r = await submit(g, c, requestOf([model(low), model(high)]));
      expect(r.status, r.text).toBe(200);
      expect(r.body, r.text).toMatchObject({
        accepted: 1,
        droppedBySampling: 1,
        settings: { sampling: { threshold: '8' }, capture: 'drop_content' },
      });
      expect(await itemsOf(g, low)).toHaveLength(0);
      const [kept] = await itemsOf(g, high);
      expect(kept!.content_state).toBe('not_captured');
      const text = JSON.stringify(kept!.item);
      expect(text).toContain('gen_ai.request.model');
      expect(text).not.toContain('CONTENT-SECRET');
      expect(text).not.toContain('TENANT-VALUE');
    } finally {
      await g.owner.query('DELETE FROM trace_settings');
    }
  });
});

describe('readTraces (BR-TD-23 to 27, 29)', () => {
  const at = (iso: string) => {
    g.clock.ms = Date.parse(iso);
  };

  it("TC-TD-003: R reads A's trace under trace:read: the items with structure, content and stamps, one record", async () => {
    const a = await agentWith(g);
    const reader = await agentWith(g, READER);
    const t = freshTrace();
    await submit(g, a, requestOf([span(t, sid(1)), span(t, sid(0))]));
    const r = await read(g, reader, { draft: draft(), traceId: t });
    expect(r.status, r.text).toBe(200);
    const items = r.body.items as Json[];
    expect(items.map((i) => (i.span as Json).spanId as string)).toEqual([sid(0), sid(1)]);
    expect(attr(items[0]!, 'soorma.logical_agent')).toEqual({ stringValue: a.agent });
    expect(attr(items[0]!, 'soorma.class')).toEqual({ stringValue: 'asserted' });
    expect(attr(items[0]!, 'soorma.content_state')).toEqual({ stringValue: 'captured' });
    // OTLP JSON writes an int64 as a decimal string (G3's renderStamps).
    expect(attr(items[0]!, 'soorma.span_contract_version')).toEqual({ intValue: '1' });
    expect(r.body).not.toHaveProperty('nextCursor');
    const records = await recordsOf(g, requestIdOf(r));
    expect(records).toHaveLength(1);
    expect(records[0]).toMatchObject({ operation: 'readTraces', registration: reader.agent });
    expect(records[0]!.chain).not.toBeNull();
  });

  it('TC-TD-009: no trace:read is 403 forbidden, nothing returned, no record, traces.read_denied logged', async () => {
    const none = await agentWith(g);
    const before = await totals(g);
    const r = await read(g, none, { draft: draft(), traceId: freshTrace() });
    expect(r.status).toBe(403);
    expect(r.body.code).toBe('forbidden');
    expect(r.body).not.toHaveProperty('items');
    expect(await totals(g)).toEqual(before);
    expect(g.log.named('traces.read_denied').filter((e) => e.requestId === requestIdOf(r))).toEqual(
      [expect.objectContaining({ code: 'forbidden', step: 9 })],
    );
  });

  // S5's own requirement is always trace:read, so a human-only requirement cannot reach S5's
  // wire; S5's admission is asked directly. P3 answers it forbidden, with the internal reason
  // human_only_permission, before containment (U3 TC-AE-026; BR-TD-24). TC-TD-011's text says
  // 400 human_only_permission: reported at G4's stop, the test case unedited.
  it("TC-TD-011: S5's admission refuses a human-only requirement before containment", async () => {
    const reader = await agentWith(g, READER);
    const result = await g.runtime.admission.admit({
      body: { draft: draft(), traceId: freshTrace() },
      bodyForm: { draft: 'draft', members: [{ name: 'traceId' }] },
      contractVersionHeader: [],
      agent: { scope: E, agent: reader.agent, instance: reader.instance },
      required: ['memory:approve:tax'],
      requestId: 'r-011',
    });
    expect(result).toEqual({ refused: { code: 'forbidden' } });
    expect(g.log.named('envelope.refused').filter((e) => e.requestId === 'r-011')).toEqual([
      expect.objectContaining({ code: 'forbidden', reason: 'human_only_permission' }),
    ]);
  });

  it('TC-TD-024: a window paged by 3, each item once in order; without limit, one page', async () => {
    at('2027-01-02T00:00:01Z');
    const a = await agentWith(g);
    const reader = await agentWith(g, READER);
    const t = freshTrace();
    await submit(g, a, requestOf([span(t, sid(0)), span(t, sid(1))]));
    at('2027-01-02T00:00:02Z');
    await submit(g, a, requestOf([span(t, sid(2)), span(t, sid(3))]));
    at('2027-01-02T00:00:03Z');
    await submit(g, a, requestOf([span(t, sid(4)), span(t, sid(5)), span(t, sid(6))]));
    at('2027-01-02T00:01:00Z');
    const window = { from: '2027-01-02T00:00:00Z', to: '2027-01-02T00:00:10Z' };
    const seen: string[] = [];
    let cursor: string | undefined;
    let pages = 0;
    do {
      const r = await read(g, reader, {
        draft: draft(),
        ...window,
        limit: 3,
        ...(cursor ? { cursor } : {}),
      });
      expect(r.status, r.text).toBe(200);
      expect(r.body.items.length).toBeLessThanOrEqual(3);
      seen.push(...(r.body.items as Json[]).map((i) => i.span.spanId as string));
      cursor = r.body.nextCursor;
      pages += 1;
    } while (cursor);
    expect(pages).toBe(3);
    expect(seen).toEqual([0, 1, 2, 3, 4, 5, 6].map(sid));
    const all = await read(g, reader, { draft: draft(), ...window });
    expect(all.body.items).toHaveLength(7);
    expect(all.body).not.toHaveProperty('nextCursor');
  });

  it('TC-TD-026: a cursor with another selection, by another caller, or altered is malformed_request at /cursor', async () => {
    at('2027-01-03T00:00:01Z');
    const a = await agentWith(g);
    const reader = await agentWith(g, READER);
    const other = await agentWith(g, READER);
    const t = freshTrace();
    await submit(g, a, requestOf([span(t, sid(0)), span(t, sid(1))]));
    at('2027-01-03T00:01:00Z');
    const window = { from: '2027-01-03T00:00:00Z', to: '2027-01-03T00:00:10Z' };
    const first = await read(g, reader, { draft: draft(), ...window, limit: 1 });
    const cursor = first.body.nextCursor as string;
    expect(cursor).toBeTypeOf('string');
    const altered = cursor.slice(0, -2) + (cursor.endsWith('AA') ? 'BB' : 'AA');
    for (const [who, body] of [
      [reader, { draft: draft(), from: window.from, to: '2027-01-03T00:00:09Z', limit: 1, cursor }],
      [other, { draft: draft(), ...window, limit: 1, cursor }],
      [reader, { draft: draft(), ...window, limit: 1, cursor: altered }],
    ] as [Credential, Json][]) {
      const before = await totals(g);
      const r = await read(g, who, body);
      expect(r.status, r.text).toBe(400);
      expect(r.body.code).toBe('malformed_request');
      expect(r.body.errors).toEqual([{ pointer: '/cursor' }]);
      expect(await totals(g)).toEqual(before);
    }
  });

  it("TC-TD-028: a read forwarding a Delivery's context is answered, its record carrying the forwarded chain", async () => {
    const a = await agentWith(g);
    const upstream = await agentWith(g, READER);
    const reader = await agentWith(g, READER);
    const t = freshTrace();
    await submit(g, a, requestOf([span(t, sid(0))]));
    const forwarded = sealed(envelope([upstream.agent]));
    const r = await read(g, reader, { draft: draft({ inbound: forwarded }), traceId: t });
    expect(r.status, r.text).toBe(200);
    expect(r.body.items).toHaveLength(1);
    const [record] = await recordsOf(g, requestIdOf(r));
    expect(JSON.stringify(record)).toContain(upstream.agent);
    expect(JSON.stringify(record)).toContain(reader.agent);
  });
});
