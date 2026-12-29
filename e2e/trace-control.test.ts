// SPDX-License-Identifier: FSL-1.1-ALv2
//
// M2 U5 trace-control on the local stack, by raw calls (no SDK): each
// environment's S2 and S5 through deploy/local/scripts/stack-client.ts. One
// trace identifier T is used in E and in E2 (I1): A's run in E, which E2 reads
// nothing of.
//
//  TC-TC-004 (H reads A's run through S2 under trace:read, with its stamps and
//  content), 001 (H sets sampling and capture; the platform's effective time;
//  read back), 002 (the next submission at S5 applies them, and its answer
//  carries them), 007 (S, without trace:configure, is refused; nothing
//  written), 010 (S, without trace:read, is refused; no item), 013 (E2's human
//  reads nothing of E's; a supplied scope is refused).
//
// The humans are seeded here as the stores' owners, as human-registration.test.ts
// seeds its Admin: a pending principal with enrollment material hashed by M1's
// own SecretHasher, and a configured grant in its environment. So this file
// never uses H's single-use handover material, and runs in any order. A is
// seeded as U6's and U4's files seed their agents. Test-only seeding: never in
// an image. No value of material, K or a token is printed.
//
// TC-TC-001 changes E's settings, and U4's trace-data.test.ts expects E's
// defaults on the same stack, so the file sets the defaults back at its end, a
// later row (BR-TC-07), and asserts the answer (CG-TC-I1 A).
//
// Run by `pnpm test:e2e` on a fresh stack; skipped otherwise.
import { randomBytes } from 'node:crypto';
import { afterAll, describe, expect, it } from 'vitest';
import { HashSemaphore } from '../packages/org-identity/src/crypto/hash-semaphore.ts';
import { SecretHasher } from '../packages/org-identity/src/crypto/secret-hash.ts';
import { asSecretText } from '../packages/service-kit/src/index.ts';
import { fixture, spanOf } from '../packages/trace/test/support.ts';
import {
  CONTROL_GATEWAY,
  dockerWithInput,
  humanReadTracesAt,
  readTraceSettingsAt,
  setTraceSettingsAt,
  submitSpansAt,
} from '../deploy/local/scripts/stack-client.ts';
import { events, sql, type Env } from './agent-credentials-support.ts';
import { seededInstance, type Instance } from './event-transport-support.ts';
import { call, COMPOSE, E2E, json, type Reply } from './support.ts';

const RUN = Date.now().toString(36);
const SINCE = new Date().toISOString();
const name = (role: string): string => `tc-${role}-${RUN}`;
const hex = (n: number): string =>
  randomBytes(Math.ceil(n / 2))
    .toString('hex')
    .slice(0, n);
/** T: A's run, one trace identifier used in E and in E2 (I1). */
const T = `1${hex(31)}`;
/** Under threshold "8", a trace is kept when its last 14 hex digits read at or above 80000000000000. */
const KEPT = `1${hex(17)}8${hex(13)}`;
const DROPPED = `1${hex(17)}0${hex(13)}`;
const sid = (i: number): string => (i + 1).toString(16).padStart(16, '0');
const DEFAULTS = { sampling: { threshold: '0' }, capture: 'keep_content' };
const CHANGE = { sampling: { threshold: '8' }, capture: 'drop_content' };

type Json = Record<string, unknown>;
const body = (r: Reply): Json => (json(r) as Json | undefined) ?? {};
const literal = (value: string): string => `'${value.replace(/'/g, "''")}'`;

