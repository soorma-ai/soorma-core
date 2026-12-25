// SPDX-License-Identifier: FSL-1.1-ALv2
//
// G3.5: ingest, one transaction per submission (BR-TD-13 to 22; NFR-TD-07, 13; L1 rows 1d, 2, 6,
// 8, 10, 11; I3, I4), against the store as soorma_env_plane: TC-TD-001 (stamped from the
// credential; one record, its actor recoverable from the row alone), 002 (the default settings and
// the counts), 005 (a mixed batch), 012 (an attribution failure: nothing written), 013 (the item
// bound, and 513 items with the last malformed), 022 (a sampled-out item spends no identity),
// 031 (zero items), 033 (drop_content at ingest); the content budget at Bc and Bc + 1; and drops
// and failures logged by pointer only (BR-TD-31); and TC-TD-017, the floor at ingest, with the
// maximum-size item built from the schema (CG-TD-C6 A).
import { canonicalize } from '@soorma/jcs';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { sponsorForRecord } from '../../registry/src/registrations.ts';
import type { DropWarning } from '../src/judge.ts';
import { ingest, type IngestDeps, type Submission } from '../src/ingest.ts';
import { BOUNDS, fixture, maximumSizeRequest, requestOf, spanOf } from './support.ts';
import {
  clockAt,
  E,
  openTraceStore,
  registeredAgent,
  seedSettings,
  type TraceStore,
} from './store.ts';

type Json = Record<string, unknown>;
let s: TraceStore;
const drops: { requestId?: string; warning: DropWarning }[] = [];

beforeAll(async () => {
  s = await openTraceStore();
  await registeredAgent(s, E, 'agent-a', 'h@example.com');
});
afterAll(async () => {
  await s?.close();
});

const deps = (at = '2026-12-25T10:00:00Z'): IngestDeps => ({
  store: s.plane,
  clock: clockAt(at),
  sponsorOf: sponsorForRecord,
  log: { dropped: (requestId, warning) => drops.push({ requestId, warning }) },
});

const CREDENTIAL = 'cred-SECRET-0001';
const submission = (body: unknown, instance = 'i-1', env = E): Submission => ({
  requestId: 'req-1',
  environment: env,
  agent: {
    registration: 'agent-a',
    instance,
    credential: { kind: 'agentCredential', id: CREDENTIAL },
  },
  spanContractVersion: 1,
  body,
});

let n = 0x100;
const freshTrace = (): string => (++n).toString(16).padStart(32, 'b');
const span = (traceId: string, spanId: string, over: Json = {}): Json => ({
  ...spanOf(fixture('valid/01-well-formed-item.json')),
  traceId,
  spanId,
  ...over,
});
const sid = (i: number): string => (i + 1).toString(16).padStart(16, '0');

const items = async (traceId: string) =>
  (
    await s.owner.query(
      `SELECT span_id, logical_agent, instance, item_class, content_state, recorded_at,
              span_contract_version, recognised_kind, parent_span_id, item
         FROM trace_items WHERE organization = $1 AND project = $2 AND environment = $3
          AND trace_id = $4 ORDER BY span_id`,
      [E.organization, E.project, E.environment, traceId],
    )
  ).rows as Json[];
const identities = async (traceId: string) =>
  Number(
    (
      await s.owner.query(
        `SELECT count(*) AS n FROM trace_identities WHERE organization = $1 AND project = $2
            AND environment = $3 AND trace_id = $4`,
        [E.organization, E.project, E.environment, traceId],
      )
    ).rows[0].n,
  );
const recordsAt = async (at: string) =>
  (
    await s.owner.query(
      `SELECT * FROM attribution_records WHERE organization = $1 AND project = $2
          AND environment = $3 AND operation = 'submitSpans' AND recorded_at = $4`,
      [E.organization, E.project, E.environment, new Date(at)],
    )
  ).rows as Json[];

