// SPDX-License-Identifier: FSL-1.1-ALv2
//
// Migrations 0007 and 0008, and S5's role soorma_env_plane (M2 U4 trace-data;
// Infrastructure Design §5, TD-ID-Q7 A): TC-TD-030, and the store halves of
// TC-TD-001 and 031. The expected privileges are written from Infra §5's table
// (construction/trace-data/infrastructure-design/infrastructure-design.md),
// each with its line, never from 0007's text or the catalogue; the catalogue
// is only what is compared against them, over every privilege type on every
// table in public, so an extra grant fails as a missing one does. The real
// statements S5 shares with S4 run as the role (registry's agent facts and
// sponsor, the revocation read, P7's insert); the trace tables' statements are
// packages/trace's (G3), so this file runs stand-ins for them, each marked,
// and G3.6a runs the real ones (CG-TD-B4 A).
import { randomBytes } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type pg from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Store } from '@soorma/service-kit';
import { recordAttribution } from '../../attribution/src/record.ts';
import { directRevocationSource } from '../../credentials/src/revocation.ts';
import { checkRoleAttributes } from '../../org-identity/test/harness/roles.ts';
import { agentFactsFromStore, sponsorForRecord } from '../../registry/src/registrations.ts';
import { connectEnvStore, ENV_MIGRATIONS_DIR } from '../src/index.ts';
import { testEnvDatabase, type TestEnvDatabase } from './harness/database.ts';
import { ENV_PLANE } from './harness/roles.ts';

const E = ['o1', 'p1', 'e'] as const;
const ENV = { organization: E[0], project: E[1], environment: E[2] };
const T0 = new Date('2026-12-25T08:00:00Z');
const id = (): string => randomBytes(16).toString('base64url');
const hex = (bytes: number): string => randomBytes(bytes).toString('hex');

let db: TestEnvDatabase;
let su: pg.Client;
let owner: pg.Client;
let plane: pg.Client;
let planeStore: Store;

beforeAll(async () => {
  db = await testEnvDatabase();
  su = await db.superuser();
  owner = await db.migrator();
  plane = await db.plane();
  planeStore = connectEnvStore({
    ...db.settings,
    user: ENV_PLANE,
    password: db.info.planePassword,
  });
});
afterAll(async () => {
  await planeStore?.close();
  await Promise.all([su?.end(), owner?.end(), plane?.end()]);
  await db?.drop();
});

// ---- Infra §5, as designed (infrastructure-design.md) ----

/** Table-level privileges S5's role holds; every other table in public: none. */
const TABLE_GRANTS: Readonly<Record<string, readonly string[]>> = {
  trace_identities: ['SELECT', 'INSERT'], // :145
  trace_items: ['SELECT', 'INSERT'], // :146
  trace_settings: ['SELECT'], // :147
  credential_revocations: ['SELECT'], // :149
  agent_revocations: ['SELECT'], // :149
  attribution_records: ['INSERT'], // :150
};
/** :148: column-level SELECT on registrations, 0006's eight columns, and no table-level privilege. */
const REGISTRATIONS_COLUMNS = [
  'organization',
  'project',
  'environment',
  'agent',
  'autonomy_declared',
  're_broadening_declaration',
  'standing_permissions',
  'sponsor',
];
const TRACE_TABLES = ['trace_identities', 'trace_items', 'trace_pins', 'trace_settings'];
const TABLE_TYPES = ['SELECT', 'INSERT', 'UPDATE', 'DELETE', 'TRUNCATE', 'REFERENCES', 'TRIGGER'];
const COLUMN_TYPES = ['SELECT', 'INSERT', 'UPDATE', 'REFERENCES'];

/** Every table, view, or foreign table in public: the domain the matrix covers. */
async function publicTables(): Promise<string[]> {
  const { rows } = await su.query<{ relname: string }>(
    `SELECT c.relname FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE n.nspname = 'public' AND c.relkind IN ('r', 'p', 'v', 'm', 'f') ORDER BY 1`,
  );
  return rows.map((r) => r.relname);
}

/** A registration in E, written as the owner. */
async function registered(agent: string): Promise<void> {
  await owner.query(
    `INSERT INTO registrations (organization, project, environment, agent, sponsor,
       ceiling_snapshot, standing_permissions, re_broadening_declaration, autonomy_declared,
       registered_at, state)
     VALUES ($1, $2, $3, $4, 'h@example.com', '{trace:read}', '{trace:read}', '{}', true,
       $5, 'registered')`,
    [...E, agent, T0],
  );
}

