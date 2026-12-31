// SPDX-License-Identifier: FSL-1.1-ALv2
//
// TC-AR-058, 060 (U5 NFR-AR-09, 10; NP-AR-09): an environment store's backup
// and restore, on the db-test server, through the server's own pg_dump and
// pg_restore (D-CG-AR-04: TEST_DATABASE_CONTAINER names its container, so the
// versions always match and the host needs no PostgreSQL client).
//
// A seeded store is dumped as the migrator, in custom format, to a temporary
// path; restored as the migrator into an EMPTY database; compared; then the
// migration runner must apply nothing, and the app role's privileges must be
// exactly as granted, so a dump that loses the GRANTs fails. Since M2 U4
// (E-21; Infra §11; CG-TD-F1 A), the seed and the comparison hold the trace
// tables, and S5's role's privileges are re-run against the restored store. The archive
// validity check (PGDMP, then a full read; D-CG-AR-20) is applied to the dump,
// and to two damaged copies. Both
// databases and the temporary path are removed whatever the outcome.
//
// The migrator's password reaches the tools only through a pgpass file
// written inside the container from stdin: never an argument or a variable.
import { execFileSync, spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import {
  closeSync,
  existsSync,
  mkdtempSync,
  openSync,
  readFileSync,
  rmSync,
  truncateSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type pg from 'pg';
import { describe, expect, it } from 'vitest';
import {
  ARCHIVE_MAGIC,
  checkArchive,
  FULL_READ,
  hasArchiveMagic,
} from '../../../deploy/local/scripts/backup-archive.ts';
import { migrate } from '../src/index.ts';
import { testEnvDatabase, type TestEnvDatabase } from './harness/database.ts';
import { ENV_MIGRATOR } from './harness/roles.ts';

function container(): string {
  const c = process.env.TEST_DATABASE_CONTAINER;
  if (!c)
    throw new Error(
      'TEST_DATABASE_CONTAINER is not set. `pnpm db:test` prints it beside TEST_DATABASE_URL; ' +
        "CI sets it to the service's container (D-CG-AR-04).",
    );
  return c;
}

/** A pgpass file inside the container, written from stdin, mode 0600; returns its path. */
function pgpass(c: string, password: string): string {
  const path = `/tmp/soorma-pgpass-${randomBytes(6).toString('hex')}`;
  const escaped = password.replace(/\\/g, '\\\\').replace(/:/g, '\\:');
  execFileSync(
    'docker',
    ['exec', '-i', '-u', 'postgres', c, 'sh', '-c', `umask 077; cat > ${path}`],
    {
      input: `127.0.0.1:5432:*:${ENV_MIGRATOR}:${escaped}\n`,
    },
  );
  return path;
}

const tool = (c: string, pass: string, args: string[]): string[] => [
  'exec',
  '-i',
  '-u',
  'postgres',
  '-e',
  `PGPASSFILE=${pass}`,
  c,
  ...args,
];

/** The full read in the container (D-CG-AR-20), the file on stdin: its exit code. */
const readArchive =
  (c: string) =>
  (path: string): Promise<number> =>
    Promise.resolve(
      spawnSync('docker', ['exec', '-i', '-u', 'postgres', c, ...FULL_READ], {
        input: readFileSync(path),
        stdio: ['pipe', 'ignore', 'ignore'],
      }).status ?? 1,
    );

/** The seeded trace and its two spans (E-21). */
const TRACE = '4bf92f3577b34da6a3ce929d0e0e4736';
const SPAN_A = '00f067aa0ba902b7';
const SPAN_B = '00f067aa0ba902b8';

async function seed(db: TestEnvDatabase): Promise<void> {
  const m = await db.migrator();
  try {
    const env = ['o1', 'p1', 'e'];
    await m.query(
      `INSERT INTO grants (id, organization, project, environment, principal, permissions,
         granted_by_kind, granted_by_principal, granted_by_credential, self_grant, granted_at)
       VALUES ('g1', $1, $2, $3, 'h@example.com', '{agent:register,event:publish}',
         'principal', 'h@example.com', 'c1', true, now())`,
      env,
    );
    await m.query(
      `INSERT INTO credentials (id, organization, project, environment, principal, issued_from,
         issued_at, expires_at, state)
       VALUES ('c1', $1, $2, $3, 'h@example.com', 's1', now(), now() + interval '15 minutes', 'live')`,
      env,
    );
    for (const [agent, standing] of [
      ['a', '{event:publish}'],
      ['b', '{}'],
    ])
      await m.query(
        `INSERT INTO registrations (organization, project, environment, agent, sponsor,
           ceiling_snapshot, standing_permissions, re_broadening_declaration, autonomy_declared,
           registered_at, state)
         VALUES ($1, $2, $3, $4, 'h@example.com', '{agent:register,event:publish}', $5, '{}',
           true, now(), 'registered')`,
        [...env, agent, standing],
      );
    for (const id of ['s1', 's2'])
      await m.query(
        `INSERT INTO registration_secrets (id, organization, project, environment, registration,
           issuer, digest, issued_at, state)
         VALUES ($4, $1, $2, $3, 'a', 'h@example.com', $5, now(), 'active')`,
        [...env, id, randomBytes(32)],
      );
    await m.query(
      `INSERT INTO attribution_records (id, recorded_at, request_id, organization, project,
         environment, operation, actor_kind, principal, credential_kind, credential_id,
         target_kind, target_id)
       VALUES ('r1', now(), 'q1', $1, $2, $3, 'registerAgent', 'human', 'h@example.com',
         'environmentCredential', 'c1', 'registration', 'a')`,
      env,
    );
    // M2 U4 (E-21; Infra §11): two identities, their two items, and one settings row
    // whose set-by is a configuration record.
    for (const span of [SPAN_A, SPAN_B]) {
      await m.query(
        `INSERT INTO trace_identities (organization, project, environment, trace_id, span_id,
           recorded_at)
         VALUES ($1, $2, $3, $4, $5, now())`,
        [...env, TRACE, span],
      );
      await m.query(
        `INSERT INTO trace_items (organization, project, environment, trace_id, span_id,
           parent_span_id, name, kind, start_time_unix_nano, end_time_unix_nano, status_code,
           recognised_kind, logical_agent, instance, item_class, content_state, recorded_at,
           span_contract_version, item)
         VALUES ($1, $2, $3, $4, $5, NULL, 'step', 1, 1, 2, 0, 'unrecognised', 'a', 'i-1',
           'asserted', 'captured', now(), '1', $6)`,
        [
          ...env,
          TRACE,
          span,
          JSON.stringify({ resource: {}, scope: {}, span: { traceId: TRACE, spanId: span } }),
        ],
      );
    }
    await m.query(
      `INSERT INTO attribution_records (id, recorded_at, organization, project, environment,
         operation, actor_kind)
       VALUES ('r2', now(), $1, $2, $3, 'setSettings', 'configuration')`,
      env,
    );
    await m.query(
      `INSERT INTO trace_settings (organization, project, environment, effective_from,
         sampling_threshold, capture_value, set_by)
       VALUES ($1, $2, $3, now(), '8', 'drop_content', 'r2')`,
      env,
    );
    // M2 U5 (Infra §2, §3; plan §3 T-6): a single-setting row (changed {capture})
    // and its record, and one held and one released pin.
    await m.query(
      `INSERT INTO attribution_records (id, recorded_at, request_id, organization, project,
         environment, operation, actor_kind, principal, credential_kind, credential_id)
       VALUES ('r3', now(), 'q3', $1, $2, $3, 'setTraceSettings', 'human', 'h@example.com',
         'environmentCredential', 'c1')`,
      env,
    );
    await m.query(
      `INSERT INTO trace_settings (organization, project, environment, effective_from,
         sampling_threshold, capture_value, set_by, changed)
       VALUES ($1, $2, $3, now() + interval '1 second', '8', 'keep_content', 'r3', '{capture}')`,
      env,
    );
    await m.query(
      `INSERT INTO trace_pins (id, organization, project, environment, trace_id, span_id,
         citing_plane, citing_id, pinned_at, released_at)
       VALUES ('pin1', $1, $2, $3, $4, $5, 'memory', 'm1', now(), NULL),
              ('pin2', $1, $2, $3, $4, $6, 'eval', 'v1', now(), now() + interval '1 second')`,
      [...env, TRACE, SPAN_A, SPAN_B],
    );
    // M2 U6 (Infra §2; plan §3 T-6): a domain; two records, each cited, proposed
    // and settled, one approved and one rejected with release_pending; and their
    // two approval records. Written as the owner, by SQL (MC-G2-Q1), in the order
    // openCandidacy and the acts write them (BR-MC-21, 22, 41).
    await m.query(
      `INSERT INTO attribution_records (id, recorded_at, request_id, organization, project,
         environment, operation, actor_kind, principal, credential_kind, credential_id)
       VALUES ('r4', now(), 'q4', $1, $2, $3, 'registerDomain', 'human', 'h@example.com',
         'environmentCredential', 'c1'),
              ('r5', now(), 'q5', $1, $2, $3, 'approveCandidate', 'human', 'h@example.com',
         'environmentCredential', 'c1')`,
      env,
    );
    await m.query(
      `INSERT INTO knowledge_domains (organization, project, environment, name, state,
         registered_by, attribution_ref, registered_at)
       VALUES ($1, $2, $3, 'tax', 'active', 'h@example.com', 'r4', now())`,
      env,
    );
    for (const [record, span, candidacy] of [
      ['m1', SPAN_A, 'cd1'],
      ['m2', SPAN_B, 'cd2'],
    ]) {
      await m.query(
        `INSERT INTO memory_records (organization, project, environment, id, tier, provenance,
           scope, approval_state, content, writer_registration, writer_instance,
           attribution_ref, created_at)
         VALUES ($1, $2, $3, $4, 'episodic', 'agent-written', 'agent', 'none',
           'placeholder record content', 'a', 'i-1', 'r1', now())`,
        [...env, record],
      );
      await m.query(
        `INSERT INTO memory_citations (organization, project, environment, record, trace_id,
           span_id, accepted_at)
         VALUES ($1, $2, $3, $4, $5, $6, now())`,
        [...env, record, TRACE, span],
      );
      await m.query(
        `INSERT INTO memory_candidacies (organization, project, environment, id, record, domain,
           proposal_attribution_ref, proposed_at, outcome)
         VALUES ($1, $2, $3, $4, $5, 'tax', 'r1', now(), 'open')`,
        [...env, candidacy, record],
      );
      await m.query(
        `UPDATE memory_records SET approval_state = 'candidate', domain = 'tax',
           current_candidacy = $5
          WHERE organization = $1 AND project = $2 AND environment = $3 AND id = $4`,
        [...env, record, candidacy],
      );
    }
    await m.query(
      `UPDATE memory_records SET approval_state = 'approved', tier = 'semantic',
         scope = 'environment'
        WHERE organization = $1 AND project = $2 AND environment = $3 AND id = 'm1'`,
      env,
    );
    await m.query(
      `UPDATE memory_candidacies SET outcome = 'approved', settled_at = now()
        WHERE organization = $1 AND project = $2 AND environment = $3 AND id = 'cd1'`,
      env,
    );
    await m.query(
      `UPDATE memory_records SET approval_state = 'none', domain = NULL,
         current_candidacy = NULL
        WHERE organization = $1 AND project = $2 AND environment = $3 AND id = 'm2'`,
      env,
    );
    await m.query(
      `UPDATE memory_candidacies SET outcome = 'rejected', settled_at = now(),
         reject_reason = 'placeholder reason', release_pending = true
        WHERE organization = $1 AND project = $2 AND environment = $3 AND id = 'cd2'`,
      env,
    );
    await m.query(
      `INSERT INTO approval_records (organization, project, environment, id, record, candidacy,
         outcome, domain, approver, grant_provenance, decided_by, recorded_at, attribution_ref)
       VALUES ($1, $2, $3, 'ar1', 'm1', 'cd1', 'approved', 'tax', 'h@example.com', $4,
         'core.single-actor.v1', now(), 'r5'),
              ($1, $2, $3, 'ar2', 'm2', 'cd2', 'rejected', 'tax', 'h@example.com', $4,
         'core.single-actor.v1', now(), 'r5')`,
      [
        ...env,
        JSON.stringify([{ grant: 'g1', grantedBy: { kind: 'principal' }, selfGrant: true }]),
      ],
    );
  } finally {
    await m.end();
  }
}

const TABLES: Record<string, string> = {
  grants: 'id',
  credentials: 'id',
  registrations: 'agent',
  registration_secrets: 'id',
  attribution_records: 'id',
  schema_migrations: '1',
  // M2 U4 (E-21): the trace tables.
  trace_identities: 'trace_id, span_id',
  trace_items: 'trace_id, span_id',
  trace_settings: 'effective_from',
  // M2 U5 (Infra §3): the pin table.
  trace_pins: 'id',
  // M2 U6 (Infra §2; plan §3 T-6): the five memory tables.
  knowledge_domains: 'name',
  memory_records: 'id',
  memory_citations: 'record, trace_id, span_id',
  memory_candidacies: 'id',
  approval_records: 'id',
};

async function contents(client: pg.Client): Promise<Record<string, unknown[]>> {
  const out: Record<string, unknown[]> = {};
  for (const [table, order] of Object.entries(TABLES))
    out[table] = (await client.query(`SELECT * FROM ${table} ORDER BY ${order}`)).rows;
  return out;
}

/** TC-EHA-080's and TC-AR-027's privilege checks, against any store. */
async function checkPrivileges(app: pg.Client): Promise<void> {
  const denied = [
    `UPDATE credentials SET principal = 'x'`,
    `DELETE FROM credentials`,
    `UPDATE grants SET principal = 'x'`,
    `DELETE FROM grants`,
    `UPDATE attribution_records SET operation = 'x'`,
    `DELETE FROM attribution_records`,
    `SELECT 1 FROM schema_migrations`,
    `UPDATE registrations SET sponsor = 'x'`,
    `DELETE FROM registrations`,
    `UPDATE registration_secrets SET issuer = 'x'`,
    `DELETE FROM registration_secrets`,
    // M2 U5 (Infra §4; D-ID-TC-02, 03): no UPDATE or DELETE on S2's two trace
    // tables; on the pin table, since M2 U6, only SELECT and UPDATE (released_at).
    `UPDATE trace_settings SET capture_value = 'x'`,
    `DELETE FROM trace_settings`,
    `UPDATE trace_items SET name = 'x'`,
    `DELETE FROM trace_items`,
    `INSERT INTO trace_pins (id) VALUES ('x')`,
    `UPDATE trace_pins SET citing_id = 'x'`,
    `DELETE FROM trace_pins`,
    `TRUNCATE trace_pins`,
    // M2 U6 (Infra §4; D-ID-MC-02; BR-MC-50 as amended): no INSERT on records,
    // citations or candidacies; no UPDATE outside the listed columns; no DELETE
    // or TRUNCATE on any of the five.
    `INSERT INTO memory_records (id) VALUES ('x')`,
    `INSERT INTO memory_citations (record) VALUES ('x')`,
    `INSERT INTO memory_candidacies (id) VALUES ('x')`,
    `UPDATE knowledge_domains SET name = 'x'`,
    `UPDATE approval_records SET outcome = 'x'`,
    `UPDATE memory_records SET content = 'x'`,
    `UPDATE memory_citations SET record = 'x'`,
    `UPDATE memory_candidacies SET record = 'x'`,
    ...['knowledge_domains', 'memory_records', 'memory_citations']
      .concat(['memory_candidacies', 'approval_records'])
      .flatMap((t) => [`DELETE FROM ${t}`, `TRUNCATE ${t}`]),
  ];
  for (const statement of denied)
    await expect(app.query(statement), statement).rejects.toMatchObject({ code: '42501' });
  for (const table of ['credentials', 'grants', 'attribution_records', 'registrations'])
    await app.query(`SELECT count(*) FROM ${table}`);
  await app.query(`SELECT count(*) FROM registration_secrets`);
  await app.query(`UPDATE credentials SET state = 'live' WHERE id = 'none'`);
  // M2 U5 (Infra §4): S2's SELECT and INSERT on trace_settings and SELECT on
  // trace_items succeed (the insert a stand-in, writing no row).
  await app.query(`SELECT count(*) FROM trace_settings`);
  await app.query(`SELECT count(*) FROM trace_items`);
  await app.query('INSERT INTO trace_settings SELECT * FROM trace_settings WHERE false');
  // M2 U6 (Infra §4): S2's grants succeed (the writes stand-ins, changing no row).
  for (const table of [
    'knowledge_domains',
    'memory_records',
    'memory_citations',
    'memory_candidacies',
    'approval_records',
    'trace_pins',
  ])
    await app.query(`SELECT count(*) FROM ${table}`);
  await app.query('INSERT INTO knowledge_domains SELECT * FROM knowledge_domains WHERE false');
  await app.query('INSERT INTO approval_records SELECT * FROM approval_records WHERE false');
  await app.query(
    `UPDATE memory_records SET approval_state = approval_state, tier = tier, scope = scope,
       session_id = session_id, domain = domain, current_candidacy = current_candidacy
      WHERE false`,
  );
  await app.query(
    `UPDATE memory_candidacies SET outcome = outcome, settled_at = settled_at,
       reject_reason = reject_reason, release_pending = release_pending WHERE false`,
  );
  await app.query('UPDATE trace_pins SET released_at = released_at WHERE false');
}

/**
 * M2 U4 (E-21; Infra §5, §11; TC-TD-030): S5's role's privileges, against any
 * store. Its reads and writes succeed (without changing a row), and reads the
 * seeded items; rewriting, removing, writing settings, and reading what is not
 * granted are refused.
 */
async function checkPlanePrivileges(plane: pg.Client, trace: string): Promise<void> {
  const denied = [
    `UPDATE trace_items SET name = 'x'`,
    `DELETE FROM trace_items`,
    `DELETE FROM trace_identities`,
    `UPDATE trace_identities SET recorded_at = now()`,
    `INSERT INTO trace_settings (organization, project, environment, effective_from,
       sampling_threshold, capture_value, set_by)
     VALUES ('o1', 'p1', 'e', now(), '0', 'keep_content', 'r')`,
    `SELECT * FROM grants`,
    `SELECT * FROM agent_credentials`,
    `SELECT * FROM registration_secrets`,
    `SELECT * FROM schema_migrations`,
    `SELECT ceiling_snapshot FROM registrations`,
    `SELECT * FROM attribution_records`,
    `TRUNCATE trace_items`,
  ];
  for (const statement of denied)
    await expect(plane.query(statement), statement).rejects.toMatchObject({ code: '42501' });
  for (const table of [
    'trace_identities',
    'trace_items',
    'trace_settings',
    'credential_revocations',
    'agent_revocations',
  ])
    await plane.query(`SELECT count(*) FROM ${table}`);
  await plane.query(
    `SELECT organization, project, environment, agent, autonomy_declared,
       re_broadening_declaration, standing_permissions, sponsor FROM registrations`,
  );
  await plane.query('INSERT INTO trace_identities SELECT * FROM trace_identities WHERE false');
  await plane.query('INSERT INTO trace_items SELECT * FROM trace_items WHERE false');
  const insert = await plane.query(
    "SELECT has_table_privilege(current_user, 'attribution_records', 'INSERT') AS ok",
  );
  expect(insert.rows).toEqual([{ ok: true }]);
  // S5's read: the seeded items, by trace, in the restored store.
  const items = await plane.query(
    `SELECT span_id FROM trace_items WHERE organization = 'o1' AND project = 'p1'
       AND environment = 'e' AND trace_id = $1 ORDER BY recorded_at, trace_id, span_id`,
    [trace],
  );
  expect(items.rows.map((r: { span_id: string }) => r.span_id)).toEqual([SPAN_A, SPAN_B]);
}

describe('TC-AR-058, 060: an environment store survives a backup and restore', () => {
  it('restored into an empty database: equal rows, no migration to apply, the grants kept; the archive checked', async () => {
    const c = container();
    const dir = mkdtempSync(join(tmpdir(), 'soorma-restore-'));
    const file = join(dir, 'e.dump');
    let a: TestEnvDatabase | undefined;
    let b: TestEnvDatabase | undefined;
    let pass: string | undefined;
    try {
      a = await testEnvDatabase();
      await seed(a);
      b = await testEnvDatabase({ empty: true });
      pass = pgpass(c, a.info.migratorPassword);

      // Dump A, as the migrator, custom format, stdout to the file.
      const fd = openSync(file, 'wx', 0o600);
      try {
        execFileSync(
          'docker',
          tool(c, pass, [
            'pg_dump',
            '--format=custom',
            '--no-password',
            '-h',
            '127.0.0.1',
            '-U',
            ENV_MIGRATOR,
            '-d',
            a.name,
          ]),
          { stdio: ['ignore', fd, 'pipe'] },
        );
      } finally {
        closeSync(fd);
      }

      // TC-AR-060: the archive validity check passes on the dump.
      expect(hasArchiveMagic(file)).toBe(true);
      expect(await checkArchive(file, readArchive(c))).toEqual({ ok: true });
      // ...and fails on two damaged copies: diagnostics in the stream, a truncation.
      const prepended = join(dir, 'prepended.dump');
      writeFileSync(
        prepended,
        Buffer.concat([Buffer.from('pg_dump: notice\n'), readFileSync(file)]),
      );
      expect(await checkArchive(prepended, readArchive(c))).toEqual({ ok: false, reason: 'magic' });
      const truncated = join(dir, 'truncated.dump');
      writeFileSync(truncated, readFileSync(file));
      truncateSync(truncated, readFileSync(file).length - 1);
      expect(readFileSync(truncated).subarray(0, 5).equals(ARCHIVE_MAGIC)).toBe(true);
      expect(await checkArchive(truncated, readArchive(c))).toEqual({ ok: false, reason: 'read' });

      // Restore into B, which is empty, as the migrator, in one transaction.
      const restored = spawnSync(
        'docker',
        tool(c, pass, [
          'pg_restore',
          '--exit-on-error',
          '--single-transaction',
          '--no-password',
          '-h',
          '127.0.0.1',
          '-U',
          ENV_MIGRATOR,
          '-d',
          b.name,
        ]),
        { input: readFileSync(file), stdio: ['pipe', 'pipe', 'pipe'] },
      );
      expect(restored.status, restored.stderr.toString()).toBe(0);

      // Equal rows, table by table.
      const sa = await a.superuser();
      const sb = await b.superuser();
      try {
        // M2 U4 (E-21): the seed holds two identities, their two items, and one settings row;
        // M2 U5 (plan §3 T-6): a second settings row, and two pins;
        // M2 U6 (plan §3 T-6): a domain, two records, their citations,
        // candidacies and approval records.
        const seeded = await contents(sa);
        expect(
          [
            seeded.trace_identities,
            seeded.trace_items,
            seeded.trace_settings,
            seeded.trace_pins,
            seeded.knowledge_domains,
            seeded.memory_records,
            seeded.memory_citations,
            seeded.memory_candidacies,
            seeded.approval_records,
          ].map((t) => t?.length),
        ).toEqual([2, 2, 2, 2, 1, 2, 2, 2, 2]);
        expect(await contents(sb)).toEqual(await contents(sa));
      } finally {
        await sa.end();
        await sb.end();
      }

      // The migration runner applies nothing: the restored checksums match.
      const mb = await b.migrator();
      try {
        expect(await migrate(mb)).toEqual([]);
      } finally {
        await mb.end();
      }

      // The app role's privileges are exactly as granted.
      const app = await b.app();
      try {
        await checkPrivileges(app);
      } finally {
        await app.end();
      }

      // M2 U4 (E-21): S5's role's privileges, re-run against the restored store.
      const plane = await b.plane();
      try {
        await checkPlanePrivileges(plane, TRACE);
      } finally {
        await plane.end();
      }
    } finally {
      if (pass)
        spawnSync('docker', ['exec', '-u', 'postgres', c, 'rm', '-f', pass], { stdio: 'ignore' });
      await a?.drop();
      await b?.drop();
      rmSync(dir, { recursive: true, force: true });
      expect(existsSync(dir)).toBe(false);
    }
  });
});