describe('TC-TD-001: stamped from the credential; one attribution record (I3, I4)', () => {
  it('three items recorded and stamped; the actor recoverable from the record row alone', async () => {
    const t = freshTrace();
    const at = '2026-12-25T10:01:00.123Z';
    const claims = {
      attributes: [
        { key: 'service.instance.id', value: { stringValue: 'i-claimed' } },
        { key: 'gen_ai.agent.id', value: { stringValue: 'agent-claimed' } },
      ],
    };
    const result = await ingest(
      deps(at),
      submission(requestOf([span(t, sid(0)), span(t, sid(1)), span(t, sid(2))], claims)),
    );
    expect(result).toMatchObject({
      accepted: 3,
      rejected: [],
      droppedBySampling: 0,
      alreadyRecorded: 0,
    });
    const rows = await items(t);
    expect(rows).toHaveLength(3);
    for (const r of rows) {
      expect(r).toMatchObject({
        logical_agent: 'agent-a',
        instance: 'i-1',
        item_class: 'asserted',
        content_state: 'captured',
        span_contract_version: '1',
      });
      expect((r.recorded_at as Date).toISOString()).toBe(at);
    }
    const [record, ...more] = await recordsAt(at);
    expect(more).toEqual([]);
    expect(record).toMatchObject({
      operation: 'submitSpans',
      actor_kind: 'agent',
      registration: 'agent-a',
      instance: 'i-1',
      sponsor: 'h@example.com',
      credential_kind: 'agentCredential',
      credential_id: CREDENTIAL,
      request_id: 'req-1',
      chain: null,
      origin: null,
      rebroadening_load_bearing: null,
      rebroadening_hop: null,
    });
  });
});

describe('TC-TD-002: the default settings and the counts (BR-TD-21, 22)', () => {
  it('settings exactly the defaults; the four counts sum to the item count', async () => {
    const t = freshTrace();
    const result = await ingest(deps(), submission(requestOf([span(t, sid(0)), span(t, sid(1))])));
    expect(result).toEqual({
      accepted: 2,
      rejected: [],
      droppedBySampling: 0,
      alreadyRecorded: 0,
      settings: { sampling: { threshold: '0' }, capture: 'keep_content' },
    });
  });
});

describe('TC-TD-005: a mixed batch records the rest (BR-TD-05 to 07)', () => {
  it('one recorded; three rejected in order, each with its reason and identifiers', async () => {
    const t = freshTrace();
    const missing = span(t, sid(1), {
      kind: 3,
      name: 'chat m',
      attributes: [{ key: 'gen_ai.operation.name', value: { stringValue: 'chat' } }],
    });
    const overBound = span(t, sid(2), { traceState: 'x'.repeat(513) });
    const reserved = span(t, sid(3), {
      attributes: [{ key: 'soorma.instance', value: { stringValue: 'i-x' } }],
    });
    const result = await ingest(
      deps(),
      submission(requestOf([span(t, sid(0)), missing, overBound, reserved])),
    );
    const p = (i: number) => `/resourceSpans/0/scopeSpans/0/spans/${i}`;
    expect(result.accepted).toBe(1);
    expect(result.rejected).toEqual([
      { pointer: p(1), reason: 'required_attribute_missing', traceId: t, spanId: sid(1) },
      { pointer: p(2), reason: 'member_over_bound', traceId: t, spanId: sid(2) },
      { pointer: p(3), reason: 'reserved_attribute', traceId: t, spanId: sid(3) },
    ]);
    expect((await items(t)).map((r) => r.span_id)).toEqual([sid(0)]);
  });
});

