// SPDX-License-Identifier: FSL-1.1-ALv2
//
// Migration 0009 (M2 U5 trace-control; Infrastructure Design §2 to §4): the
// store halves of TC-TC-028 and 029. The expected columns, constraints and
// privileges are written from Infra §2 to §4
// (construction/trace-control/infrastructure-design/infrastructure-design.md),
// never from 0009's text; each refusal is checked by its constraint's name or
// its error code. S2's trace statements are G3's (packages/trace), so this
// file runs stand-ins for them, each marked, as U4's plane-role.test.ts did.
import { randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type pg from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { ENV_MIGRATIONS_DIR } from '../src/index.ts';
import { testEnvDatabase, type TestEnvDatabase } from './harness/database.ts';

const E = ['o1', 'p1', 'e'] as const;
const E2 = ['o1', 'p1', 'e2'] as const;
const T0 = new Date('2026-12-27T08:00:00Z');
const hex = (bytes: number): string => randomBytes(bytes).toString('hex');
const TRACE = hex(16);
const SPAN = hex(8);
const SPAN_E2 = hex(8);

let db: TestEnvDatabase;
let owner: pg.Client;
let app: pg.Client;
let plane: pg.Client;
let su: pg.Client;

/** A recorded item, as S5 records one: its identity, then the item (0007). */
async function seedItem(env: readonly string[], trace: string, span: string): Promise<void> {
  await owner.query(
    `INSERT INTO trace_identities (organization, project, environment, trace_id, span_id,
       recorded_at)
     VALUES ($1, $2, $3, $4, $5, now())`,
    [...env, trace, span],
  );
  await owner.query(
    `INSERT INTO trace_items (organization, project, environment, trace_id, span_id,
       parent_span_id, name, kind, start_time_unix_nano, end_time_unix_nano, status_code,
       recognised_kind, logical_agent, instance, item_class, content_state, recorded_at,
       span_contract_version, item)
     VALUES ($1, $2, $3, $4, $5, NULL, 'step', 1, 1, 2, 0, 'unrecognised', 'a', 'i-1',
       'asserted', 'captured', now(), '1', $6)`,
    [
      ...env,
      trace,
      span,
      JSON.stringify({ resource: {}, scope: {}, span: { traceId: trace, spanId: span } }),
    ],
  );
}

let records = 0;
/** A human's attribution record in E, as S2's settings write makes one. */
async function record(client: pg.Client): Promise<string> {
  const id = `r-${++records}-${hex(4)}`;
  await client.query(
    `INSERT INTO attribution_records (id, recorded_at, organization, project, environment,
       operation, actor_kind, principal, credential_kind, credential_id)
     VALUES ($1, now(), $2, $3, $4, 'setTraceSettings', 'human', 'h@example.com',
       'environmentCredential', 'c1')`,
    [id, ...E],
  );
  return id;
}

let settings = 0;
/** A settings row in E, one second after the last; `changed` named only when given. */
async function insertSettings(changed?: string[] | null): Promise<Date> {
  const at = new Date(T0.getTime() + ++settings * 1000);
  const setBy = await record(owner);
  const named = changed !== undefined;
  await owner.query(
    `INSERT INTO trace_settings (organization, project, environment, effective_from,
       sampling_threshold, capture_value, set_by${named ? ', changed' : ''})
     VALUES ($1, $2, $3, $4, '8', 'keep_content', $5${named ? ', $6' : ''})`,
    [...E, at, setBy, ...(named ? [changed] : [])],
  );
  return at;
}

async function changedAt(at: Date): Promise<unknown> {
  const { rows } = await owner.query<{ changed: unknown }>(
    `SELECT changed FROM trace_settings
      WHERE organization = $1 AND project = $2 AND environment = $3 AND effective_from = $4`,
    [...E, at],
  );
  return rows.map((r) => r.changed);
}

let pins = 0;
interface Pin {
  env?: readonly string[];
  span?: string;
  plane?: string;
  citing?: string;
  pinnedAt?: Date;
  releasedAt?: Date | null;
  id?: string;
}
/** A pin, as the migrator; every column defaulted to a valid held pin of (TRACE, SPAN) in E. */
function pin(p: Pin = {}): Promise<pg.QueryResult> {
  return owner.query(
    `INSERT INTO trace_pins (id, organization, project, environment, trace_id, span_id,
       citing_plane, citing_id, pinned_at, released_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
    [
      p.id ?? `pin-${++pins}-${hex(4)}`,
      ...(p.env ?? E),
      TRACE,
      p.span ?? SPAN,
      p.plane ?? 'memory',
      p.citing ?? `m-${hex(4)}`,
      p.pinnedAt ?? T0,
      p.releasedAt ?? null,
    ],
  );
}

const refusedBy = (code: string, constraint: string) => ({ code, constraint });

beforeAll(async () => {
  db = await testEnvDatabase();
  su = await db.superuser();
  owner = await db.migrator();
  app = await db.app();
  plane = await db.plane();
  await seedItem(E, TRACE, SPAN);
  await seedItem(E2, TRACE, SPAN_E2);
});
afterAll(async () => {
  await Promise.all([su?.end(), owner?.end(), app?.end(), plane?.end()]);
  await db?.drop();
});

describe('TC-TC-029, BR-TC-01: trace_settings.changed (Infra §2)', () => {
  it('is a text[] column, NOT NULL, defaulting to {sampling,capture}', async () => {
    const { rows } = await su.query(
      `SELECT data_type, udt_name, is_nullable, column_default FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'trace_settings' AND column_name = 'changed'`,
    );
    expect(rows).toEqual([
      {
        data_type: 'ARRAY',
        udt_name: '_text',
        is_nullable: 'NO',
        column_default: "ARRAY['sampling'::text, 'capture'::text]",
      },
    ]);
    await expect(insertSettings(null)).rejects.toMatchObject({ code: '23502', column: 'changed' });
  });

  it('each of the three subsets is accepted', async () => {
    for (const changed of [['sampling'], ['capture'], ['sampling', 'capture']])
      expect(await changedAt(await insertSettings(changed)), changed.join()).toEqual([changed]);
  });

  it('the empty set, the other order and an unknown name are refused by trace_settings_changed', async () => {
    for (const changed of [[], ['capture', 'sampling'], ['retention']])
      await expect(insertSettings(changed), JSON.stringify(changed)).rejects.toMatchObject(
        refusedBy('23514', 'trace_settings_changed'),
      );
  });

  it('TC-TC-029: a row inserted without changed reads {sampling,capture}', async () => {
    expect(await changedAt(await insertSettings())).toEqual([['sampling', 'capture']]);
  });
});

describe('trace_pins (Infra §3; BR-TC-18, 19, 21, 22)', () => {
  it('a pin of a recorded span is accepted; an unrecorded span and E2’s span are refused by trace_pins_item_fkey', async () => {
    await pin();
    for (const p of [{ span: hex(8) }, { span: SPAN_E2 }, { env: E2, span: SPAN }])
      await expect(pin(p), JSON.stringify(p)).rejects.toMatchObject(
        refusedBy('23503', 'trace_pins_item_fkey'),
      );
  });

  it('id is the key, with no default and so no sequence (trace_pins_pkey)', async () => {
    await pin({ id: 'pin-same' });
    await expect(pin({ id: 'pin-same' })).rejects.toMatchObject(
      refusedBy('23505', 'trace_pins_pkey'),
    );
    const { rows } = await su.query(
      `SELECT column_default FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'trace_pins' AND column_name = 'id'`,
    );
    expect(rows).toEqual([{ column_default: null }]);
  });

  it('citing_plane is memory or eval (trace_pins_citing_plane)', async () => {
    await pin({ plane: 'eval' });
    await expect(pin({ plane: 'trace' })).rejects.toMatchObject(
      refusedBy('23514', 'trace_pins_citing_plane'),
    );
  });

  it('citing_id is 1 to 128 characters (trace_pins_citing_id)', async () => {
    await pin({ citing: 'x' });
    await pin({ citing: 'x'.repeat(128) });
    for (const citing of ['', 'x'.repeat(129)])
      await expect(pin({ citing }), `length ${citing.length}`).rejects.toMatchObject(
        refusedBy('23514', 'trace_pins_citing_id'),
      );
  });

  it('released_at is null or at or after pinned_at (trace_pins_released_at)', async () => {
    await pin({ releasedAt: T0 });
    await pin({ releasedAt: new Date(T0.getTime() + 1) });
    await expect(pin({ releasedAt: new Date(T0.getTime() - 1) })).rejects.toMatchObject(
      refusedBy('23514', 'trace_pins_released_at'),
    );
  });

  it('at most one held pin per citing record and span (trace_pins_held); a held and a released one are accepted', async () => {
    await pin({ citing: 'm-held', releasedAt: T0 });
    await pin({ citing: 'm-held', releasedAt: T0 });
    await pin({ citing: 'm-held' });
    await expect(pin({ citing: 'm-held' })).rejects.toMatchObject(
      refusedBy('23505', 'trace_pins_held'),
    );
    // Another plane's record of the same id is another citing record.
    await pin({ citing: 'm-held', plane: 'eval' });
  });

  it('the two partial indexes are as designed: unique on held pins, and by trace for isKept', async () => {
    const { rows } = await su.query<{ indexname: string; indexdef: string }>(
      `SELECT indexname, indexdef FROM pg_indexes
        WHERE schemaname = 'public' AND tablename = 'trace_pins' ORDER BY indexname`,
    );
    expect(
      rows.map((r) => [r.indexname, r.indexdef.replace(/ ON public\.trace_pins USING btree/, '')]),
    ).toEqual([
      [
        'trace_pins_held',
        'CREATE UNIQUE INDEX trace_pins_held (organization, project, environment, citing_plane, citing_id, trace_id, span_id) WHERE (released_at IS NULL)',
      ],
      [
        'trace_pins_held_by_trace',
        'CREATE INDEX trace_pins_held_by_trace (organization, project, environment, trace_id) WHERE (released_at IS NULL)',
      ],
      ['trace_pins_pkey', 'CREATE UNIQUE INDEX trace_pins_pkey (id)'],
    ]);
  });
});

describe('0009 grants only Infra §4’s (as U4’s "0008 grants nothing")', () => {
  it('its GRANT and REVOKE statements are exactly S2’s two grants and the pin table’s revoke', () => {
    const text = readFileSync(join(ENV_MIGRATIONS_DIR, '0009_trace_control.sql'), 'utf8')
      .replace(/--.*$/gm, '')
      .replace(/\s+/g, ' ');
    const statements = (word: string): string[] =>
      [...text.matchAll(new RegExp(`\\b${word}\\b[^;]*;`, 'gi'))].map((m) => m[0].trim());
    expect(statements('GRANT')).toEqual([
      'GRANT SELECT, INSERT ON trace_settings TO soorma_env_app;',
      'GRANT SELECT ON trace_items TO soorma_env_app;',
    ]);
    expect(statements('REVOKE')).toEqual(['REVOKE ALL ON trace_pins FROM PUBLIC;']);
  });
});

describe('TC-TC-028: S2’s role on the trace tables (Infra §4; D-ID-TC-02, 03; BR-TC-04)', () => {
  const refused = (client: pg.Client, statement: string) =>
    expect(client.query(statement), statement).rejects.toMatchObject({ code: '42501' });
  const anything = (table: string): string[] => [
    `SELECT * FROM ${table}`,
    `INSERT INTO ${table} (organization) VALUES ('x')`,
    `UPDATE ${table} SET organization = 'x'`,
    `DELETE FROM ${table}`,
    `TRUNCATE ${table}`,
  ];

  it('as soorma_env_app: SELECT and INSERT on trace_settings and SELECT on trace_items succeed (stand-ins; packages/trace/test/control-grants.test.ts runs the real statements)', async () => {
    // Stand-ins for G3's statements (CG-TC-D4 A: kept, as U4's): the reads, and a
    // settings write with its record, in one transaction rolled back.
    await app.query('SELECT count(*) FROM trace_settings');
    await app.query('SELECT count(*) FROM trace_items');
    await app.query('BEGIN');
    try {
      const setBy = await record(app);
      await app.query(
        `INSERT INTO trace_settings (organization, project, environment, effective_from,
           sampling_threshold, capture_value, set_by, changed)
         VALUES ($1, $2, $3, now(), '0', 'drop_content', $4, '{capture}')`,
        [...E, setBy],
      );
    } finally {
      await app.query('ROLLBACK');
    }
  });

  it('as soorma_env_app: UPDATE, DELETE and TRUNCATE on trace_settings and trace_items are refused (42501)', async () => {
    for (const table of ['trace_settings', 'trace_items'])
      for (const statement of [
        `UPDATE ${table} SET organization = 'x'`,
        `DELETE FROM ${table}`,
        `TRUNCATE ${table}`,
      ])
        await refused(app, statement);
  });

  it('as soorma_env_app: INSERT on trace_items, anything on trace_identities, and on trace_pins INSERT, DELETE, TRUNCATE and UPDATE of any column but released_at (citing_id among them), are refused (42501)', async () => {
    await refused(app, `INSERT INTO trace_items (organization) VALUES ('x')`);
    for (const statement of anything('trace_identities')) await refused(app, statement);
    // M2 U6 (Infra §4; BR-MC-50 as amended): S2 holds SELECT and UPDATE (released_at) on the pins.
    for (const statement of [
      `INSERT INTO trace_pins (organization) VALUES ('x')`,
      `DELETE FROM trace_pins`,
      `TRUNCATE trace_pins`,
      ...['id', 'organization', 'project', 'environment', 'trace_id', 'span_id']
        .concat(['citing_plane', 'citing_id', 'pinned_at'])
        .map((c) => `UPDATE trace_pins SET ${c} = ${c}`),
    ])
      await refused(app, statement);
  });

  it('as soorma_env_plane: anything on trace_pins is refused (42501)', async () => {
    for (const statement of anything('trace_pins')) await refused(plane, statement);
  });
});
