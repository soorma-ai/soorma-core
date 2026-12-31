// SPDX-License-Identifier: FSL-1.1-ALv2
//
// @soorma/memory's test helpers (M2 U6 G4). A fresh environment database per file, through U4's
// and U5's trace helpers, imported and never changed. The fixture rule (BR-MC-42; D-ID-MC-03):
// every memory row is written through insertAgentRecord and openCandidacy, as the store's owner,
// on spans submitted through U4's ingest; never by SQL. The owner's SQL here only reads, and
// removes a grant to simulate a revocation (MC-QA-1 A). Every human and agent is a placeholder.
import { recordAttribution } from '@soorma/attribution';
import { newRecordId, withTransaction } from '@soorma/env-store';
import { createGrant } from '@soorma/registry';
import type { Store } from '@soorma/service-kit';
import { ingest, type SpanRef, type Submission } from '@soorma/trace';
import { sponsorForRecord } from '../../registry/src/registrations.ts';
import { ownerStore } from '../../trace/test/control-support.ts';
import { fixture, requestOf, spanOf } from '../../trace/test/support.ts';
import {
  clockAt,
  E,
  E2,
  openTraceStore,
  registeredAgent,
  type TraceStore,
} from '../../trace/test/store.ts';
import type { MemoryDeps } from '../src/model.ts';
import { insertAgentRecord, openCandidacy } from '../src/records.ts';

export { E, E2, clockAt };
export type Env = typeof E;

/** The humans (placeholders), each with an environment credential. */
export const H = {
  principal: 'h@example.com',
  credential: { kind: 'environmentCredential' as const, id: 'ec-h' },
};
export const S = {
  principal: 's@example.com',
  credential: { kind: 'environmentCredential' as const, id: 'ec-s' },
};
export const N = {
  principal: 'n@example.com',
  credential: { kind: 'environmentCredential' as const, id: 'ec-n' },
};
/** The writing agent and its sponsor, registered in E and in E2. */
export const AGENT = 'agent-w';
export const SPONSOR = 'd@example.com';

export interface MemoryStore {
  t: TraceStore;
  /** E's store as S2's role, soorma_env_app. */
  app: Store;
  /** E's store as its owner, for the fixture functions (D-ID-MC-03). */
  owner: Store;
  deps(at?: string): MemoryDeps;
  close(): Promise<void>;
}

export async function openMemoryStore(): Promise<MemoryStore> {
  const t = await openTraceStore();
  const owner = ownerStore(t);
  await registeredAgent(t, E, AGENT, SPONSOR);
  await registeredAgent(t, E2, AGENT, SPONSOR);
  return {
    t,
    app: t.db.store,
    owner,
    deps: (at = '2026-12-31T10:00:00Z') => ({ store: t.db.store, clock: clockAt(at) }),
    async close() {
      await owner.close();
      await t.close();
    },
  };
}

let granted = 0;
/** A grant to `principal` in `env`, written as S2's role through U3's createGrant. */
export async function grant(
  m: MemoryStore,
  env: Env,
  principal: string,
  permissions: string[],
  by = 'admin@example.com',
): Promise<string> {
  const id = newRecordId();
  await withTransaction(m.app, (tx) =>
    createGrant(tx, {
      id,
      environment: env,
      principal,
      permissions,
      grantedBy: { principal: by, credential: 'ec-admin' },
      grantedAt: new Date(Date.UTC(2026, 11, 30, 0, 0, granted++)),
    }),
  );
  return id;
}

/** A simulated revocation (MC-QA-1 A): the grant removed by the store's owner. */
export async function revoke(m: MemoryStore, grantId: string): Promise<void> {
  await m.t.owner.query('DELETE FROM grants WHERE id = $1', [grantId]);
}

let traces = 0x600;
/** A fresh trace identifier. */
export const freshTrace = (): string => (++traces).toString(16).padStart(32, 'd');
/** The n-th span identifier. */
export const sid = (i: number): string => (i + 1).toString(16).padStart(16, '0');

