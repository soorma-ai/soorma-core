// SPDX-License-Identifier: FSL-1.1-ALv2
//
// S5's test harness (as S4's): the real runtime over a test environment store,
// as S5's own role soorma_env_plane (Infra §5), with an injected clock, a
// captured log and injectable limits. Requests go through the real edge
// application, so the check order, the filter and the hooks are S5's own:
// Fastify's inject for most, and a real listener (plain HTTP, port 0) where a
// test needs a connection held open.
//
// Agent credentials are minted here with a test signing key, as S3 would mint
// them; S5 holds only the verify half. Registrations are seeded as the store's
// owner; revocation through env-store's test-only fixtures. Forwarded
// envelopes are sealed with U3's test ring (ringE), which S5 is given.
import { generateKeyPairSync, randomBytes } from 'node:crypto';
import type { AddressInfo } from 'node:net';
import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import type { SealKeyRing } from '@soorma/authority';
import {
  loadEnvironmentKeyRing,
  loadVerifyKeyRing,
  mintAgentCredential,
  type EnvironmentKeyRing,
  type VerifyKeyRing,
} from '@soorma/credentials';
import { connectEnvStore, newRecordId } from '@soorma/env-store';
import { generateRegistrationSecret } from '@soorma/registry';
import { asSecretBytes, Semaphore, type Clock, type Store } from '@soorma/service-kit';
import type { LightMyRequestResponse } from 'fastify';
import { ringE } from '../../../packages/authority/test/support.ts';
import type { TestEnvDatabase } from '../../../packages/env-store/test/harness/database.ts';
import { ENV_PLANE } from '../../../packages/env-store/test/harness/roles.ts';
import {
  seedAgentRevocation,
  seedCredentialRevocation,
} from '../../../packages/env-store/test/harness/seed.ts';
import { fixture, spanOf } from '../../../packages/trace/test/support.ts';
import { createEdgeApp } from '../src/apps.ts';
import { ByteBudget } from '../src/budget.ts';
import { assembleRuntime, defaultLimits, type Limits, type Runtime } from '../src/runtime.ts';
import { SecurityLog, type LogSink } from '../src/security-log.ts';
import { RETRY_AFTER_SECONDS, SPANS, TRACE_READS } from '../src/settings.ts';

export { ringE };
export const E = Object.freeze({ organization: 'o1', project: 'p1', environment: 'e' });
export const E2 = Object.freeze({ organization: 'o1', project: 'p1', environment: 'e2' });
export const SPONSOR = 'h@example.com';
export const TRACEPARENT = '00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01';
export const MINUTE = 60_000;
export const L = 15 * MINUTE;

export type Env = { organization: string; project: string; environment: string };
export const envParts = (env: Env): string[] => [env.organization, env.project, env.environment];

export class TestClock implements Clock {
  ms: number;
  constructor(iso = '2026-12-25T12:00:00Z') {
    this.ms = Date.parse(iso);
  }
  now(): Date {
    return new Date(this.ms);
  }
}

export class CapturedLog implements LogSink {
  readonly lines: string[] = [];
  log(message: unknown): void {
    this.lines.push(JSON.stringify(message));
  }
  error(message: unknown): void {
    this.lines.push(JSON.stringify(message));
  }
  events(): Record<string, unknown>[] {
    return this.lines.map((l) => JSON.parse(l) as Record<string, unknown>);
  }
  named(event: string): Record<string, unknown>[] {
    return this.events().filter((e) => e.event === event);
  }
}

/** An agent key pair: the signing ring S3 would hold, and S5's verify-only ring. */
export interface AgentKeys {
  signing: EnvironmentKeyRing;
  verify: VerifyKeyRing;
}