/** U2's well-formed item, under trace `traceId` and span `spanId`. */
const span = (traceId: string, spanId: string): Json => ({
  ...spanOf(fixture('valid/01-well-formed-item.json')),
  traceId,
  spanId,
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
const current = (r: Reply): { sampling?: Json; capture?: Json } =>
  (body(r).current as { sampling?: Json; capture?: Json } | undefined) ?? {};

/** A refusal: its status, its Problem's code, and no settings view or items. */
function refused(r: Reply, status: number, code: string): void {
  expect(r.status, r.body).toBe(status);
  expect(body(r).code).toBe(code);
  expect(body(r)).not.toHaveProperty('current');
  expect(body(r)).not.toHaveProperty('items');
}

/** psql in org-db as postgres over its local socket; the statement on stdin. */
function orgSql(statement: string): string {
  const r = dockerWithInput(
    [
      ...COMPOSE,
      'exec',
      '-T',
      'org-db',
      'psql',
      '-X',
      '-q',
      '-At',
      '-v',
      'ON_ERROR_STOP=1',
      '-U',
      'postgres',
      '-d',
      'soorma_org',
    ],
    statement,
  );
  if (r.status !== 0) throw new Error(`psql in org-db: ${r.stderr}`);
  return r.stdout;
}

/** `env`'s attribution records of one human, in order; of one operation when named. */
function humanRecords(env: Env, principal: string, operation?: string): Json[] {
  const where = operation === undefined ? '' : ` AND operation = ${literal(operation)}`;
  return JSON.parse(
    sql(
      env,
      `SELECT coalesce(json_agg(r ORDER BY recorded_at, id), '[]') FROM attribution_records r
       WHERE principal = ${literal(principal)}${where};`,
    ),
  ) as Json[];
}

/** E's trace_settings rows, oldest first. */
const settingsRows = (env: Env): Json[] =>
  JSON.parse(
    sql(
      env,
      `SELECT coalesce(json_agg(t ORDER BY effective_from), '[]') FROM (SELECT
         to_char(effective_from AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS effective_from,
         sampling_threshold, capture_value, changed, set_by FROM trace_settings) t;`,
    ),
  ) as Json[];

/** The trace_items rows of one trace in `env`'s store. */
const stored = (env: Env, traceId: string): Json[] =>
  JSON.parse(
    sql(
      env,
      `SELECT coalesce(json_agg(t ORDER BY span_id), '[]') FROM (SELECT span_id, content_state
         FROM trace_items WHERE trace_id = ${literal(traceId)}) t;`,
    ),
  ) as Json[];

/** S2's security events in `env` since the file began, of one name. */
const s2Events = (env: Env, event: string): Json[] =>
  events(`${env}-control-gateway`, SINCE).filter((m) => m.event === event);

/** A human of the organization, signed in, with `env`'s environment credential. */
interface Human {
  principal: string;
  credential: string;
}
const NO_HUMAN: Human = { principal: '', credential: '' };

/**
 * Seeds a human of `env`: pending, with enrollment material from configuration
 * (the org store's owner), and a configured grant of `permissions` in `env`
 * (its store's owner); then the first authentication and a sign-in at S1, and
 * `env`'s environment credential from its S2.
 */
async function seededHuman(env: Env, role: string, permissions: string[]): Promise<Human> {
  const principal = `${name(role)}-${hex(6)}@example.com`;
  const material = `soorma_em_${randomBytes(32).toString('base64url')}`;
  const verifier = await new SecretHasher(new HashSemaphore(1)).hash(asSecretText(material));
  orgSql(
    `BEGIN; SET LOCAL ROLE soorma_org_migrator;
     INSERT INTO principals (organization, principal, state, registered_at, registered_by_environment)
       VALUES ('o1', ${literal(principal)}, 'pending', now(), ${literal(env)});
     INSERT INTO materials (id, organization, principal, class, state, verifier, enrolled_at, enrolled_by)
       VALUES (${literal(hex(32))}, 'o1', ${literal(principal)}, 'K',
               'enrollment', ${literal(verifier)}, now(), 'configuration');
     COMMIT;`,
  );
  sql(
    env,
    `BEGIN; SET LOCAL ROLE soorma_env_migrator;
     INSERT INTO grants (id, organization, project, environment, principal, permissions,
                         granted_by_kind, self_grant, granted_at)
       VALUES (${literal(hex(32))}, 'o1', 'p1', ${literal(env)}, ${literal(principal)},
               ARRAY[${permissions.map(literal).join(', ')}]::text[], 'configuration', false, now());
     COMMIT;`,
  );
  const K = `e2e ${RUN} ${hex(6)} lantern harbour`;
  const who = { organization: 'o1', principal };
  const first = await call('/first-authentication', {
    body: { principal: who, enrollmentMaterial: material, newSecret: K },
  });
  expect(first.status, `${role}'s first authentication`).toBe(200);
  const s = await call('/sign-ins', { body: { principal: who, secret: K } });
  expect(s.status, `${role}'s sign-in`).toBe(200);
  const signIn = (json(s) as { signIn: { token: string } }).signIn.token;
  const c = await call('/environment-credentials', { token: signIn, port: CONTROL_GATEWAY[env] });
  expect(c.status, `${role}'s environment credential in ${env}`).toBe(200);
  return { principal, credential: (json(c) as { credential: string }).credential };
}

const NONE: Instance = { agent: '', instance: '', token: '', cid: '' };

describe.skipIf(!E2E)('M2 U5 trace-control on the local stack', () => {
  // E: H holds trace:configure and trace:read; S holds neither; A submits.
  let h = NO_HUMAN;
  let s = NO_HUMAN;
  let a = NONE;
  // E2: X holds trace:read in E2 only.
  let x = NO_HUMAN;
  // TC-TC-001's view, for TC-TC-007's unchanged history.
  let changed: { sampling?: Json; capture?: Json } = {};

  it("set-up: H and S in E, X in E2, each holding E's or E2's credential; A's run T recorded in E", async () => {
    await setUp();
    expect([h, s, x].every((p) => p.credential !== '')).toBe(true);
    expect(a.token).not.toBe('');
    expect(stored('e', T).map((r) => r.content_state)).toEqual([
      'captured',
      'captured',
      'captured',
    ]);
  });

  it('TC-TC-004: H reads A’s run through E’s S2 under trace:read: the items, stamps and content; one record', async () => {
    const res = await humanReadTracesAt('e', h.credential, { traceId: T });
    expect(res.status, res.body).toBe(200);
    expect(res.protocol).toBe('TLSv1.3');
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
    const recs = humanRecords('e', h.principal, 'readTraces');
    expect(recs).toHaveLength(1);
    expect(recs[0]).toMatchObject({
      actor_kind: 'human',
      credential_kind: 'environmentCredential',
      registration: null,
      instance: null,
      chain: null,
      origin: null,
    });
  });

  it('TC-TC-001: H sets sampling and capture; effective from the platform’s time; set by H; read back', async () => {
    const before = settingsRows('e').length;
    const res = await setTraceSettingsAt('e', h.credential, CHANGE);
    expect(res.status, res.body).toBe(200);
    const view = current(res);
    const T1 = view.sampling?.effectiveFrom;
    expect(T1).toBeTypeOf('string');
    const setBy = view.sampling?.setBy as Json | undefined;
    expect(setBy?.principal).toEqual({ organization: 'o1', principal: h.principal });
    expect(setBy?.record).toBeTypeOf('string');
    expect(view).toEqual({
      sampling: { threshold: '8', effectiveFrom: T1, setBy },
      capture: { value: 'drop_content', effectiveFrom: T1, setBy },
    });
    // One row, both values, both changed, set by the setTraceSettings record.
    const rows = settingsRows('e');
    expect(rows).toHaveLength(before + 1);
    expect(rows[rows.length - 1]).toEqual({
      effective_from: T1,
      sampling_threshold: '8',
      capture_value: 'drop_content',
      changed: ['sampling', 'capture'],
      set_by: setBy?.record,
    });
    const recs = humanRecords('e', h.principal, 'setTraceSettings');
    expect(recs).toHaveLength(1);
    expect(recs[0]).toMatchObject({
      id: setBy?.record,
      actor_kind: 'human',
      credential_kind: 'environmentCredential',
      target_kind: null,
      target_id: null,
      chain: null,
      origin: null,
    });
    // Read your writes, and one readTraceSettings record.
    const back = await readTraceSettingsAt('e', h.credential);
    expect(back.status, back.body).toBe(200);
    expect(current(back)).toEqual(view);
    expect(humanRecords('e', h.principal, 'readTraceSettings')).toHaveLength(1);
    // trace_settings.set, H by pseudonym only.
    const set = s2Events('e', 'trace_settings.set');
    expect(set).toHaveLength(1);
    expect(String(set[0]?.pseudonym)).toMatch(/^hp_/);
    expect(JSON.stringify(set)).not.toContain(h.principal);
    changed = view;
  });

  it('TC-TC-002: the next submission at S5 applies the change: one trace kept without content, one dropped', async () => {
    const res = await submitSpansAt(
      'e',
      a.token,
      requestOf([
        span(KEPT, sid(0)),
        span(KEPT, sid(1)),
        span(DROPPED, sid(0)),
        span(DROPPED, sid(1)),
        span(DROPPED, sid(2)),
      ]),
    );
    expect(res.status, res.body).toBe(200);
    expect(body(res)).toEqual({
      accepted: 2,
      rejected: [],
      droppedBySampling: 3,
      alreadyRecorded: 0,
      settings: CHANGE,
    });
    expect(stored('e', KEPT)).toEqual([
      { span_id: sid(0), content_state: 'not_captured' },
      { span_id: sid(1), content_state: 'not_captured' },
    ]);
    expect(stored('e', DROPPED)).toEqual([]);
    // The kept items: their structure, no content.
    const read = await humanReadTracesAt('e', h.credential, { traceId: KEPT });
    expect(read.status, read.body).toBe(200);
    expect(spanIds(read)).toEqual([sid(0), sid(1)]);
    const first = items(read)[0];
    const kept = first?.span as Json;
    expect(attr(first, 'soorma.content_state')).toEqual({ stringValue: 'not_captured' });
    expect(attr(first, 'order.id')).toBeUndefined();
    expect(kept).not.toHaveProperty('traceState');
    expect(kept).toMatchObject({ name: 'compute totals', kind: 1, status: { code: 1 } });
    expect(kept.events).toEqual([{ name: 'cache.miss', timeUnixNano: '1798000000000500000' }]);
  });

  it('TC-TC-007: S without trace:configure is refused at E’s S2: 403, nothing written, the history unchanged', async () => {
    const rows = settingsRows('e');
    refused(
      await setTraceSettingsAt('e', s.credential, { capture: 'drop_content' }),
      403,
      'forbidden',
    );
    expect(settingsRows('e')).toEqual(rows);
    expect(humanRecords('e', s.principal, 'setTraceSettings')).toEqual([]);
    const back = await readTraceSettingsAt('e', h.credential);
    expect(back.status, back.body).toBe(200);
    expect(current(back)).toEqual(changed);
    const logged = s2Events('e', 'trace_settings.refused');
    expect(logged).toHaveLength(1);
    expect(logged[0]).toMatchObject({ code: 'forbidden' });
    expect(String(logged[0]?.pseudonym)).toMatch(/^hp_/);
    expect(JSON.stringify(logged)).not.toContain(s.principal);
  });

  it('TC-TC-010: S without trace:read is refused at E’s S2: 403, no item, no record', async () => {
    refused(await humanReadTracesAt('e', s.credential, { traceId: T }), 403, 'forbidden');
    expect(humanRecords('e', s.principal, 'readTraces')).toEqual([]);
    const logged = s2Events('e', 'traces.human_read_denied');
    expect(logged).toHaveLength(1);
    expect(logged[0]).toMatchObject({ code: 'forbidden' });
    expect(String(logged[0]?.pseudonym)).toMatch(/^hp_/);
    expect(JSON.stringify(logged)).not.toContain(s.principal);
    expect(s2Events('e', 'traces.read_denied')).toEqual([]);
  });

  it('TC-TC-013: E2’s human reads nothing of E’s; H’s supplied scope is refused', async () => {
    refused(await humanReadTracesAt('e', x.credential, { traceId: T }), 401, 'credential_refused');
    const inE2 = await humanReadTracesAt('e2', x.credential, { traceId: T });
    expect(inE2.status, inE2.body).toBe(200);
    expect(items(inE2)).toEqual([]);
    const reads = humanRecords('e', h.principal, 'readTraces').length;
    const scoped = await humanReadTracesAt('e', h.credential, {
      traceId: T,
      scope: { organization: 'o1', project: 'p1', environment: 'e2' },
    });
    refused(scoped, 400, 'unknown_field');
    expect(humanRecords('e', h.principal, 'readTraces')).toHaveLength(reads);
  });

  // CG-TC-I1 A: E's defaults set back, a later row (BR-TC-07), so trace-data.test.ts runs in any order.
  afterAll(async () => {
    const res = await setTraceSettingsAt('e', h.credential, DEFAULTS);
    expect(res.status, res.body).toBe(200);
    const view = current(res);
    expect(view.sampling).toMatchObject({ threshold: '0' });
    expect(view.capture).toMatchObject({ value: 'keep_content' });
  });

  /** The step's fixtures, as the stores' owners; each credential from its environment. */
  async function setUp(): Promise<void> {
    h = await seededHuman('e', 'h', ['trace:configure', 'trace:read']);
    // S holds a grant in E, so it holds E's credential, but neither trace permission.
    s = await seededHuman('e', 's', ['agent:register']);
    x = await seededHuman('e2', 'x', ['trace:read']);
    a = await seededInstance('e', name('a'), { standing: [] });
    // A's run T, recorded under E's settings before TC-TC-001 changes them.
    const res = await submitSpansAt('e', a.token, requestOf([0, 1, 2].map((i) => span(T, sid(i)))));
    expect(res.status, res.body).toBe(200);
    expect(body(res)).toMatchObject({ accepted: 3, settings: DEFAULTS });
  }
});