/** One recorded item in E, as the owner: its identity row, then the item (BR-TD-34). */
async function recorded(trace: string, span: string, agent = 'a'): Promise<void> {
  await owner.query(
    `INSERT INTO trace_identities (organization, project, environment, trace_id, span_id, recorded_at)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [...E, trace, span, T0],
  );
  await owner.query(itemInsert, itemParams(trace, span, agent));
}

const itemInsert = `INSERT INTO trace_items (organization, project, environment, trace_id, span_id,
    parent_span_id, name, kind, start_time_unix_nano, end_time_unix_nano, status_code,
    recognised_kind, logical_agent, instance, item_class, content_state, recorded_at,
    span_contract_version, item)
  VALUES ($1, $2, $3, $4, $5, NULL, 'step', 1, 1, 2, 0, 'unrecognised', $6, 'i-1', 'asserted',
    'captured', $7, '1', $8)`;
const itemParams = (trace: string, span: string, agent: string): unknown[] => [
  ...E,
  trace,
  span,
  agent,
  T0,
  JSON.stringify({ resource: {}, scope: {}, span: { traceId: trace, spanId: span } }),
];

const denied = async (text: string, params: unknown[] = []): Promise<void> => {
  await expect(plane.query(text, params), text).rejects.toMatchObject({ code: '42501' });
};

describe('migrations 0007 and 0008 apply after 0001 to 0006', () => {
  it('the store has applied all ten, in order', async () => {
    const { rows } = await su.query<{ version: string }>(
      'SELECT version FROM schema_migrations ORDER BY version',
    );
    expect(rows.map((r) => r.version)).toEqual([
      '0001_init',
      '0002_registrations',
      '0003_agent_credentials',
      '0004_attribution_envelope_free',
      '0005_attribution_envelope_bearing',
      '0006_event_ingest_role',
      '0007_trace_data',
      '0008_attribution_submit_spans',
      '0009_trace_control',
      '0010_memory_control',
    ]);
    expect(readdirSync(ENV_MIGRATIONS_DIR).filter((f) => f.endsWith('.sql'))).toHaveLength(10);
  });

  it('0008 grants nothing (Infra §5 :156)', () => {
    const text = readFileSync(
      join(ENV_MIGRATIONS_DIR, '0008_attribution_submit_spans.sql'),
      'utf8',
    );
    expect(text).not.toMatch(/\bGRANT\b/i);
  });
});

describe('TC-TD-030: S5’s role holds exactly Infra §5’s privileges', () => {
  it('its attributes are M1’s (no superuser, no create, no inherit, no replication, no bypass)', async () => {
    await checkRoleAttributes(su, [ENV_PLANE]);
  });

  it('CONNECT on the database and USAGE on public, with no CREATE on either (:136)', async () => {
    const { rows } = await su.query(
      `SELECT has_database_privilege($1, current_database(), 'CONNECT') AS connect,
              has_database_privilege($1, current_database(), 'CREATE') AS db_create,
              has_schema_privilege($1, 'public', 'USAGE') AS usage,
              has_schema_privilege($1, 'public', 'CREATE') AS schema_create`,
      [ENV_PLANE],
    );
    expect(rows).toEqual([{ connect: true, db_create: false, usage: true, schema_create: false }]);
  });

  it('every table privilege type on every table in public is exactly as designed (:145 to :152)', async () => {
    const tables = await publicTables();
    for (const t of [...Object.keys(TABLE_GRANTS), 'registrations']) expect(tables).toContain(t);
    const actual: Record<string, string[]> = {};
    const expected: Record<string, string[]> = {};
    for (const t of tables) {
      const { rows } = await su.query<{ priv: string }>(
        `SELECT priv FROM unnest($3::text[]) AS priv
          WHERE has_table_privilege($1, format('public.%I', $2::text), priv)`,
        [ENV_PLANE, t, TABLE_TYPES],
      );
      actual[t] = rows.map((r) => r.priv).sort();
      expected[t] = [...(TABLE_GRANTS[t] ?? [])].sort();
    }
    expect(actual).toEqual(expected);
  });

  it('every column privilege is the table grants’ columns plus registrations’ eight, and no more (:148, :152)', async () => {
    const { rows } = await su.query<{ t: string; col: string; priv: string }>(
      `SELECT c.relname AS t, a.attname AS col, priv
         FROM pg_class c
         JOIN pg_namespace n ON n.oid = c.relnamespace
         JOIN pg_attribute a ON a.attrelid = c.oid AND a.attnum > 0 AND NOT a.attisdropped
         CROSS JOIN unnest($2::text[]) AS priv
        WHERE n.nspname = 'public' AND c.relkind IN ('r', 'p', 'v', 'm', 'f')
          AND has_column_privilege($1, c.oid, a.attnum, priv)
        ORDER BY 1, 2, 3`,
      [ENV_PLANE, COLUMN_TYPES],
    );
    const actual = rows.map((r) => `${r.t}.${r.col}:${r.priv}`).sort();
    const { rows: columns } = await su.query<{ t: string; col: string }>(
      `SELECT c.relname AS t, a.attname AS col
         FROM pg_class c
         JOIN pg_namespace n ON n.oid = c.relnamespace
         JOIN pg_attribute a ON a.attrelid = c.oid AND a.attnum > 0 AND NOT a.attisdropped
        WHERE n.nspname = 'public' AND c.relkind IN ('r', 'p', 'v', 'm', 'f')`,
    );
    const expected = columns
      .flatMap(({ t, col }) =>
        COLUMN_TYPES.filter(
          (p) =>
            (TABLE_GRANTS[t] ?? []).includes(p) ||
            (t === 'registrations' && p === 'SELECT' && REGISTRATIONS_COLUMNS.includes(col)),
        ).map((p) => `${t}.${col}:${p}`),
      )
      .sort();
    expect(actual).toEqual(expected);
  });

  it('no privilege on any sequence in public (§5 grants none)', async () => {
    const { rows } = await su.query<{ s: string; priv: string }>(
      `SELECT c.relname AS s, priv
         FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
         CROSS JOIN unnest(ARRAY['USAGE', 'SELECT', 'UPDATE']) AS priv
        WHERE n.nspname = 'public' AND c.relkind = 'S'
          AND has_sequence_privilege($1, c.oid, priv)`,
      [ENV_PLANE],
    );
    expect(rows).toEqual([]);
  });

  it('no role but S5’s and S2’s gets anything on the trace tables at U6 (D-ID-TC-02, 03; D-ID-MC-02)', async () => {
    // Every role in pg_roles, skipping only the table's owner, superusers,
    // S5's role (RV116 step 3), and PostgreSQL's predefined pg_ roles, whose
    // data rights hold on every table by definition, not by grant (CG-TD-B5 A;
    // their one route to a login role is membership, checked below); PUBLIC as
    // well, which pg_roles does not list.
    const { rows } = await su.query<{ grantee: string; t: string; priv: string }>(
      `WITH t AS (
         SELECT c.oid, c.relname, c.relowner FROM pg_class c
           JOIN pg_namespace n ON n.oid = c.relnamespace
          WHERE n.nspname = 'public' AND c.relname = ANY($1::text[])
       ), r AS (
         SELECT oid, rolname FROM pg_roles
          WHERE NOT rolsuper AND rolname <> $2 AND rolname NOT LIKE 'pg\\_%'
       )
       SELECT r.rolname AS grantee, t.relname AS t, priv
         FROM t CROSS JOIN r CROSS JOIN unnest($3::text[]) AS priv
        WHERE r.oid <> t.relowner
          AND (has_table_privilege(r.oid, t.oid, priv)
               OR (priv IN ('SELECT', 'INSERT', 'UPDATE', 'REFERENCES')
                   AND has_any_column_privilege(r.oid, t.oid, priv)))
       UNION ALL
       SELECT 'PUBLIC', t.relname, priv
         FROM t CROSS JOIN unnest($3::text[]) AS priv
        WHERE has_table_privilege('public', t.oid, priv)
        ORDER BY 1, 2, 3`,
      [TRACE_TABLES, ENV_PLANE, TABLE_TYPES],
    );
    const { rows: present } = await su.query<{ relname: string }>(
      `SELECT relname FROM pg_class WHERE relname = ANY($1::text[]) ORDER BY 1`,
      [TRACE_TABLES],
    );
    expect(present.map((r) => r.relname)).toEqual(TRACE_TABLES);
    expect(rows.map((r) => `${r.grantee}:${r.t}:${r.priv}`)).toEqual([
      'soorma_env_app:trace_items:SELECT',
      'soorma_env_app:trace_pins:SELECT',
      'soorma_env_app:trace_pins:UPDATE',
      'soorma_env_app:trace_settings:INSERT',
      'soorma_env_app:trace_settings:SELECT',
    ]);
  });

  it('no role is a member of pg_read_all_data or pg_write_all_data (CG-TD-B5 A)', async () => {
    // Shown red against a control member before it was green (RV117 step 3).
    const { rows } = await su.query<{ member: string; role: string }>(
      `SELECT m.rolname AS member, g.rolname AS role
         FROM pg_auth_members a
         JOIN pg_roles g ON g.oid = a.roleid
         JOIN pg_roles m ON m.oid = a.member
        WHERE g.rolname IN ('pg_read_all_data', 'pg_write_all_data')
        ORDER BY 1, 2`,
    );
    expect(rows.map((r) => `${r.member}:${r.role}`)).toEqual([]);
  });

  it('the real statements S5 shares succeed as soorma_env_plane, and stand-ins on the trace tables', async () => {
    const agent = `a-${id()}`;
    await registered(agent);
    // Registry's agent facts (U5, as S4 reads them): the eight columns' reads.
    const facts = await agentFactsFromStore(planeStore).load(ENV, [agent]);
    expect([...facts.keys()]).toEqual([agent]);
    // Registry's sponsor for the record.
    expect(await sponsorForRecord(planeStore, ENV, agent)).toBe('h@example.com');
    // The revocation read, both granularities.
    expect(
      await directRevocationSource(planeStore).isRevoked({ environment: ENV, cid: id(), agent }),
    ).toBe('not_revoked');
    // P7's insert: a submitSpans record, the instance as actor, no chain (BR-TD-18).
    await recordAttribution(planeStore, {
      id: id(),
      recordedAt: T0,
      requestId: 'r1',
      environment: ENV,
      operation: 'submitSpans',
      actor: {
        kind: 'agent',
        registration: agent,
        instance: 'i-1',
        sponsor: 'h@example.com',
        credential: { kind: 'agentCredential', id: id() },
      },
    });
    const trace = hex(16);
    const span = hex(8);
    // Stand-in (CG-TD-B4 A): the identity rule's insert; G3's sql.ts is the real one.
    await plane.query(
      `INSERT INTO trace_identities (organization, project, environment, trace_id, span_id, recorded_at)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [...E, trace, span, T0],
    );
    // Stand-in (CG-TD-B4 A): the conflict read of a recorded identity.
    const ids = await plane.query(
      `SELECT recorded_at FROM trace_identities
        WHERE organization = $1 AND project = $2 AND environment = $3 AND trace_id = $4 AND span_id = $5`,
      [...E, trace, span],
    );
    expect(ids.rowCount).toBe(1);
    // Stand-in (CG-TD-B4 A): recording the item.
    await plane.query(itemInsert, itemParams(trace, span, agent));
    // Stand-in (CG-TD-B4 A): the read by recorded-at time.
    const read = await plane.query(
      `SELECT trace_id, span_id, logical_agent, item FROM trace_items
        WHERE organization = $1 AND project = $2 AND environment = $3 AND recorded_at >= $4
        ORDER BY recorded_at, trace_id, span_id`,
      [...E, T0],
    );
    expect(read.rows.map((r: { span_id: string }) => r.span_id)).toContain(span);
    // Stand-in (CG-TD-B4 A): the settings in effect; empty at U4, so the defaults apply.
    const settings = await plane.query(
      `SELECT sampling_threshold, capture_value FROM trace_settings
        WHERE organization = $1 AND project = $2 AND environment = $3 AND effective_from <= $4
        ORDER BY effective_from DESC LIMIT 1`,
      [...E, T0],
    );
    expect(settings.rows).toEqual([]);
  });

  it('TC-TD-030: rewriting, removing, writing settings, and reading what is not granted are refused; the record is unchanged', async () => {
    const trace = hex(16);
    const span = hex(8);
    await recorded(trace, span);
    const key = [...E, trace, span];
    const where =
      'organization = $1 AND project = $2 AND environment = $3 AND trace_id = $4 AND span_id = $5';
    const before = await owner.query(`SELECT * FROM trace_items WHERE ${where}`, key);
    // Step 1: update a column of the item.
    await denied(`UPDATE trace_items SET name = 'x' WHERE ${where}`, key);
    // Step 2: delete the item, then its identity.
    await denied(`DELETE FROM trace_items WHERE ${where}`, key);
    await denied(`DELETE FROM trace_identities WHERE ${where}`, key);
    await denied(`UPDATE trace_identities SET recorded_at = now() WHERE ${where}`, key);
    // Step 3: insert a settings row.
    await denied(
      `INSERT INTO trace_settings (organization, project, environment, effective_from,
         sampling_threshold, capture_value, set_by)
       VALUES ('o1', 'p1', 'e', now(), '0', 'keep_content', 'r')`,
    );
    // Step 4: read grants and agent credentials; and the rest §5 names (:165, :166).
    await denied('SELECT * FROM grants');
    await denied('SELECT * FROM agent_credentials');
    await denied('SELECT * FROM registration_secrets');
    await denied('SELECT * FROM schema_migrations');
    await denied('SELECT ceiling_snapshot FROM registrations');
    await denied('SELECT * FROM registrations');
    await denied('SELECT * FROM attribution_records');
    await denied('TRUNCATE trace_items');
    // Step 5: the item and its identity are unchanged.
    const after = await owner.query(`SELECT * FROM trace_items WHERE ${where}`, key);
    expect(after.rows).toEqual(before.rows);
    const identity = await owner.query(`SELECT * FROM trace_identities WHERE ${where}`, key);
    expect(identity.rowCount).toBe(1);
  });
});