export function agentKeys(kid = 'k1'): AgentKeys {
  const { privateKey, publicKey } = generateKeyPairSync('ed25519');
  const signing = loadEnvironmentKeyRing({
    signing: kid,
    verify: [
      {
        name: kid,
        pem: asSecretBytes(Buffer.from(privateKey.export({ format: 'pem', type: 'pkcs8' }))),
      },
    ],
  });
  const verify = loadVerifyKeyRing({
    verify: [
      {
        name: kid,
        pem: asSecretBytes(Buffer.from(publicKey.export({ format: 'pem', type: 'spki' }))),
      },
    ],
  });
  return { signing, verify };
}

/** The test store as S5's own role. */
export function planeStore(db: TestEnvDatabase): Store {
  return connectEnvStore({ ...db.settings, user: ENV_PLANE, password: db.info.planePassword });
}

/** Limits with short waits, so a test need not wait their full values; the counts are S5's. */
export function quickLimits(overrides: Partial<Limits> & { waitMs?: number } = {}): Limits {
  const waitMs = overrides.waitMs ?? 1000;
  const d = defaultLimits();
  return {
    requests:
      overrides.requests ??
      new Semaphore({
        permits: d.requests.permits,
        waitMs,
        reason: 'requests',
        retryAfterSeconds: RETRY_AFTER_SECONDS,
      }),
    budget: overrides.budget ?? new ByteBudget({ capacity: d.budget.capacity, waitMs }),
    reads:
      overrides.reads ??
      new Semaphore({
        permits: d.reads.permits,
        waitMs,
        reason: 'reads',
        retryAfterSeconds: RETRY_AFTER_SECONDS,
      }),
    deadlineMs: overrides.deadlineMs ?? d.deadlineMs,
  };
}

export interface Plane {
  runtime: Runtime;
  edge: NestFastifyApplication;
  log: CapturedLog;
  clock: TestClock;
  keys: AgentKeys;
  seal: SealKeyRing;
  /** The store S5 runs over, as soorma_env_plane. */
  store: Store;
  /** A client as the store's owner, for seeding and inspection. */
  owner: Awaited<ReturnType<TestEnvDatabase['migrator']>>;
  url(): string;
  listen(): Promise<string>;
  close(): Promise<void>;
}

export async function plane(
  db: TestEnvDatabase,
  options: {
    store?: Store;
    keys?: AgentKeys;
    seal?: SealKeyRing;
    environment?: Env;
    clock?: TestClock;
    limits?: Limits;
  } = {},
): Promise<Plane> {
  const clock = options.clock ?? new TestClock();
  const captured = new CapturedLog();
  const environment = options.environment ?? E;
  const log = new SecurityLog(captured, environment.environment);
  const keys = options.keys ?? agentKeys();
  const seal = options.seal ?? ringE;
  const own = options.store === undefined;
  const store = options.store ?? planeStore(db);
  const runtime = assembleRuntime({
    environment,
    store,
    ring: keys.verify,
    sealKeys: seal,
    clock,
    log,
    ...(options.limits ? { limits: options.limits } : {}),
  });
  const edge = await createEdgeApp(runtime);
  const owner = await db.migrator();
  let base: string | undefined;
  return {
    runtime,
    edge,
    log: captured,
    clock,
    keys,
    seal,
    store,
    owner,
    url: () => {
      if (!base) throw new Error('listen() first');
      return base;
    },
    async listen() {
      await edge.listen(0, '127.0.0.1');
      const { port } = edge.getHttpServer().address() as AddressInfo;
      base = `http://127.0.0.1:${port}`;
      return base;
    },
    async close() {
      await edge.close();
      await owner.end();
      if (own) await store.close();
    },
  };
}

/** A unique logical agent identifier. */
export const agentId = (): string => `a-${newRecordId()}`;

export interface RegistrationSpec {
  standing?: string[];
  declaration?: string[];
  autonomy?: boolean;
  env?: Env;
  sponsor?: string;
}

