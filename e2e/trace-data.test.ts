// SPDX-License-Identifier: FSL-1.1-ALv2
//
// M2 U4 trace-data on the local stack, by raw calls (no SDK): each
// environment's S5 through deploy/local/scripts/stack-client.ts. The agents
// are seeded as the store's owner (U7's e2e helpers) and each instance's
// credential comes from that environment's S3. One trace identifier T is used
// in E and in E2 (I1): it names two traces, one in each environment.
//
//  TC-TD-001 (a submission on the credential alone, recorded and stamped),
//  003 (a read under trace:read), 010 (another environment reads nothing of
//  E's; a supplied scope refused), 018 (E2's credential at E's S5 records
//  nothing in E), 023 (T's identifiers in E2 are another identity), 006 (a
//  revoked credential refused whole), 028 (a read forwarding a Delivery's
//  context, the seal verified), 029 (an altered seal, or E2's envelope at E,
//  refused).
//
// Run by `pnpm test:e2e` on a fresh stack; skipped otherwise.
import { randomBytes } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { fixture, spanOf } from '../packages/trace/test/support.ts';
import { planeDraft, readTracesAt, submitSpansAt } from '../deploy/local/scripts/stack-client.ts';
import { seedCredentialRevocation, sql, type Env } from './agent-credentials-support.ts';
import {
  deliveries,
  publishAt,
  records,
  seededInstance,
  subscribeAt,
  type Instance,
  type ReadDelivery,
  type Reply,
} from './event-transport-support.ts';
import { E2E, json } from './support.ts';

const RUN = Date.now().toString(36);
const name = (role: string): string => `td-${role}-${RUN}`;
/** T: one trace identifier, used in E and in E2 (I1). */
const T = `1${randomBytes(16).toString('hex').slice(1)}`;
const sid = (i: number): string => (i + 1).toString(16).padStart(16, '0');
const DEFAULTS = { sampling: { threshold: '0' }, capture: 'keep_content' };

type Json = Record<string, unknown>;
const body = (r: Reply): Json => (json(r) as Json | undefined) ?? {};

/** U2's well-formed item, under trace `traceId` and span `spanId`. */
const span = (traceId: string, spanId: string, over: Json = {}): Json => ({
  ...spanOf(fixture('valid/01-well-formed-item.json')),
  traceId,
  spanId,
  ...over,
});
const requestOf = (spans: Json[]): Json => ({
  resourceSpans: [
    {
      resource: { attributes: [] },
      scopeSpans: [{ scope: { name: 'soorma-sdk', version: '0.1.0' }, spans }],
    },
  ],
});

const items = (r: Reply): Json[] => (body(r).items as Json[] | undefined) ?? [];
const spanIds = (r: Reply): string[] => items(r).map((i) => String((i.span as Json).spanId));
const attr = (item: Json | undefined, key: string): unknown =>
  (
    (item?.span as Json | undefined)?.attributes as { key: string; value: unknown }[] | undefined
  )?.find((a) => a.key === key)?.value;

/** A refusal: its status, its Problem's code, and no SubmissionResult or settings. */
function refused(r: Reply, status: number, code: string): void {
  expect(r.status, r.body).toBe(status);
  expect(body(r).code).toBe(code);
  expect(body(r)).not.toHaveProperty('settings');
  expect(body(r)).not.toHaveProperty('accepted');
  expect(body(r)).not.toHaveProperty('items');
}

/** The trace_items rows of (trace, span) in `env`'s store. */
const stored = (env: Env, traceId: string): Json[] =>
  JSON.parse(
    sql(
      env,
      `SELECT coalesce(json_agg(t ORDER BY span_id), '[]') FROM (SELECT trace_id, span_id, name,
         logical_agent, instance, item_class, content_state, recorded_at, span_contract_version
         FROM trace_items WHERE trace_id = '${traceId}') t;`,
    ),
  ) as Json[];
const identities = (env: Env, traceId: string, spanId: string): number =>
  Number(
    sql(
      env,
      `SELECT count(*) FROM trace_identities WHERE trace_id = '${traceId}' AND span_id = '${spanId}';`,
    ),
  );

/** A read at `env`'s S5 whose draft forwards a Delivery's envelope and seal. */
const readForwarding = (
  env: Env,
  token: string,
  d: { envelope: unknown; seal: string },
  traceId: string,
): Promise<Reply> =>
  readTracesAt(env, token, {
    draft: { ...planeDraft(), inbound: { envelope: d.envelope, seal: d.seal } },
    traceId,
  });

const NONE: Instance = { agent: '', instance: '', token: '', cid: '' };