/** Submits `count` new spans, sid(from) on, through U4's ingest as the writing agent, in `env`. */
export async function submitSpans(
  m: MemoryStore,
  env: Env,
  traceId: string,
  count: number,
  from = 0,
): Promise<SpanRef[]> {
  const spans = Array.from({ length: count }, (_, i) => ({
    ...spanOf(fixture('valid/01-well-formed-item.json')),
    traceId,
    spanId: sid(from + i),
  }));
  const result = await ingest(
    {
      store: m.t.plane,
      clock: clockAt('2026-12-31T09:00:00Z'),
      sponsorOf: sponsorForRecord,
      log: { dropped: () => undefined },
    },
    {
      environment: env,
      agent: {
        registration: AGENT,
        instance: 'i-w',
        credential: { kind: 'agentCredential', id: 'c-w' },
      },
      spanContractVersion: 1,
      body: requestOf(spans),
    } satisfies Submission,
  );
  if (result.accepted !== count) throw new Error('a fixture span was not recorded');
  return spans.map((s) => ({ traceId: s.traceId, spanId: s.spanId }));
}

/** The envelope facts a proposal's attribution record holds (U7 writes it; placeholders here). */
export const PROPOSAL_ENVELOPE = {
  chain: [{ agent: AGENT, instance: 'i-w' }],
  origin: { originMode: 'delegated', delegatingPrincipal: SPONSOR },
  reBroadening: { loadBearing: false },
};

/** An agent's attribution record in `env` (as U7's write or proposal writes one); its identifier. */
export async function agentRecord(m: MemoryStore, env: Env, operation: string): Promise<string> {
  const id = newRecordId();
  await withTransaction(m.app, (tx) =>
    recordAttribution(tx, {
      id,
      recordedAt: new Date('2026-12-31T09:30:00Z'),
      environment: env,
      operation,
      actor: {
        kind: 'agent',
        registration: AGENT,
        instance: 'i-w',
        sponsor: SPONSOR,
        credential: { kind: 'agentCredential', id: 'c-w' },
      },
      envelope: PROPOSAL_ENVELOPE,
    }),
  );
  return id;
}

/** An episodic agent-scoped record citing `spans`, written through insertAgentRecord as the owner. */
export async function episodic(
  m: MemoryStore,
  env: Env,
  spans: readonly SpanRef[],
  content = 'placeholder content',
): Promise<string> {
  const attributionRef = await agentRecord(m, env, 'writeMemoryRecord');
  const outcome = await withTransaction(m.owner, (tx) =>
    insertAgentRecord(tx, env, {
      tier: 'episodic',
      scope: 'agent',
      content,
      writer: { registration: AGENT, instance: 'i-w' },
      citations: spans.map((s) => ({ ...s, acceptedAt: new Date('2026-12-31T09:20:00Z') })),
      attributionRef,
    }),
  );
  if (outcome.kind !== 'written') throw new Error(`fixture record refused: ${outcome.kind}`);
  return outcome.id;
}

/** An open candidacy for `record` in `domain`, opened through openCandidacy as the owner. */
export async function propose(
  m: MemoryStore,
  env: Env,
  record: string,
  domain: string,
): Promise<{ candidacy: string; proposal: string }> {
  const proposal = await agentRecord(m, env, 'proposeCandidate');
  const outcome = await withTransaction(m.owner, (tx) =>
    openCandidacy(tx, env, { record, domain, proposalAttributionRef: proposal }),
  );
  if (outcome.kind !== 'opened') throw new Error(`fixture candidacy refused: ${outcome.kind}`);
  return { candidacy: outcome.candidacy, proposal };
}

/** `env`'s attribution records for `operation`, read by the owner. */
export async function recordsFor(
  m: MemoryStore,
  env: Env,
  operation: string,
): Promise<Record<string, unknown>[]> {
  return (
    await m.t.owner.query(
      `SELECT * FROM attribution_records
        WHERE organization = $1 AND project = $2 AND environment = $3 AND operation = $4
        ORDER BY recorded_at, id`,
      [env.organization, env.project, env.environment, operation],
    )
  ).rows as Record<string, unknown>[];
}

/** The number of rows of `table` in `env`, read by the owner. */
export async function countIn(m: MemoryStore, env: Env, table: string): Promise<number> {
  const { rows } = await m.t.owner.query(
    `SELECT count(*)::int AS n FROM ${table}
      WHERE organization = $1 AND project = $2 AND environment = $3`,
    [env.organization, env.project, env.environment],
  );
  return (rows[0] as { n: number }).n;
}

/** Every attribution record in the store, counted by the owner. */
export async function attributionCount(m: MemoryStore): Promise<number> {
  const { rows } = await m.t.owner.query('SELECT count(*)::int AS n FROM attribution_records');
  return (rows[0] as { n: number }).n;
}