describe('TC-TD-012: an attribution failure is an availability failure: nothing written', () => {
  it('the record’s insert refused: the submission fails, no item, no identity, no record', async () => {
    const t = freshTrace();
    const at = '2026-12-25T10:12:00Z';
    // The injected failure: the role loses INSERT on attribution_records, as the owner revokes it.
    await s.owner.query('REVOKE INSERT ON attribution_records FROM soorma_env_plane');
    try {
      await expect(
        ingest(deps(at), submission(requestOf([span(t, sid(0))]))),
      ).rejects.toMatchObject({
        name: 'UnavailableError',
      });
    } finally {
      await s.owner.query('GRANT INSERT ON attribution_records TO soorma_env_plane');
    }
    expect(await items(t)).toEqual([]);
    expect(await identities(t)).toBe(0);
    expect(await recordsAt(at)).toEqual([]);
  });
});

describe('TC-TD-013: the item bound first (BR-TD-05), against the store', () => {
  it(`${BOUNDS.itemBound + 2} items: ${BOUNDS.itemBound - 1} recorded, the malformed one, then two beyond_bound`, async () => {
    const t = freshTrace();
    const spans: unknown[] = Array.from({ length: BOUNDS.itemBound - 1 }, (_, i) =>
      span(t, sid(i)),
    );
    spans.push(span(t, sid(BOUNDS.itemBound - 1), { kind: 'internal' }));
    const beyondReserved = span(t, sid(BOUNDS.itemBound), {
      attributes: [{ key: 'soorma.class', value: { stringValue: 'observed' } }],
    });
    const beyondWellFormed = span(t, sid(BOUNDS.itemBound + 1));
    spans.push(beyondReserved, beyondWellFormed);
    const result = await ingest(deps(), submission(requestOf(spans)));
    expect(result).toMatchObject({
      accepted: BOUNDS.itemBound - 1,
      droppedBySampling: 0,
      alreadyRecorded: 0,
    });
    expect(result.rejected.map((r) => r.reason)).toEqual(['type', 'beyond_bound', 'beyond_bound']);
    expect(await items(t)).toHaveLength(BOUNDS.itemBound - 1);
    // Step 4: an item beyond the bound spent no identity.
    const again = await ingest(deps(), submission(requestOf([beyondWellFormed])));
    expect(again).toMatchObject({ accepted: 1, rejected: [], alreadyRecorded: 0 });
  });

  it(`${BOUNDS.itemBound + 1} items, the last malformed: it is beyond_bound, not type`, async () => {
    const t = freshTrace();
    const spans: unknown[] = Array.from({ length: BOUNDS.itemBound }, (_, i) => span(t, sid(i)));
    spans.push({ traceId: 'not hex', kind: 'one' });
    const result = await ingest(deps(), submission(requestOf(spans)));
    expect(result.accepted).toBe(BOUNDS.itemBound);
    expect(result.rejected).toEqual([
      {
        pointer: `/resourceSpans/0/scopeSpans/0/spans/${BOUNDS.itemBound}`,
        reason: 'beyond_bound',
      },
    ]);
  });
});

describe('the content budget at ingest (BR-TD-09; DO-9; NFR-TD-13)', () => {
  const withContent = (t: string, id: string, bytes: number): Json => {
    const overhead = canonicalize({ arrayValue: { values: [{ stringValue: '' }] } }).bytes.length;
    const value = { arrayValue: { values: [{ stringValue: 'x'.repeat(bytes - overhead) }] } };
    return span(t, id, { attributes: [{ key: 'gen_ai.input.messages', value }] });
  };
  it(`Bc (${BOUNDS.contentBudget}) recorded; Bc + 1 rejected member_over_bound`, async () => {
    const t = freshTrace();
    const result = await ingest(
      deps(),
      submission(
        requestOf([
          withContent(t, sid(0), BOUNDS.contentBudget),
          withContent(t, sid(1), BOUNDS.contentBudget + 1),
        ]),
      ),
    );
    expect(result.accepted).toBe(1);
    expect(result.rejected).toEqual([
      {
        pointer: '/resourceSpans/0/scopeSpans/0/spans/1',
        reason: 'member_over_bound',
        traceId: t,
        spanId: sid(1),
      },
    ]);
    expect((await items(t)).map((r) => r.span_id)).toEqual([sid(0)]);
  });
});

