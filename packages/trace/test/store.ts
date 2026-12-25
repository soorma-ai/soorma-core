// SPDX-License-Identifier: FSL-1.1-ALv2
//
// packages/trace's store tests: a fresh environment database per file from
// env-store's harness, and a Store as S5's role, soorma_env_plane (ENV_PLANE),
// so every statement of src/sql.ts runs under the grants it will run under in S5
// (CG-TD-B4 A; G3.6a). Seeds are written by the store's owner or the app role,
// never by the role under test.
import { recordAttribution } from '@soorma/attribution';
import { connectEnvStore, newRecordId, withTransaction } from '@soorma/env-store';
import type { Queryable, Statement, Store } from '@soorma/service-kit';
import { testEnvDatabase, type TestEnvDatabase } from '../../env-store/test/harness/database.ts';
import { ENV_PLANE } from '../../env-store/test/harness/roles.ts';

export const E = { organization: 'o1', project: 'p1', environment: 'e' };
export const E2 = { organization: 'o1', project: 'p1', environment: 'e2' };

/** A client as the harness opens one (packages/trace does not depend on pg itself). */
type Client = Awaited<ReturnType<TestEnvDatabase['migrator']>>;

export interface TraceStore {
  db: TestEnvDatabase;
  /** E's store as soorma_env_plane. */
  plane: Store;
  /** The store's owner (soorma_env_migrator), for seeds and inspection. */
  owner: Client;
  close(): Promise<void>;
}

export async function openTraceStore(): Promise<TraceStore> {
  const db = await testEnvDatabase();
  const plane = connectEnvStore({
    ...db.settings,
    user: ENV_PLANE,
    password: db.info.planePassword,
  });
  const owner = await db.migrator();
  return {
    db,
    plane,
    owner,
    async close() {
      await plane.close();
      await owner.end();
      await db.drop();
    },
  };
}

/** Seeds one settings row as the owner (TC-TD-022's "seeded by the store's owner"). */
export async function seedSettings(
  s: TraceStore,
  environment: typeof E,
  effectiveFrom: Date,
  threshold: string,
  capture: string,
): Promise<void> {
  const id = newRecordId();
  // set_by references an attribution record: a configuration record, written as the app role.
  await withTransaction(s.db.store, (tx) =>
    recordAttribution(tx, {
      id,
      recordedAt: effectiveFrom,
      environment,
      operation: 'setSettings',
      actor: { kind: 'configuration' },
    }),
  );
  await s.owner.query(
    `INSERT INTO trace_settings (organization, project, environment, effective_from,
       sampling_threshold, capture_value, set_by) VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [
      environment.organization,
      environment.project,
      environment.environment,
      effectiveFrom,
      threshold,
      capture,
      id,
    ],
  );
}

/** A registration in `environment`, written as the owner (as G2's plane-role test seeds one). */
export async function registeredAgent(
  s: TraceStore,
  environment: typeof E,
  agent: string,
  sponsor: string,
): Promise<void> {
  await s.owner.query(
    `INSERT INTO registrations (organization, project, environment, agent, sponsor,
       ceiling_snapshot, standing_permissions, re_broadening_declaration, autonomy_declared,
       registered_at, state)
     VALUES ($1, $2, $3, $4, $5, '{trace:read}', '{trace:read}', '{}', true, $6, 'registered')`,
    [
      environment.organization,
      environment.project,
      environment.environment,
      agent,
      sponsor,
      new Date('2026-12-01T00:00:00Z'),
    ],
  );
}

/** A Queryable that records each statement it runs, for the statement-count and grant tests. */
export function counting(inner: Queryable): Queryable & { statements: Statement[] } {
  const statements: Statement[] = [];
  return {
    statements,
    query(statement, params) {
      statements.push(statement);
      return inner.query(statement, params);
    },
  };
}

/** A fixed clock. */
export const clockAt = (iso: string) => ({ now: () => new Date(iso) });
