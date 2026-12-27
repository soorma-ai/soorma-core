// SPDX-License-Identifier: FSL-1.1-ALv2
//
// M2 U5 trace-control's test helpers (G3). U4's store.ts is imported, never changed. Seeds are
// written by the store's owner (items, settings rows) or the app role (a human's attribution
// record, as S2 writes one); the role under test is the caller's.
import { recordAttribution } from '@soorma/attribution';
import { connectEnvStore, newRecordId, withTransaction } from '@soorma/env-store';
import type { Queryable, Statement, Store } from '@soorma/service-kit';
import { ENV_MIGRATOR } from '../../env-store/test/harness/roles.ts';
import type { E, TraceStore } from './store.ts';

export type Env = typeof E;

/** The humans of U5's tests: each with an environment credential (placeholders). */
export const H = {
  principal: 'h@example.com',
  credential: { kind: 'environmentCredential' as const, id: 'ec-h' },
};
export const S = {
  principal: 's@example.com',
  credential: { kind: 'environmentCredential' as const, id: 'ec-s' },
};

const envParams = (env: Env) => [env.organization, env.project, env.environment];

/** E's store as its owner (soorma_env_migrator): the pin tests' role in U5 (BR-TC-24). */
export function ownerStore(s: TraceStore): Store {
  return connectEnvStore({
    ...s.db.settings,
    user: ENV_MIGRATOR,
    password: s.db.info.migratorPassword,
  });
}

/** One recorded item and its identity, written by the owner, with its parent link. */
export async function seedItem(
  s: TraceStore,
  env: Env,
  traceId: string,
  spanId: string,
  parentSpanId: string | null = null,
  at = '2026-12-27T08:00:00.000Z',
): Promise<void> {
  const item = JSON.stringify({
    resource: {},
    scope: {},
    span: {
      traceId,
      spanId,
      ...(parentSpanId ? { parentSpanId } : {}),
      name: 'step',
      kind: 1,
      startTimeUnixNano: '1798000000000000000',
      endTimeUnixNano: '1798000000001000000',
    },
  });
  await s.owner.query(
    `INSERT INTO trace_identities (organization, project, environment, trace_id, span_id, recorded_at)
     VALUES ($1, $2, $3, $4, $5, $6::timestamptz)`,
    [...envParams(env), traceId, spanId, at],
  );
  await s.owner.query(
    `INSERT INTO trace_items (organization, project, environment, trace_id, span_id, parent_span_id,
       name, kind, start_time_unix_nano, end_time_unix_nano, status_code, recognised_kind,
       logical_agent, instance, item_class, content_state, recorded_at, span_contract_version, item)
     VALUES ($1, $2, $3, $4, $5, $6, 'step', 1, 1798000000000000000, 1798000000001000000, 0,
       'unrecognised', 'agent-a', 'i-1', 'asserted', 'captured', $7::timestamptz, '1', $8)`,
    [...envParams(env), traceId, spanId, parentSpanId, at, item],
  );
}

/** A human's attribution record in `env`, written as the app role; its identifier. */
export async function humanRecord(
  s: TraceStore,
  env: Env,
  human: { principal: string; credential: { kind: 'environmentCredential'; id: string } } = H,
  operation = 'setTraceSettings',
): Promise<string> {
  const id = newRecordId();
  await withTransaction(s.db.store, (tx) =>
    recordAttribution(tx, {
      id,
      recordedAt: new Date('2026-12-27T07:00:00Z'),
      environment: env,
      operation,
      actor: { kind: 'human', principal: human.principal, credential: human.credential },
    }),
  );
  return id;
}

/** A settings row written by the owner; `changed` named only when given (as U4's rows, without). */
export async function seedSettingsRow(
  s: TraceStore,
  env: Env,
  effectiveFrom: string,
  threshold: string,
  capture: string,
  setBy: string,
  changed?: string[],
): Promise<void> {
  const named = changed !== undefined;
  await s.owner.query(
    `INSERT INTO trace_settings (organization, project, environment, effective_from,
       sampling_threshold, capture_value, set_by${named ? ', changed' : ''})
     VALUES ($1, $2, $3, $4::timestamptz, $5, $6, $7${named ? ', $8' : ''})`,
    [...envParams(env), effectiveFrom, threshold, capture, setBy, ...(named ? [changed] : [])],
  );
}

export interface SettingsRow {
  effective_from: Date;
  sampling_threshold: string;
  capture_value: string;
  changed: string[];
  set_by: string;
}

/** `env`'s settings rows, oldest first, read by the owner. */
export async function settingsRows(s: TraceStore, env: Env): Promise<SettingsRow[]> {
  return (
    await s.owner.query<SettingsRow>(
      `SELECT effective_from, sampling_threshold, capture_value, changed, set_by
         FROM trace_settings
        WHERE organization = $1 AND project = $2 AND environment = $3
        ORDER BY effective_from`,
      envParams(env),
    )
  ).rows;
}

/** `env`'s attribution records for `operation`, read by the owner. */
export async function recordsFor(
  s: TraceStore,
  env: Env,
  operation: string,
): Promise<Record<string, unknown>[]> {
  return (
    await s.owner.query(
      `SELECT * FROM attribution_records
        WHERE organization = $1 AND project = $2 AND environment = $3 AND operation = $4
        ORDER BY recorded_at, id`,
      [...envParams(env), operation],
    )
  ).rows as Record<string, unknown>[];
}

/** A Queryable that records each statement and can fail one chosen by its text. */
export function watched(
  inner: Queryable,
  failWhen?: (statement: Statement) => boolean,
): Queryable & { statements: Statement[] } {
  const statements: Statement[] = [];
  return {
    statements,
    query(statement, params) {
      statements.push(statement);
      if (failWhen?.(statement)) return Promise.reject(new Error('injected failure'));
      return inner.query(statement, params);
    },
  };
}

/** A Store whose every statement, in or out of a transaction, is recorded (U4's grants.test.ts shape). */
export function recorded(store: Store): { store: Store; statements: Statement[] } {
  const statements: Statement[] = [];
  const wrap = (q: Queryable): Queryable => ({
    query: (statement, params) => {
      statements.push(statement);
      return q.query(statement, params);
    },
  });
  const proxy = {
    query: (statement: Statement, params?: unknown[]) => wrap(store).query(statement, params),
    transaction: <T>(work: (tx: Queryable) => Promise<T>) =>
      store.transaction((tx) => work(wrap(tx))),
    close: () => store.close(),
  } as unknown as Store;
  return { store: proxy, statements };
}