describe('TC-TD-017: the floor at ingest (BR-TD-11; BR-SC-35; CG-TD-C6 A)', () => {
  // U2's measure of the maximum-size well-formed item (TC-SC-009, NFR-SC-12):
  // contract/test/span-contract.test.ts:532, measureFloor in contract/scripts/checks/span-contract.ts.
  const U2_MAXIMUM_ITEM_BYTES = 16_273_652;

  it('the maximum-size item alone: its size is U2’s measure; accepted 1, and recorded', async () => {
    const body = maximumSizeRequest();
    expect(Buffer.byteLength(JSON.stringify(body), 'utf8')).toBe(U2_MAXIMUM_ITEM_BYTES);
    expect(Buffer.byteLength(JSON.stringify(body), 'utf8')).toBeLessThanOrEqual(BOUNDS.bodyBound);
    const t = freshTrace();
    const item = (body.resourceSpans as Json[])[0]!.scopeSpans as Json[];
    (item[0]!.spans as Json[])[0]!.traceId = t;
    const result = await ingest(deps(), submission(body));
    expect(result).toMatchObject({
      accepted: 1,
      rejected: [],
      droppedBySampling: 0,
      alreadyRecorded: 0,
    });
    expect(await items(t)).toHaveLength(1);
  });
});

describe('TC-TD-022: sampling over accepted items; a dropped item spends no identity (BR-TD-14)', () => {
  it('dropped under a seeded threshold; recorded after a later row keeps every trace; no restart', async () => {
    // R = the trace id's last 14 digits: 0x00000000000001 here, below T = 0x80000000000000.
    const t = '4bf92f3577b34da6a300000000000001';
    await seedSettings(s, E, new Date('2026-12-26T00:00:00Z'), '8', 'keep_content');
    const first = await ingest(
      deps('2026-12-26T01:00:00Z'),
      submission(requestOf([span(t, sid(0))])),
    );
    expect(first).toEqual({
      accepted: 0,
      rejected: [],
      droppedBySampling: 1,
      alreadyRecorded: 0,
      settings: { sampling: { threshold: '8' }, capture: 'keep_content' },
    });
    expect(await items(t)).toEqual([]);
    expect(await identities(t)).toBe(0);
    await seedSettings(s, E, new Date('2026-12-26T02:00:00Z'), '0', 'keep_content');
    const second = await ingest(
      deps('2026-12-26T03:00:00Z'),
      submission(requestOf([span(t, sid(0))])),
    );
    expect(second).toMatchObject({
      accepted: 1,
      droppedBySampling: 0,
      alreadyRecorded: 0,
      rejected: [],
    });
    expect(second.settings).toEqual({ sampling: { threshold: '0' }, capture: 'keep_content' });
  });

  it('a rejected item is listed whatever its trace’s sampling', async () => {
    const t = '4bf92f3577b34da6a300000000000002';
    await seedSettings(s, E, new Date('2026-12-27T00:00:00Z'), '8', 'keep_content');
    const result = await ingest(
      deps('2026-12-27T01:00:00Z'),
      submission(requestOf([span(t, sid(0), { kind: 'internal' })])),
    );
    expect(result).toMatchObject({ accepted: 0, droppedBySampling: 0 });
    expect(result.rejected.map((r) => r.reason)).toEqual(['type']);
  });
});

describe('TC-TD-031: zero items: accepted, attributed, with the settings', () => {
  it.each([[{}], [{ resourceSpans: [] }], [{ resourceSpans: [{ scopeSpans: [{ spans: [] }] }] }]])(
    '%j',
    async (body) => {
      const at = `2026-12-25T10:31:0${++n % 10}Z`;
      const result = await ingest(deps(at), submission(body));
      expect(result).toEqual({
        accepted: 0,
        rejected: [],
        droppedBySampling: 0,
        alreadyRecorded: 0,
        settings: { sampling: { threshold: '0' }, capture: 'keep_content' },
      });
      expect(await recordsAt(at)).toHaveLength(1);
    },
  );
});