/** A registration of `agent`, seeded as the owner. */
export async function registered(
  g: Plane,
  agent: string,
  spec: RegistrationSpec = {},
): Promise<void> {
  const env = spec.env ?? g.runtime.environment;
  await g.owner.query(
    `INSERT INTO registrations (organization, project, environment, agent, sponsor,
       ceiling_snapshot, standing_permissions, re_broadening_declaration, autonomy_declared,
       registered_at, state)
     VALUES ($1, $2, $3, $4, $5, $6, $6, $7, $8, $9, 'registered')`,
    [
      ...envParts(env),
      agent,
      spec.sponsor ?? SPONSOR,
      spec.standing ?? [],
      spec.declaration ?? [],
      spec.autonomy ?? true,
      g.clock.now(),
    ],
  );
}

export interface Credential {
  agent: string;
  instance: string;
  cid: string;
  token: string;
  expiresAt: Date;
}

export async function credential(
  g: Plane,
  agent: string,
  options: { instance?: string; cid?: string; env?: Env; keys?: AgentKeys } = {},
): Promise<Credential> {
  const instance = options.instance ?? 'i-1';
  const cid = options.cid ?? newRecordId();
  const issuedAt = g.clock.now();
  const expiresAt = new Date(issuedAt.getTime() + L);
  const token = await mintAgentCredential(
    {
      environment: options.env ?? g.runtime.environment,
      agent,
      instance,
      cid,
      jti: newRecordId(),
      issuedAt,
      expiresAt,
    },
    (options.keys ?? g.keys).signing,
  );
  return { agent, instance, cid, token, expiresAt };
}

/** A registered agent with `standing`, and an instance's live credential. */
export async function agentWith(
  g: Plane,
  standing: string[] = [],
  spec: Omit<RegistrationSpec, 'standing'> & { instance?: string } = {},
): Promise<Credential> {
  const agent = agentId();
  await registered(g, agent, { ...spec, standing });
  return credential(g, agent, spec.instance === undefined ? {} : { instance: spec.instance });
}

export const READER = ['trace:read'];

/** Revokes a lineage; its credential record is written first, as S3 would have. */
export async function revokeCredential(g: Plane, c: Credential, env: Env = E): Promise<void> {
  const secret = generateRegistrationSecret();
  const at = g.clock.now();
  await g.owner.query(
    `INSERT INTO registration_secrets (id, organization, project, environment, registration,
       issuer, digest, issued_at, state)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'active')`,
    [secret.id, ...envParts(env), c.agent, SPONSOR, secret.digest, at],
  );
  await g.owner.query(
    `INSERT INTO agent_credentials (id, organization, project, environment, agent, instance,
       secret, issued_at, lineage_ends_at, expires_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
     ON CONFLICT (id) DO NOTHING`,
    [c.cid, ...envParts(env), c.agent, c.instance, secret.id, at, c.expiresAt, c.expiresAt],
  );
  await seedCredentialRevocation(g.owner, envParts(env), c.cid, at);
}

export async function revokeAgent(g: Plane, agent: string, env: Env = E): Promise<void> {
  await seedAgentRevocation(g.owner, envParts(env), agent, g.clock.now());
}

/** A draft: version 0.2.0 (readTraces' x-soorma-since) and a traceparent, plus `extra`. */
export function draft(extra: Record<string, unknown> = {}): Record<string, unknown> {
  return { clientContractVersion: '0.2.0', traceContext: { traceparent: TRACEPARENT }, ...extra };
}

export interface Response {
  status: number;
  headers: Record<string, string | string[] | number | undefined>;
  body: any;
  text: string;
}

export function wrap(r: LightMyRequestResponse): Response {
  const text = r.body;
  let body: unknown;
  try {
    body = text.length > 0 ? JSON.parse(text) : undefined;
  } catch {
    body = undefined;
  }
  return { status: r.statusCode, headers: r.headers, body, text };
}