describe('0007’s keys: one identity per (environment, trace, span), kept apart from the item (BR-TD-20, 34; L1 1a, 1e)', () => {
  const identityInsert = `INSERT INTO trace_identities (organization, project, environment, trace_id,
      span_id, recorded_at) VALUES ($1, $2, $3, $4, $5, $6)`;

  it('a second identity row for one (environment, trace, span) is refused by the key', async () => {
    const trace = hex(16);
    const span = hex(8);
    await plane.query(identityInsert, [...E, trace, span, T0]);
    await expect(plane.query(identityInsert, [...E, trace, span, T0])).rejects.toMatchObject({
      code: '23505',
      constraint: 'trace_identities_pkey',
    });
  });

  it('one trace identifier in E and E2 names two traces: both identities are recorded (L1 1a)', async () => {
    const trace = hex(16);
    const span = hex(8);
    await plane.query(identityInsert, [...E, trace, span, T0]);
    await plane.query(identityInsert, ['o1', 'p1', 'e2', trace, span, T0]);
  });

  it('an item with no identity row is refused by the foreign key', async () => {
    await expect(plane.query(itemInsert, itemParams(hex(16), hex(8), 'a'))).rejects.toMatchObject({
      code: '23503',
      constraint: 'trace_items_identity_fkey',
    });
  });

  it('an identity with no item is allowed: the seam for spent identities (row 1e)', async () => {
    const trace = hex(16);
    const span = hex(8);
    await plane.query(identityInsert, [...E, trace, span, T0]);
    const { rows } = await owner.query(
      `SELECT count(*)::int AS n FROM trace_items
        WHERE organization = $1 AND project = $2 AND environment = $3 AND trace_id = $4 AND span_id = $5`,
      [...E, trace, span],
    );
    expect(rows).toEqual([{ n: 0 }]);
  });

  it('a second item for one identity is refused by its key', async () => {
    const trace = hex(16);
    const span = hex(8);
    await plane.query(identityInsert, [...E, trace, span, T0]);
    await plane.query(itemInsert, itemParams(trace, span, 'a'));
    await expect(plane.query(itemInsert, itemParams(trace, span, 'b'))).rejects.toMatchObject({
      code: '23505',
      constraint: 'trace_items_pkey',
    });
  });

  it('a second settings row at one effective from is refused (RV116-Q1 A)', async () => {
    const record = id();
    await owner.query(
      `INSERT INTO attribution_records (id, recorded_at, organization, project, environment,
         operation, actor_kind) VALUES ($1, $2, 'o1', 'p1', 'e', 'setSettings', 'configuration')`,
      [record, T0],
    );
    const settingsInsert = `INSERT INTO trace_settings (organization, project, environment,
        effective_from, sampling_threshold, capture_value, set_by)
      VALUES ('o1', 'p1', 'e', $1, '0', 'keep_content', $2)`;
    await owner.query(settingsInsert, [T0, record]);
    await expect(owner.query(settingsInsert, [T0, record])).rejects.toMatchObject({
      code: '23505',
      constraint: 'trace_settings_pkey',
    });
  });
});

