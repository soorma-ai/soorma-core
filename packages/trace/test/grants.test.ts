// SPDX-License-Identifier: FSL-1.1-ALv2
//
// G3.6a (CG-TD-B4 A, RV116): every statement of src/sql.ts, run through packages/trace's own
// functions as S5's role soorma_env_plane (the harness's ENV_PLANE), succeeds; so a statement no
// grant fits fails here, as G2's privilege matrix catches a grant no statement needs. The control:
// the same calls as S4's role, which holds nothing on the trace tables, fail.
import { connectEnvStore } from '@soorma/env-store';
import type { Queryable, Statement, Store } from '@soorma/service-kit';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { ENV_INGEST, ENV_PLANE } from '../../env-store/test/harness/roles.ts';
import { sponsorForRecord } from '../../registry/src/registrations.ts';
import { traceFactsForEval } from '../src/facts.ts';
import { ingest } from '../src/ingest.ts';
import { readItems } from '../src/read.ts';
import { SQL } from '../src/sql.ts';
import { fixture, requestOf, spanOf } from './support.ts';
import { clockAt, E, openTraceStore, registeredAgent, type TraceStore } from './store.ts';

let s: TraceStore;
let ingestRole: Store;
beforeAll(async () => {
  s = await openTraceStore();
  await registeredAgent(s, E, 'agent-a', 'h@example.com');
  ingestRole = connectEnvStore({
    ...s.db.settings,
    user: ENV_INGEST,
    password: s.db.info.ingestPassword,
  });
});
afterAll(async () => {
  await ingestRole?.close();
  await s?.close();
});

/** `store`, with every statement it runs, in or out of a transaction, recorded. */
function recorded(store: Store): { store: Store; statements: Statement[] } {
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
  } as unknown as Store;
  return { store: proxy, statements };
}

const T = '4bf92f3577b34da6a3ce929d0e0e4736';
const span = (spanId: string) => ({
  ...spanOf(fixture('valid/01-well-formed-item.json')),
  traceId: T,
  spanId,
});

/** Every packages/trace path: ingest (twice, so the conflict read runs), both reads, the facts. */
async function everyPath(store: Store): Promise<void> {
  const deps = { store, clock: clockAt('2026-12-25T10:00:00Z'), sponsorOf: sponsorForRecord };
  const submission = {
    environment: E,
    agent: {
      registration: 'agent-a',
      instance: 'i-1',
      credential: { kind: 'agentCredential', id: 'c' },
    },
    spanContractVersion: 1,
    body: requestOf([span('00000000000000f1'), span('00000000000000f2')]),
  };
  await ingest({ ...deps, log: { dropped: () => undefined } }, submission);
  await ingest({ ...deps, log: { dropped: () => undefined } }, submission);
  const read = {
    environment: E,
    agent: submission.agent,
    envelope: {
      chain: [],
      origin: { originMode: 'autonomous' },
      reBroadening: { loadBearing: false },
    },
  };
  await readItems(deps, { ...read, selection: { traceId: T } });
  await readItems(deps, {
    ...read,
    selection: {
      from: '2026-12-25T00:00:00Z',
      to: '2026-12-26T00:00:00Z',
      kinds: ['unrecognised'],
    },
  });
  await traceFactsForEval(store, E, T);
}

describe('G3.6a: sql.ts’s real statements as soorma_env_plane (CG-TD-B4 A)', () => {
  it(`as ${ENV_PLANE}: every statement runs, and succeeds`, async () => {
    const { store, statements } = recorded(s.plane);
    await everyPath(store);
    const ran = new Set<string>(statements);
    for (const [name, statement] of Object.entries(SQL))
      expect(ran.has(statement), name).toBe(true);
  });

  it(`the control: as ${ENV_INGEST}, which holds nothing on the trace tables, the same paths fail`, async () => {
    await expect(everyPath(ingestRole)).rejects.toMatchObject({ name: 'UnavailableError' });
  });
});