/** One request through Fastify's inject: raw HTTP, no SDK (I2). */
export async function send(
  app: NestFastifyApplication,
  url: string,
  options: {
    credential?: string;
    body?: unknown;
    headers?: Record<string, string>;
  } = {},
): Promise<Response> {
  const r = await app
    .getHttpAdapter()
    .getInstance()
    .inject({
      method: 'POST',
      url,
      headers: {
        ...(options.body === undefined ? {} : { 'content-type': 'application/json' }),
        ...(options.credential === undefined
          ? {}
          : { authorization: `Bearer ${options.credential}` }),
        ...options.headers,
      },
      ...(options.body === undefined
        ? {}
        : {
            payload:
              typeof options.body === 'string' || Buffer.isBuffer(options.body)
                ? options.body
                : JSON.stringify(options.body),
          }),
    });
  return wrap(r);
}

/** The two version headers submitSpans requires, at their accepted values. */
export const SUBMIT_HEADERS = Object.freeze({
  'soorma-contract-version': '0.2.0',
  'soorma-span-contract-version': '1',
});

/** A span submission: the body (an object, or raw text), with the version headers unless replaced. */
export function submit(
  g: Plane,
  c: Credential | string,
  body: unknown,
  headers: Record<string, string> = SUBMIT_HEADERS,
): Promise<Response> {
  return send(g.edge, SPANS, {
    credential: typeof c === 'string' ? c : c.token,
    body,
    headers,
  });
}

/** A trace read: `{ draft, ...selection }`, or the raw body given. */
export function read(
  g: Plane,
  c: Credential | string,
  body: unknown,
  headers: Record<string, string> = {},
): Promise<Response> {
  return send(g.edge, TRACE_READS, {
    credential: typeof c === 'string' ? c : c.token,
    body,
    headers,
  });
}

// ---- Items ----

type Json = Record<string, unknown>;
/** A trace identifier no other test uses: 32 random hex digits, never all zero. */
export const freshTrace = (): string => `1${randomBytes(16).toString('hex').slice(1)}`;
export const sid = (i: number): string => (i + 1).toString(16).padStart(16, '0');

/** U2's well-formed item, with this trace and span. */
export const span = (traceId: string, spanId: string, over: Json = {}): Json => ({
  ...spanOf(fixture('valid/01-well-formed-item.json')),
  traceId,
  spanId,
  ...over,
});

/** A request of one resource and one scope holding `spans`. */
export function requestOf(spans: unknown[], resource: unknown = { attributes: [] }): Json {
  return {
    resourceSpans: [
      { resource, scopeSpans: [{ scope: { name: 'soorma-sdk', version: '0.1.0' }, spans }] },
    ],
  };
}

export async function itemsOf(g: Plane, traceId: string, env: Env = E): Promise<Json[]> {
  return (
    await g.owner.query(
      `SELECT span_id, logical_agent, instance, item_class, content_state, recorded_at, item
         FROM trace_items WHERE organization = $1 AND project = $2 AND environment = $3
          AND trace_id = $4 ORDER BY span_id`,
      [...envParts(env), traceId],
    )
  ).rows as Json[];
}

export async function identitiesOf(g: Plane, traceId: string, env: Env = E): Promise<number> {
  return Number(
    (
      await g.owner.query(
        `SELECT count(*) AS n FROM trace_identities WHERE organization = $1 AND project = $2
            AND environment = $3 AND trace_id = $4`,
        [...envParts(env), traceId],
      )
    ).rows[0].n,
  );
}

/** The attribution records written for one request, by its request id. */
export async function recordsOf(g: Plane, requestId: string): Promise<Json[]> {
  return (
    await g.owner.query(`SELECT * FROM attribution_records WHERE request_id = $1`, [requestId])
  ).rows as Json[];
}

/** Every item and record in the store: the "nothing recorded" checks. */
export async function totals(
  g: Plane,
): Promise<{ items: number; identities: number; records: number }> {
  const count = async (table: string): Promise<number> =>
    Number((await g.owner.query(`SELECT count(*) AS n FROM ${table}`)).rows[0].n);
  return {
    items: await count('trace_items'),
    identities: await count('trace_identities'),
    records: await count('attribution_records'),
  };
}

/** The response's request id. */
export const requestIdOf = (r: Response): string => String(r.headers['soorma-request-id']);