describe('0008: submitSpans is an envelope-free agent operation, closed both ways (BR-TD-18; Departures 1; L1 11; I4)', () => {
  const insert = `INSERT INTO attribution_records (id, recorded_at, request_id, organization, project,
      environment, operation, actor_kind, principal, credential_kind, credential_id, registration,
      instance, sponsor, chain, origin, rebroadening_load_bearing)
    VALUES ($1, $2, 'r1', 'o1', 'p1', 'e', $3, $4, $5, $6, 'c', $7, $8, $9, $10, $11, $12)`;
  const agentRow = (operation: string, envelope: boolean): unknown[] => [
    id(),
    T0,
    operation,
    'agent',
    null,
    'agentCredential',
    'a',
    'i-1',
    'h@example.com',
    envelope ? JSON.stringify([{ agent: 'a', instance: 'i-1' }]) : null,
    envelope ? JSON.stringify({ originMode: 'autonomous' }) : null,
    envelope ? false : null,
  ];
  const humanRow = (operation: string): unknown[] => [
    id(),
    T0,
    operation,
    'human',
    'h@example.com',
    'environmentCredential',
    null,
    null,
    null,
    null,
    null,
    null,
  ];
  const refusedBy = (constraint: string) => ({ code: '23514', constraint });

  it('TC-TD-001, 031 (store half): an agent submitSpans record with no chain is accepted', async () => {
    await owner.query(insert, agentRow('submitSpans', false));
  });

  it('with a chain, it is refused by 0004’s constraint, widened (single cause)', async () => {
    await expect(owner.query(insert, agentRow('submitSpans', true))).rejects.toMatchObject(
      refusedBy('attribution_envelope_free_operations'),
    );
  });

  it('by a human, it is refused by 0004’s constraint, widened (an agent’s operation)', async () => {
    await expect(owner.query(insert, humanRow('submitSpans'))).rejects.toMatchObject(
      refusedBy('attribution_envelope_free_operations'),
    );
  });

  it('publish with no chain is still refused, by 0005’s constraint alone', async () => {
    await expect(owner.query(insert, agentRow('publish', false))).rejects.toMatchObject(
      refusedBy('attribution_envelope_bearing_operations'),
    );
    await owner.query(insert, agentRow('publish', true));
  });

  it('exchangeBootstrap’s and renewAgentCredential’s rules are unchanged', async () => {
    for (const operation of ['exchangeBootstrap', 'renewAgentCredential']) {
      await owner.query(insert, agentRow(operation, false));
      await expect(owner.query(insert, agentRow(operation, true))).rejects.toMatchObject(
        refusedBy('attribution_envelope_free_operations'),
      );
    }
  });
});