describe.skipIf(!E2E)('U4 trace-data on the local stack', () => {
  // E: A submits; R reads (and subscribes); P publishes the Delivery R forwards; V is revoked.
  let a = NONE;
  let r = NONE;
  let p = NONE;
  let v = NONE;
  // E2: A2 submits; R2 reads (and subscribes); P2 publishes.
  let a2 = NONE;
  let r2 = NONE;
  let p2 = NONE;
  // The Deliveries R and R2 receive, for TC-TD-028 and 029.
  let fromE: ReadDelivery | undefined;
  let fromE2: ReadDelivery | undefined;

  it('set-up: the agents of E and E2, each bootstrapped at its S3; one Delivery in each', async () => {
    await setUp();
    expect([a, r, p, v, a2, r2, p2].every((i) => i.token !== '')).toBe(true);
    expect(fromE?.seal).toBeTypeOf('string');
    expect(fromE2?.seal).toBeTypeOf('string');
  });

  it('TC-TD-001: three items on the credential alone, recorded and stamped; one record, the instance its actor, no origin', async () => {
    const res = await submitSpansAt('e', a.token, requestOf([0, 1, 2].map((i) => span(T, sid(i)))));
    expect(res.status, res.body).toBe(200);
    expect(res.protocol).toBe('TLSv1.3');
    expect(body(res)).toEqual({
      accepted: 3,
      rejected: [],
      droppedBySampling: 0,
      alreadyRecorded: 0,
      settings: DEFAULTS,
    });
    const rows = stored('e', T);
    expect(rows.map((x) => x.span_id)).toEqual([sid(0), sid(1), sid(2)]);
    for (const row of rows)
      expect(row).toMatchObject({
        logical_agent: a.agent,
        instance: a.instance,
        item_class: 'asserted',
        content_state: 'captured',
        span_contract_version: '1',
      });
    expect(new Set(rows.map((x) => x.recorded_at)).size).toBe(1);
    const recs = records('e', a.agent, 'submitSpans');
    expect(recs).toHaveLength(1);
    expect(recs[0]).toMatchObject({
      actor_kind: 'agent',
      registration: a.agent,
      instance: a.instance,
      chain: null,
      origin: null,
    });
  });

  it('TC-TD-003: R reads T in E under trace:read: the items with their stamps, in order; one record', async () => {
    const res = await readTracesAt('e', r.token, { traceId: T });
    expect(res.status, res.body).toBe(200);
    expect(spanIds(res)).toEqual([sid(0), sid(1), sid(2)]);
    const first = items(res)[0];
    expect(attr(first, 'soorma.environment')).toEqual({ stringValue: 'e' });
    expect(attr(first, 'soorma.logical_agent')).toEqual({ stringValue: a.agent });
    expect(attr(first, 'soorma.instance')).toEqual({ stringValue: a.instance });
    expect(attr(first, 'soorma.class')).toEqual({ stringValue: 'asserted' });
    expect(attr(first, 'soorma.content_state')).toEqual({ stringValue: 'captured' });
    expect(attr(first, 'soorma.span_contract_version')).toEqual({ intValue: '1' });
    expect(attr(first, 'soorma.recorded_at')).toBeDefined();
    expect(attr(first, 'order.id')).toEqual({ stringValue: 'o-1' });
    const recs = records('e', r.agent, 'readTraces');
    expect(recs).toHaveLength(1);
    expect(recs[0]?.chain).not.toBeNull();
  });

  it('TC-TD-010: E2 reads nothing of E; E2’s credential at E is refused; a supplied scope is refused', async () => {
    const inE2 = await readTracesAt('e2', r2.token, { traceId: T });
    expect(inE2.status, inE2.body).toBe(200);
    expect(items(inE2)).toEqual([]);
    refused(await readTracesAt('e', r2.token, { traceId: T }), 401, 'credential_refused');
    const scoped = await readTracesAt('e', r.token, {
      draft: { ...planeDraft(), scope: { organization: 'o1', project: 'p1', environment: 'e2' } },
      traceId: T,
    });
    refused(scoped, 400, 'stamped_field_set');
    const topLevel = await readTracesAt('e', r.token, {
      traceId: T,
      scope: { organization: 'o1', project: 'p1', environment: 'e2' },
    });
    refused(topLevel, 400, 'unknown_field');
  });

  it('TC-TD-018: E2’s credential submitting at E’s S5 is refused whole; nothing recorded in E', async () => {
    const before = stored('e', T).length;
    const res = await submitSpansAt('e', a2.token, requestOf([span(T, sid(9))]));
    refused(res, 401, 'credential_refused');
    expect(stored('e', T)).toHaveLength(before);
    expect(identities('e', T, sid(9))).toBe(0);
    expect(records('e', a2.agent)).toEqual([]);
  });

  it('TC-TD-023: T’s identifiers in E2 are another identity: accepted; each environment reads only its own', async () => {
    const res = await submitSpansAt(
      'e2',
      a2.token,
      requestOf([span(T, sid(0), { name: 'another environment' })]),
    );
    expect(res.status, res.body).toBe(200);
    expect(body(res)).toMatchObject({ accepted: 1, rejected: [], alreadyRecorded: 0 });
    expect(identities('e', T, sid(0))).toBe(1);
    expect(identities('e2', T, sid(0))).toBe(1);
    const inE = await readTracesAt('e', r.token, { traceId: T });
    expect(spanIds(inE)).toEqual([sid(0), sid(1), sid(2)]);
    expect((items(inE)[0]?.span as Json).name).toBe('compute totals');
    const inE2 = await readTracesAt('e2', r2.token, { traceId: T });
    expect(spanIds(inE2)).toEqual([sid(0)]);
    expect((items(inE2)[0]?.span as Json).name).toBe('another environment');
    expect(attr(items(inE2)[0], 'soorma.environment')).toEqual({ stringValue: 'e2' });
  });

  it('TC-TD-006: a revoked credential is refused whole: nothing recorded, no record, no settings', async () => {
    const t = `2${randomBytes(16).toString('hex').slice(1)}`;
    const res = await submitSpansAt('e', v.token, requestOf([span(t, sid(0))]));
    refused(res, 401, 'credential_refused');
    expect(stored('e', t)).toEqual([]);
    expect(identities('e', t, sid(0))).toBe(0);
    expect(records('e', v.agent, 'submitSpans')).toEqual([]);
  });

  it('TC-TD-028: a read forwarding a Delivery’s context is answered; its record carries the forwarded chain', async () => {
    expect(fromE, 'the Delivery R received at E’s S4').toBeDefined();
    const res = await readForwarding('e', r.token, fromE!, T);
    expect(res.status, res.body).toBe(200);
    expect(spanIds(res)).toEqual([sid(0), sid(1), sid(2)]);
    const recs = records('e', r.agent, 'readTraces');
    const last = recs[recs.length - 1];
    expect(JSON.stringify(last?.chain)).toContain(p.agent);
    expect(JSON.stringify(last?.chain)).toContain(r.agent);
    expect(last?.origin).not.toBeNull();
  });

  it('TC-TD-029: an altered seal, and E2’s envelope at E, are invalid_inbound_context; no item, no record', async () => {
    expect(fromE, 'the Delivery R received at E’s S4').toBeDefined();
    expect(fromE2, 'the Delivery R2 received at E2’s S4').toBeDefined();
    const seal = fromE!.seal;
    const altered = { ...fromE!, seal: `${seal.slice(0, -1)}${seal.endsWith('A') ? 'B' : 'A'}` };
    for (const forwarded of [altered, fromE2!]) {
      const before = records('e', r.agent, 'readTraces').length;
      refused(await readForwarding('e', r.token, forwarded, T), 400, 'invalid_inbound_context');
      expect(records('e', r.agent, 'readTraces')).toHaveLength(before);
    }
  });

  /** One Delivery `reader` receives at `env`'s S4 from `publisher`'s publish. */
  async function deliveryTo(
    env: Env,
    reader: Instance,
    publisher: Instance,
  ): Promise<ReadDelivery> {
    const stream = await subscribeAt(env, reader.token);
    expect(stream.status).toBe(200);
    expect((await publishAt(env, publisher.token, { run: RUN })).status).toBe(202);
    const arrived = await stream.until(() => deliveries(stream).length > 0);
    stream.close();
    expect(arrived).toBe(true);
    return deliveries(stream)[0]!;
  }

  /** The step's fixtures, as the store's owner; each instance's credential from its S3. */
  async function setUp(): Promise<void> {
    a = await seededInstance('e', name('a'), { standing: [] });
    r = await seededInstance('e', name('r'), { standing: ['trace:read', 'event:subscribe'] });
    p = await seededInstance('e', name('p'), { standing: ['event:publish', 'trace:read'] });
    v = await seededInstance('e', name('v'), { standing: [] });
    // Revoked before its first use at S5, so no cached state predates it (TC-TD-006).
    seedCredentialRevocation('e', v.cid);
    a2 = await seededInstance('e2', name('a2'), { standing: [] });
    r2 = await seededInstance('e2', name('r2'), { standing: ['trace:read', 'event:subscribe'] });
    p2 = await seededInstance('e2', name('p2'), { standing: ['event:publish'] });
    fromE = await deliveryTo('e', r, p);
    fromE2 = await deliveryTo('e2', r2, p2);
  }
});