describe('TC-TD-033: drop_content at ingest (BR-TD-15)', () => {
  it('content removed before recording, structure kept, not_captured', async () => {
    const t = freshTrace();
    await seedSettings(s, E, new Date('2026-12-28T00:00:00Z'), '0', 'drop_content');
    const model = span(t, sid(0), {
      kind: 3,
      name: 'chat m-1',
      attributes: [
        { key: 'gen_ai.operation.name', value: { stringValue: 'chat' } },
        { key: 'gen_ai.request.model', value: { stringValue: 'm-1' } },
        {
          key: 'gen_ai.input.messages',
          value: { arrayValue: { values: [{ stringValue: 'PROMPT-SECRET' }] } },
        },
        { key: 'tenant.attribute', value: { stringValue: 'TENANT-SECRET' } },
      ],
    });
    const result = await ingest(deps('2026-12-28T01:00:00Z'), submission(requestOf([model])));
    expect(result.settings.capture).toBe('drop_content');
    const [row] = await items(t);
    expect(row).toMatchObject({ content_state: 'not_captured', recognised_kind: 'model_call' });
    const item = JSON.parse(row!.item as string) as { span: { attributes: { key: string }[] } };
    expect(item.span.attributes.map((a) => a.key)).toEqual([
      'gen_ai.operation.name',
      'gen_ai.request.model',
    ]);
    expect(row!.item).not.toContain('SECRET');
  });
});

describe('logs carry pointers only (BR-TD-10, 31; SECURITY-03)', () => {
  it('no content value, attribute value, body, credential or cursor in any log line or error', async () => {
    const out: string[] = [];
    const spies = [
      vi.spyOn(process.stdout, 'write').mockImplementation((c) => (out.push(String(c)), true)),
      vi.spyOn(process.stderr, 'write').mockImplementation((c) => (out.push(String(c)), true)),
      ...(['log', 'info', 'warn', 'error', 'debug'] as const).map((m) =>
        vi
          .spyOn(console, m)
          .mockImplementation((...a: unknown[]) => void out.push(a.map(String).join(' '))),
      ),
    ];
    drops.length = 0;
    try {
      const t = freshTrace();
      const secretSpan = span(t, sid(0), {
        futureMember: 'MEMBER-VALUE-SECRET',
        attributes: [
          { key: '', value: { stringValue: 'EMPTY-KEY-VALUE-SECRET' } },
          { key: 'k', keyStrindex: 1, value: { stringValue: 'STRINDEX-VALUE-SECRET' } },
        ],
      });
      await ingest(deps(), submission(requestOf([secretSpan])));
      // A failing submission: its error carries no value either.
      await s.owner.query('REVOKE INSERT ON attribution_records FROM soorma_env_plane');
      let error: unknown;
      try {
        await ingest(deps(), submission(requestOf([{ ...secretSpan, traceId: freshTrace() }])));
      } catch (e) {
        error = e;
      } finally {
        await s.owner.query('GRANT INSERT ON attribution_records TO soorma_env_plane');
      }
      expect(error).toBeInstanceOf(Error);
      out.push(String((error as Error).message), String((error as Error).stack));
    } finally {
      for (const spy of spies) spy.mockRestore();
    }
    // In the item's member order: futureMember follows the base span's attributes.
    expect(drops.map((d) => d.warning.pointer)).toEqual([
      '/resourceSpans/0/scopeSpans/0/spans/0/attributes/0',
      '/resourceSpans/0/scopeSpans/0/spans/0/attributes/1/keyStrindex',
      '/resourceSpans/0/scopeSpans/0/spans/0/futureMember',
    ]);
    const logged = JSON.stringify(drops) + out.join('\n');
    for (const secret of ['SECRET', CREDENTIAL, 'compute totals', 'o-1']) {
      expect(logged, secret).not.toContain(secret);
    }
  });
});