describe('Infra §5 (:134 to :138): the stack’s files create soorma_env_plane, set its password, and admit it', () => {
  const local = join(import.meta.dirname, '../../../deploy/local');
  const read = (path: string): string => readFileSync(join(local, path), 'utf8');

  it('env-roles.sql creates it with the other roles’ attributes, CONNECT, and USAGE only', () => {
    const sql = read('db/env-roles.sql');
    expect(sql).toMatch(
      /CREATE ROLE soorma_env_plane\s+LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOREPLICATION NOBYPASSRLS;/,
    );
    expect(sql).toContain("GRANT CONNECT ON DATABASE %I TO soorma_env_plane'");
    expect(sql).toContain('GRANT USAGE ON SCHEMA public TO soorma_env_plane;');
    expect(sql).not.toMatch(/CREATE ON SCHEMA public TO soorma_env_plane/);
  });

  it('the init script sets its password from {env}-db-plane-password, read inside psql', () => {
    const init = read('db/init/10-soorma-env-roles.sh');
    expect(init).toContain('--set=plane_file="/run/secrets/$env-db-plane-password"');
    expect(init).toContain('\\set plane_password `cat :plane_file`');
    expect(init).toContain("ALTER ROLE soorma_env_plane PASSWORD :'plane_password';");
  });

  it('pg_hba admits it over TLS with SCRAM, to the environment store only', () => {
    const lines = read('db/env-pg_hba.conf')
      .split('\n')
      .filter((l) => l.startsWith('hostssl'));
    expect(lines).toHaveLength(2);
    for (const l of lines)
      expect(l).toMatch(/^hostssl\s+soorma_env\s+\S*soorma_env_plane\S*\s+\S+\s+scram-sha-256$/);
  });

  it('env.sh copies its password into db/, for the init script, and into plane-gateway/, for S5 (Infra §3)', () => {
    const script = read('secrets-init/env.sh').replace(/\\\n\s*/g, ' ');
    const lines = script.split('\n').filter((l) => l.includes('$env-db-plane-password'));
    // M2 U4 G5 (E-24; CG-TD-E13 A): S5's own copy, D-ID-TD-04.
    expect(lines.map((l) => l.split(' ')[1])).toEqual(['db', 'plane-gateway']);
  });
});
