// SPDX-License-Identifier: FSL-1.1-ALv2
//
// Migration 0010 (M2 U6 memory-control; Infrastructure Design §2 to §4): U6's
// five tables, their keys, foreign keys, CHECKs and indexes, and S2's grants,
// the store half of TC-MC-021. The expected columns, constraints and privileges
// are written from domain-entities §1 and Infra §2 to §4
// (construction/memory-control/), never from 0010's text; each refusal is
// checked by its constraint's name or its error code. Rows are written as the
// store's owner, by SQL: the store's own constraints are what this file proves
// (MC-G2-Q1). S2's memory statements are G4's (packages/memory), so this file
// runs stand-ins for them, each marked, as U5's trace-control.test.ts did.
import { randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type pg from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { ENV_MIGRATIONS_DIR } from '../src/index.ts';
import { testEnvDatabase, type TestEnvDatabase } from './harness/database.ts';

const E = ['o1', 'p1', 'e'] as const;
const E2 = ['o1', 'p1', 'e2'] as const;
type Env = readonly string[];
const hex = (bytes: number): string => randomBytes(bytes).toString('hex');
const id = (prefix: string): string => `${prefix}-${hex(6)}`;

const MEMORY_TABLES = [
  'approval_records',
  'knowledge_domains',
  'memory_candidacies',
  'memory_citations',
  'memory_records',
];

let db: TestEnvDatabase;
let owner: pg.Client;
let app: pg.Client;
let plane: pg.Client;
let su: pg.Client;

/** A human's attribution record in `env`, as S2 writes one. */
async function attribution(env: Env = E, client: pg.Client = owner): Promise<string> {
  const ref = id('r');
  await client.query(
    `INSERT INTO attribution_records (id, recorded_at, organization, project, environment,
       operation, actor_kind, principal, credential_kind, credential_id)
     VALUES ($1, now(), $2, $3, $4, 'registerDomain', 'human', 'h@example.com',
       'environmentCredential', 'c1')`,
    [ref, ...env],
  );
  return ref;
}

/** A row's columns, with SQL defaults: each insert below names every column it sets. */
type Row = Record<string, unknown>;
async function insert(table: string, row: Row, client: pg.Client = owner): Promise<void> {
  const columns = Object.keys(row);
  await client.query(
    `INSERT INTO ${table} (${columns.join(', ')})
     VALUES (${columns.map((_, i) => `$${i + 1}`).join(', ')})`,
    Object.values(row),
  );
}
const triple = (env: Env): Row => ({ organization: env[0], project: env[1], environment: env[2] });

async function domainRow(extra: Row = {}, env: Env = E): Promise<string> {
  const name = (extra.name as string | undefined) ?? `d${hex(4)}`;
  await insert('knowledge_domains', {
    ...triple(env),
    name,
    state: 'active',
    registered_by: 'h@example.com',
    attribution_ref: await attribution(env),
    registered_at: new Date(),
    ...extra,
  });
  return name;
}

/** An agent-written working record in `env`, approval state none, unless `extra` says otherwise. */
async function recordRow(extra: Row = {}, env: Env = E): Promise<string> {
  const ref = (extra.id as string | undefined) ?? id('m');
  await insert('memory_records', {
    ...triple(env),
    id: ref,
    tier: 'working',
    provenance: 'agent-written',
    scope: 'agent',
    session_id: null,
    approval_state: 'none',
    domain: null,
    content: 'placeholder record content',
    content_removed_at: null,
    writer_registration: 'a',
    writer_instance: 'i-1',
    writer_principal: null,
    attribution_ref: await attribution(env),
    created_at: new Date(),
    current_candidacy: null,
    ...extra,
  });
  return ref;
}

async function candidacyRow(record: string, domain: string, extra: Row = {}, env: Env = E) {
  const ref = (extra.id as string | undefined) ?? id('c');
  await insert('memory_candidacies', {
    ...triple(env),
    id: ref,
    record,
    domain,
    proposal_attribution_ref: await attribution(env),
    proposed_at: new Date(),
    outcome: 'open',
    settled_at: null,
    reject_reason: null,
    ...extra,
  });
  return ref;
}

/** A record made a candidate in `domain` through an open candidacy, as openCandidacy leaves it. */
async function candidate(domain: string, env: Env = E): Promise<{ record: string; c: string }> {
  const record = await recordRow({ tier: 'episodic' }, env);
  const c = await candidacyRow(record, domain, {}, env);
  await owner.query(
    `UPDATE memory_records SET approval_state = 'candidate', domain = $5, current_candidacy = $6
      WHERE organization = $1 AND project = $2 AND environment = $3 AND id = $4`,
    [...env, record, domain, c],
  );
  return { record, c };
}

const provenance = JSON.stringify([
  {
    grant: 'g-1',
    grantedBy: { kind: 'configuration' },
    grantedAt: '2026-12-30T11:00:00.000Z',
    selfGrant: false,
  },
]);
async function approvalRow(record: string, c: string | null, domain: string, extra: Row = {}) {
  await insert('approval_records', {
    ...triple(E),
    id: id('ar'),
    record,
    candidacy: c,
    outcome: 'approved',
    domain,
    approver: 'h@example.com',
    grant_provenance: provenance,
    decided_by: 'core.single-actor.v1',
    recorded_at: new Date(),
    attribution_ref: await attribution(),
    ...extra,
  });
}

const refusedBy = (code: string, constraint: string) => ({ code, constraint });

let TAX: string;
beforeAll(async () => {
  db = await testEnvDatabase();
  su = await db.superuser();
  owner = await db.migrator();
  app = await db.app();
  plane = await db.plane();
  TAX = await domainRow({ name: 'tax' });
  await domainRow({ name: 'tax' }, E2);
});
afterAll(async () => {
  await Promise.all([su?.end(), owner?.end(), app?.end(), plane?.end()]);
  await db?.drop();
});

describe('the five tables and their keys (Infra §2; domain-entities §1)', () => {
  it('each table exists, with domain-entities §1’s columns', async () => {
    const { rows } = await su.query<{ table_name: string; columns: string[] }>(
      `SELECT table_name, array_agg(column_name::text ORDER BY column_name COLLATE "C") AS columns
         FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = ANY($1::text[])
        GROUP BY table_name ORDER BY table_name`,
      [MEMORY_TABLES],
    );
    const t = ['organization', 'project', 'environment'];
    const columns = (...names: string[]) => [...t, ...names].sort();
    expect(Object.fromEntries(rows.map((r) => [r.table_name, r.columns]))).toEqual({
      approval_records: columns(
        ...['id', 'record', 'candidacy', 'outcome', 'domain', 'approver'],
        ...['grant_provenance', 'decided_by', 'recorded_at', 'attribution_ref'],
      ),
      knowledge_domains: columns(
        ...['name', 'state', 'registered_by', 'attribution_ref', 'registered_at'],
      ),
      memory_candidacies: columns(
        ...['id', 'record', 'domain', 'proposal_attribution_ref', 'proposed_at'],
        ...['outcome', 'settled_at', 'reject_reason', 'release_pending'],
      ),
      memory_citations: columns('record', 'trace_id', 'span_id', 'accepted_at'),
      memory_records: columns(
        ...['id', 'tier', 'provenance', 'scope', 'session_id', 'approval_state', 'domain'],
        ...['content', 'content_removed_at', 'writer_registration', 'writer_instance'],
        ...['writer_principal', 'attribution_ref', 'created_at', 'current_candidacy'],
      ),
    });
  });

  it('each key is the triple and the identifier (the name for a domain), with no default and so no sequence', async () => {
    const { rows } = await su.query<{ table: string; key: string[] }>(
      `SELECT c.conrelid::regclass::text AS table,
              array_agg(a.attname::text ORDER BY k.ord) AS key
         FROM pg_constraint c
         CROSS JOIN LATERAL unnest(c.conkey) WITH ORDINALITY AS k(attnum, ord)
         JOIN pg_attribute a ON a.attrelid = c.conrelid AND a.attnum = k.attnum
        WHERE c.contype = 'p' AND c.conrelid::regclass::text = ANY($1::text[])
        GROUP BY c.conrelid ORDER BY 1`,
      [MEMORY_TABLES],
    );
    const t = ['organization', 'project', 'environment'];
    expect(Object.fromEntries(rows.map((r) => [r.table, r.key]))).toEqual({
      approval_records: [...t, 'id'],
      knowledge_domains: [...t, 'name'],
      memory_candidacies: [...t, 'id'],
      memory_citations: [...t, 'record', 'trace_id', 'span_id'],
      memory_records: [...t, 'id'],
    });
    const { rows: defaults } = await su.query(
      `SELECT table_name, column_name FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = ANY($1::text[])
          AND column_default IS NOT NULL ORDER BY 1, 2`,
      [MEMORY_TABLES],
    );
    // release_pending's default is the only one (domain-entities §1.4).
    expect(defaults).toEqual([
      { table_name: 'memory_candidacies', column_name: 'release_pending' },
    ]);
  });

  it('a second row with the same key is refused by each table’s key', async () => {
    await expect(domainRow({ name: 'tax' })).rejects.toMatchObject(
      refusedBy('23505', 'knowledge_domains_pkey'),
    );
    const m = await recordRow();
    await expect(recordRow({ id: m })).rejects.toMatchObject(
      refusedBy('23505', 'memory_records_pkey'),
    );
  });
});

describe('knowledge_domains: the name and the state (Infra §2; BR-MC-01, 03)', () => {
  it('a DomainName of 1 to 64 characters is accepted; anything else refused by knowledge_domains_name', async () => {
    await domainRow({ name: 'a' });
    await domainRow({ name: `l${'x'.repeat(63)}` });
    for (const name of ['', 'Tax', '9tax', 'tax!', `l${'x'.repeat(64)}`])
      await expect(domainRow({ name }), JSON.stringify(name)).rejects.toMatchObject(
        refusedBy('23514', 'knowledge_domains_name'),
      );
  });

  it('state is active or retired (knowledge_domains_state)', async () => {
    await domainRow({ state: 'retired' });
    await expect(domainRow({ state: 'paused' })).rejects.toMatchObject(
      refusedBy('23514', 'knowledge_domains_state'),
    );
  });

  it('the attribution reference is an attribution record (knowledge_domains_attribution_fkey)', async () => {
    await expect(domainRow({ attribution_ref: 'r-none' })).rejects.toMatchObject(
      refusedBy('23503', 'knowledge_domains_attribution_fkey'),
    );
  });
});

describe('memory_records: R1 to R8 (domain-entities §1.2)', () => {
  it('the shapes M2 writes are accepted: working, episodic in a session, a candidate, an approved record', async () => {
    await recordRow();
    await recordRow({ tier: 'episodic', scope: 'session', session_id: 's-1' });
    const { record, c } = await candidate(TAX);
    await owner.query(
      `UPDATE memory_records SET approval_state = 'approved', tier = 'semantic',
         scope = 'environment', session_id = NULL
        WHERE organization = $1 AND project = $2 AND environment = $3 AND id = $4`,
      [...E, record],
    );
    expect(c).toBeTruthy();
  });

  it('the shapes M2 writes nothing of are admitted: human-curated approved, deprecated, content removed', async () => {
    await recordRow({
      provenance: 'human-curated',
      tier: 'procedural',
      scope: 'environment',
      approval_state: 'approved',
      domain: TAX,
      writer_registration: null,
      writer_instance: null,
      writer_principal: 'h@example.com',
    });
    await recordRow({ approval_state: 'deprecated', tier: 'semantic', scope: 'environment' });
    await recordRow({ content: null, content_removed_at: new Date() });
  });

  // A deprecated record carries no tier or scope rule (R2 to R5), so each row
  // below breaks R1 alone: Postgres checks a row's CHECKs in name order.
  const deprecated = { approval_state: 'deprecated', tier: 'semantic', scope: 'environment' };
  it.each([
    ['tier', { ...deprecated, tier: 'long_term' }, 'memory_records_tier'],
    ['provenance', { provenance: 'imported' }, 'memory_records_provenance'],
    ['scope', { ...deprecated, scope: 'organization' }, 'memory_records_scope'],
    ['approval_state', { approval_state: 'pending' }, 'memory_records_approval_state'],
  ] as const)('R1: %s outside its values is refused by its CHECK', async (_c, extra, name) => {
    await expect(recordRow(extra)).rejects.toMatchObject(refusedBy('23514', name));
  });

  it('R2: an agent-written record not approved is working or episodic, session- or agent-scoped (memory_records_agent_written_unapproved)', async () => {
    for (const extra of [
      { tier: 'semantic' },
      { tier: 'procedural' },
      { scope: 'environment' },
    ] as Row[])
      await expect(recordRow(extra), JSON.stringify(extra)).rejects.toMatchObject(
        refusedBy('23514', 'memory_records_agent_written_unapproved'),
      );
  });

  it('R3: an approved record is semantic or procedural, environment-scoped, with its domain, and an agent-written one its candidacy (memory_records_approved)', async () => {
    const approved = {
      approval_state: 'approved',
      tier: 'semantic',
      scope: 'environment',
      domain: TAX,
    };
    for (const extra of [
      { ...approved, tier: 'episodic' },
      { ...approved, scope: 'agent' },
      { ...approved, domain: null },
      approved,
    ] as Row[])
      await expect(recordRow(extra), JSON.stringify(extra)).rejects.toMatchObject(
        refusedBy('23514', 'memory_records_approved'),
      );
  });

  it('R4: a candidate is episodic, with its domain and its candidacy (memory_records_candidate)', async () => {
    for (const extra of [
      { approval_state: 'candidate', tier: 'episodic', domain: TAX },
      { approval_state: 'candidate', tier: 'working', domain: TAX, current_candidacy: 'c-x' },
      { approval_state: 'candidate', tier: 'episodic', current_candidacy: 'c-x' },
    ] as Row[])
      await expect(recordRow(extra), JSON.stringify(extra)).rejects.toMatchObject(
        refusedBy('23514', 'memory_records_candidate'),
      );
  });

  it('R5: a record with approval state none has no domain and no candidacy (memory_records_none)', async () => {
    for (const extra of [{ domain: TAX }, { current_candidacy: 'c-x' }] as Row[])
      await expect(recordRow(extra), JSON.stringify(extra)).rejects.toMatchObject(
        refusedBy('23514', 'memory_records_none'),
      );
  });

  it('R6: session scope exactly when a session is named (memory_records_session)', async () => {
    for (const extra of [
      { tier: 'episodic', scope: 'session' },
      { scope: 'agent', session_id: 's-1' },
    ] as Row[])
      await expect(recordRow(extra), JSON.stringify(extra)).rejects.toMatchObject(
        refusedBy('23514', 'memory_records_session'),
      );
  });

  it('R7: the writer columns follow the provenance; a curated record is semantic or procedural and environment-scoped (memory_records_writer)', async () => {
    const curated = {
      provenance: 'human-curated',
      tier: 'semantic',
      scope: 'environment',
      approval_state: 'approved',
      domain: TAX,
      writer_registration: null,
      writer_instance: null,
      writer_principal: 'h@example.com',
    };
    for (const extra of [
      { writer_instance: null },
      { writer_registration: null },
      { writer_principal: 'h@example.com' },
      { ...curated, writer_principal: null },
      { ...curated, writer_instance: 'i-1' },
    ] as Row[])
      await expect(recordRow(extra), JSON.stringify(extra)).rejects.toMatchObject(
        refusedBy('23514', 'memory_records_writer'),
      );
  });

  it('R8: content is null only once removed (memory_records_content)', async () => {
    await expect(recordRow({ content: null })).rejects.toMatchObject(
      refusedBy('23514', 'memory_records_content'),
    );
  });

  it('the attribution reference is an attribution record (memory_records_attribution_fkey)', async () => {
    await expect(recordRow({ attribution_ref: 'r-none' })).rejects.toMatchObject(
      refusedBy('23503', 'memory_records_attribution_fkey'),
    );
  });

  it('I1: the current candidacy is one in the record’s own environment (memory_records_current_candidacy_fkey)', async () => {
    const e2 = await candidate('tax', E2);
    await expect(
      recordRow({
        approval_state: 'candidate',
        tier: 'episodic',
        domain: TAX,
        current_candidacy: e2.c,
      }),
    ).rejects.toMatchObject(refusedBy('23503', 'memory_records_current_candidacy_fkey'));
  });
});

describe('memory_citations (domain-entities §1.3)', () => {
  const citation = (record: string, extra: Row = {}, env: Env = E) =>
    insert('memory_citations', {
      ...triple(env),
      record,
      trace_id: hex(16),
      span_id: hex(8),
      accepted_at: new Date(),
      ...extra,
    });

  it('a citation of a record is accepted, with no recorded span needed (no foreign key to trace_items)', async () => {
    await citation(await recordRow({ tier: 'episodic' }));
  });

  it('I1: a citation of another environment’s record, or of none, is refused (memory_citations_record_fkey)', async () => {
    const e2 = await recordRow({ tier: 'episodic' }, E2);
    for (const record of [e2, 'm-none'])
      await expect(citation(record), record).rejects.toMatchObject(
        refusedBy('23503', 'memory_citations_record_fkey'),
      );
  });

  it('one citation per span (memory_citations_pkey); accepted_at is required', async () => {
    const m = await recordRow({ tier: 'episodic' });
    const span = { trace_id: hex(16), span_id: hex(8) };
    await citation(m, span);
    await expect(citation(m, span)).rejects.toMatchObject(
      refusedBy('23505', 'memory_citations_pkey'),
    );
    await expect(citation(m, { accepted_at: null })).rejects.toMatchObject({
      code: '23502',
      column: 'accepted_at',
    });
  });
});

describe('memory_candidacies (domain-entities §1.4; Infra §2, §3)', () => {
  it('outcome is open, approved or rejected (memory_candidacies_outcome)', async () => {
    const m = await recordRow({ tier: 'episodic' });
    await expect(
      candidacyRow(m, TAX, { outcome: 'withdrawn', settled_at: new Date() }),
    ).rejects.toMatchObject(refusedBy('23514', 'memory_candidacies_outcome'));
  });

  it('settled_at is set exactly when the outcome is not open (memory_candidacies_settled_at)', async () => {
    const m = await recordRow({ tier: 'episodic' });
    for (const extra of [
      { outcome: 'open', settled_at: new Date() },
      { outcome: 'rejected', settled_at: null },
      { outcome: 'approved', settled_at: null },
    ] as Row[])
      await expect(candidacyRow(m, TAX, extra), JSON.stringify(extra)).rejects.toMatchObject(
        refusedBy('23514', 'memory_candidacies_settled_at'),
      );
  });

  it('a reject reason is at most 1024 characters, on a rejection only (memory_candidacies_reject_reason)', async () => {
    const m = await recordRow({ tier: 'episodic' });
    const rejected = { outcome: 'rejected', settled_at: new Date() };
    await candidacyRow(m, TAX, { ...rejected, reject_reason: 'r'.repeat(1024) });
    await candidacyRow(m, TAX, { ...rejected, reject_reason: '\u{1F600}'.repeat(1024) });
    for (const extra of [
      { ...rejected, reject_reason: 'r'.repeat(1025) },
      { outcome: 'approved', settled_at: new Date(), reject_reason: 'r' },
      { reject_reason: 'r' },
    ] as Row[])
      await expect(
        candidacyRow(m, TAX, extra),
        JSON.stringify(extra).slice(0, 80),
      ).rejects.toMatchObject(refusedBy('23514', 'memory_candidacies_reject_reason'));
  });

  it('release_pending defaults to false, and is true on a rejection only (memory_candidacies_release_pending)', async () => {
    const m = await recordRow({ tier: 'episodic' });
    const c = await candidacyRow(m, TAX);
    const { rows } = await owner.query(
      `SELECT release_pending FROM memory_candidacies
        WHERE organization = $1 AND project = $2 AND environment = $3 AND id = $4`,
      [...E, c],
    );
    expect(rows).toEqual([{ release_pending: false }]);
    await candidacyRow(m, TAX, {
      outcome: 'rejected',
      settled_at: new Date(),
      release_pending: true,
    });
    for (const extra of [
      { release_pending: true },
      { outcome: 'approved', settled_at: new Date(), release_pending: true },
    ] as Row[])
      await expect(candidacyRow(m, TAX, extra), JSON.stringify(extra)).rejects.toMatchObject(
        refusedBy('23514', 'memory_candidacies_release_pending'),
      );
    await expect(candidacyRow(m, TAX, { release_pending: null })).rejects.toMatchObject({
      code: '23502',
      column: 'release_pending',
    });
  });

  it('at most one open candidacy per record (memory_candidacies_one_open); an open and a rejected one are accepted', async () => {
    const m = await recordRow({ tier: 'episodic' });
    await candidacyRow(m, TAX, { outcome: 'rejected', settled_at: new Date() });
    await candidacyRow(m, TAX);
    await expect(candidacyRow(m, TAX)).rejects.toMatchObject(
      refusedBy('23505', 'memory_candidacies_one_open'),
    );
  });

  it('I1: the record, the domain and the proposal’s record are the environment’s own, or are refused by their foreign keys', async () => {
    const m = await recordRow({ tier: 'episodic' });
    const e2 = await recordRow({ tier: 'episodic' }, E2);
    await expect(candidacyRow(e2, TAX)).rejects.toMatchObject(
      refusedBy('23503', 'memory_candidacies_record_fkey'),
    );
    await expect(candidacyRow(m, 'unregistered')).rejects.toMatchObject(
      refusedBy('23503', 'memory_candidacies_domain_fkey'),
    );
    await expect(
      candidacyRow(m, TAX, { proposal_attribution_ref: 'r-none' }),
    ).rejects.toMatchObject(refusedBy('23503', 'memory_candidacies_proposal_attribution_fkey'));
  });
});

describe('approval_records (domain-entities §1.5; Infra §2)', () => {
  it('an approval and a rejection are accepted; a record no candidacy settled may name none', async () => {
    const { record, c } = await candidate(TAX);
    await approvalRow(record, c, TAX);
    await approvalRow(record, c, TAX, { outcome: 'rejected' });
    await approvalRow(record, null, TAX, { outcome: 'deprecated', decided_by: null });
  });

  it('outcome is approved, rejected or deprecated (approval_records_outcome)', async () => {
    const { record, c } = await candidate(TAX);
    await expect(approvalRow(record, c, TAX, { outcome: 'withdrawn' })).rejects.toMatchObject(
      refusedBy('23514', 'approval_records_outcome'),
    );
  });

  it('grant provenance is a non-empty array (approval_records_grant_provenance)', async () => {
    const { record, c } = await candidate(TAX);
    for (const grant_provenance of ['[]', '{"grant":"g-1"}', '"g-1"'])
      await expect(
        approvalRow(record, c, TAX, { grant_provenance }),
        grant_provenance,
      ).rejects.toMatchObject(refusedBy('23514', 'approval_records_grant_provenance'));
  });

  it('decided_by is set exactly on an approval or a rejection (approval_records_decided_by)', async () => {
    const { record, c } = await candidate(TAX);
    for (const extra of [
      { decided_by: null },
      { outcome: 'rejected', decided_by: null },
      { outcome: 'deprecated' },
    ] as Row[])
      await expect(approvalRow(record, c, TAX, extra), JSON.stringify(extra)).rejects.toMatchObject(
        refusedBy('23514', 'approval_records_decided_by'),
      );
  });

  it('I1: the record, candidacy, domain and attribution are the environment’s own, or are refused by their foreign keys', async () => {
    const { record, c } = await candidate(TAX);
    const e2 = await candidate('tax', E2);
    await expect(approvalRow(e2.record, c, TAX)).rejects.toMatchObject(
      refusedBy('23503', 'approval_records_record_fkey'),
    );
    await expect(approvalRow(record, e2.c, TAX)).rejects.toMatchObject(
      refusedBy('23503', 'approval_records_candidacy_fkey'),
    );
    await expect(approvalRow(record, c, 'unregistered')).rejects.toMatchObject(
      refusedBy('23503', 'approval_records_domain_fkey'),
    );
    await expect(approvalRow(record, c, TAX, { attribution_ref: 'r-none' })).rejects.toMatchObject(
      refusedBy('23503', 'approval_records_attribution_fkey'),
    );
  });
});

describe('the indexes (Infra §3)', () => {
  it('memory_candidacies and approval_records carry exactly §3’s indexes, besides their keys', async () => {
    const { rows } = await su.query<{ indexname: string; indexdef: string }>(
      `SELECT indexname, indexdef FROM pg_indexes
        WHERE schemaname = 'public' AND tablename = ANY($1::text[]) ORDER BY indexname`,
      [MEMORY_TABLES],
    );
    expect(
      rows.map((r) => [r.indexname, r.indexdef.replace(/ ON public\.\w+ USING btree/, '')]),
    ).toEqual([
      [
        'approval_records_history',
        'CREATE INDEX approval_records_history (organization, project, environment, domain, recorded_at, id)',
      ],
      [
        'approval_records_pkey',
        'CREATE UNIQUE INDEX approval_records_pkey (organization, project, environment, id)',
      ],
      [
        'knowledge_domains_pkey',
        'CREATE UNIQUE INDEX knowledge_domains_pkey (organization, project, environment, name)',
      ],
      [
        'memory_candidacies_list',
        "CREATE INDEX memory_candidacies_list (organization, project, environment, domain, proposed_at, id) WHERE (outcome = 'open'::text)",
      ],
      [
        'memory_candidacies_one_open',
        "CREATE UNIQUE INDEX memory_candidacies_one_open (organization, project, environment, record) WHERE (outcome = 'open'::text)",
      ],
      [
        'memory_candidacies_pkey',
        'CREATE UNIQUE INDEX memory_candidacies_pkey (organization, project, environment, id)',
      ],
      [
        'memory_candidacies_release_pending',
        'CREATE INDEX memory_candidacies_release_pending (organization, project, environment) WHERE release_pending',
      ],
      [
        'memory_citations_pkey',
        'CREATE UNIQUE INDEX memory_citations_pkey (organization, project, environment, record, trace_id, span_id)',
      ],
      [
        'memory_records_pkey',
        'CREATE UNIQUE INDEX memory_records_pkey (organization, project, environment, id)',
      ],
    ]);
  });
});

describe('0010 grants only Infra §4’s (as 0009’s own test)', () => {
  it('its GRANT and REVOKE statements are exactly S2’s grants and the five tables’ revoke', () => {
    const text = readFileSync(join(ENV_MIGRATIONS_DIR, '0010_memory_control.sql'), 'utf8')
      .replace(/--.*$/gm, '')
      .replace(/\s+/g, ' ');
    const statements = (word: string): string[] =>
      [...text.matchAll(new RegExp(`\\b${word}\\b[^;]*;`, 'gi'))].map((m) => m[0].trim());
    expect(statements('GRANT')).toEqual([
      'GRANT SELECT, INSERT ON knowledge_domains, approval_records TO soorma_env_app;',
      'GRANT SELECT ON memory_records, memory_citations, memory_candidacies TO soorma_env_app;',
      'GRANT UPDATE (approval_state, tier, scope, session_id, domain, current_candidacy) ON memory_records TO soorma_env_app;',
      'GRANT UPDATE (outcome, settled_at, reject_reason, release_pending) ON memory_candidacies TO soorma_env_app;',
      'GRANT SELECT ON trace_pins TO soorma_env_app;',
      'GRANT UPDATE (released_at) ON trace_pins TO soorma_env_app;',
    ]);
    expect(statements('REVOKE')).toEqual([
      'REVOKE ALL ON knowledge_domains, memory_records, memory_citations, memory_candidacies, approval_records FROM PUBLIC;',
    ]);
  });

  it('every privilege any role but the owner holds on the five tables and trace_pins is exactly §4’s, column grants included', async () => {
    const { rows } = await su.query<{ grant: string }>(
      `WITH t AS (
         SELECT c.oid, c.relname, c.relowner, c.relacl FROM pg_class c
           JOIN pg_namespace n ON n.oid = c.relnamespace
          WHERE n.nspname = 'public' AND c.relname = ANY($1::text[])
       )
       SELECT concat_ws(':', CASE a.grantee WHEN 0 THEN 'PUBLIC' ELSE a.grantee::regrole::text END,
                         t.relname, a.privilege_type) AS grant
         FROM t CROSS JOIN LATERAL aclexplode(t.relacl) a
        WHERE a.grantee <> t.relowner
       UNION ALL
       SELECT concat_ws(':', CASE a.grantee WHEN 0 THEN 'PUBLIC' ELSE a.grantee::regrole::text END,
                         t.relname || '.' || att.attname, a.privilege_type)
         FROM t JOIN pg_attribute att ON att.attrelid = t.oid AND att.attacl IS NOT NULL
         CROSS JOIN LATERAL aclexplode(att.attacl) a
        WHERE a.grantee <> t.relowner`,
      [[...MEMORY_TABLES, 'trace_pins']],
    );
    const column = (table: string, columns: string[]) =>
      columns.map((c) => `soorma_env_app:${table}.${c}:UPDATE`);
    expect(rows.map((r) => r.grant).sort()).toEqual(
      [
        'soorma_env_app:approval_records:INSERT',
        'soorma_env_app:approval_records:SELECT',
        'soorma_env_app:knowledge_domains:INSERT',
        'soorma_env_app:knowledge_domains:SELECT',
        'soorma_env_app:memory_candidacies:SELECT',
        'soorma_env_app:memory_citations:SELECT',
        'soorma_env_app:memory_records:SELECT',
        'soorma_env_app:trace_pins:SELECT',
        ...column('memory_candidacies', [
          'outcome',
          'settled_at',
          'reject_reason',
          'release_pending',
        ]),
        ...column('memory_records', [
          'approval_state',
          'tier',
          'scope',
          'session_id',
          'domain',
          'current_candidacy',
        ]),
        ...column('trace_pins', ['released_at']),
      ].sort(),
    );
  });
});

describe('TC-MC-021 (store half): S2’s role on U6’s tables and trace_pins (Infra §4; BR-MC-03, 32, 50)', () => {
  const refused = (client: pg.Client, statement: string) =>
    expect(client.query(statement), statement).rejects.toMatchObject({ code: '42501' });

  it('as soorma_env_app: §4’s privileges succeed (stand-ins; G4’s packages/memory runs the real statements)', async () => {
    // Stand-ins for G4's statements, in one transaction rolled back: every read,
    // a domain and an approval record with their records, and each column update.
    await app.query('BEGIN');
    try {
      for (const table of [...MEMORY_TABLES, 'trace_pins'])
        await app.query(`SELECT count(*) FROM ${table}`);
      const { record, c } = await candidate(TAX);
      await insert(
        'knowledge_domains',
        {
          ...triple(E),
          name: `d${hex(4)}`,
          state: 'active',
          registered_by: 'h@example.com',
          attribution_ref: await attribution(E, app),
          registered_at: new Date(),
        },
        app,
      );
      await insert(
        'approval_records',
        {
          ...triple(E),
          id: id('ar'),
          record,
          candidacy: c,
          outcome: 'approved',
          domain: TAX,
          approver: 'h@example.com',
          grant_provenance: provenance,
          decided_by: 'core.single-actor.v1',
          recorded_at: new Date(),
          attribution_ref: await attribution(E, app),
        },
        app,
      );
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
    } finally {
      await app.query('ROLLBACK');
    }
  });

  it('as soorma_env_app: INSERT on the record, citation and candidacy tables, and on trace_pins, is refused (42501)', async () => {
    for (const table of ['memory_records', 'memory_citations', 'memory_candidacies', 'trace_pins'])
      await refused(app, `INSERT INTO ${table} (organization) VALUES ('x')`);
  });

  it('as soorma_env_app: UPDATE of any column outside §4’s lists is refused (42501): a domain is never renamed, an approval record never changed', async () => {
    const outside: Record<string, string[]> = {
      knowledge_domains: ['name', 'state', 'registered_by', 'attribution_ref', 'organization'],
      approval_records: ['outcome', 'grant_provenance', 'decided_by', 'approver', 'record'],
      memory_records: ['content', 'provenance', 'writer_registration', 'attribution_ref', 'id'],
      memory_citations: ['record', 'trace_id', 'accepted_at'],
      memory_candidacies: ['record', 'domain', 'proposal_attribution_ref', 'proposed_at', 'id'],
      trace_pins: ['citing_id', 'citing_plane', 'trace_id', 'span_id', 'pinned_at', 'id'],
    };
    for (const [table, columns] of Object.entries(outside))
      for (const c of columns) await refused(app, `UPDATE ${table} SET ${c} = ${c} WHERE false`);
  });

  it('as soorma_env_app: DELETE and TRUNCATE on all six are refused (42501)', async () => {
    for (const table of [...MEMORY_TABLES, 'trace_pins']) {
      await refused(app, `DELETE FROM ${table}`);
      await refused(app, `TRUNCATE ${table}`);
    }
  });

  it('as soorma_env_plane: anything on U6’s five tables is refused (42501)', async () => {
    for (const table of MEMORY_TABLES)
      for (const statement of [
        `SELECT * FROM ${table}`,
        `INSERT INTO ${table} (organization) VALUES ('x')`,
        `UPDATE ${table} SET organization = 'x'`,
        `DELETE FROM ${table}`,
        `TRUNCATE ${table}`,
      ])
        await refused(plane, statement);
  });
});
