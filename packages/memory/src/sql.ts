// SPDX-License-Identifier: FSL-1.1-ALv2
//
// Every statement of @soorma/memory (M2 U6 memory-control; Infrastructure Design §2 to §4). Each
// one keys on the environment: $1 to $3 are environmentParams(E) (I1; BR-MC-44). S2 runs them as
// soorma_env_app, under 0010's grants; `insertRecord`, `insertCitations`, `insertCandidacy` and
// `setCandidate` are the data-access functions' (BR-MC-40, 41), run by the store's owner until U7
// (D-ID-MC-03). Keyset positions in microseconds are compared as exact timestamps, as U4's read.
import { statement } from '@soorma/service-kit';

const sql = statement;

export const MEMORY_SQL = {
  // Knowledge domains (BR-MC-01 to 07).
  /** A new domain, active; no row when the name is already registered in E (BR-MC-02). */
  insertDomain: sql(
    `INSERT INTO knowledge_domains (organization, project, environment, name, state,
       registered_by, attribution_ref, registered_at)
     VALUES ($1, $2, $3, $4, 'active', $5, $6, $7)
     ON CONFLICT (organization, project, environment, name) DO NOTHING
     RETURNING name`,
  ),
  /** Every domain in E after the position, by name ($4 the position or null, $5 the limit). */
  listDomains: sql(
    `SELECT name, state, registered_by, attribution_ref, registered_at
       FROM knowledge_domains
      WHERE organization = $1 AND project = $2 AND environment = $3
        AND ($4::text IS NULL OR name COLLATE "C" > $4::text COLLATE "C")
      ORDER BY name COLLATE "C"
      LIMIT $5`,
  ),
  /** The named domains in E after the position, by name ($4 the names, $5 the position, $6 the limit). */
  listDomainsIn: sql(
    `SELECT name, state, registered_by, attribution_ref, registered_at
       FROM knowledge_domains
      WHERE organization = $1 AND project = $2 AND environment = $3
        AND name = ANY ($4::text[])
        AND ($5::text IS NULL OR name COLLATE "C" > $5::text COLLATE "C")
      ORDER BY name COLLATE "C"
      LIMIT $6`,
  ),
  /** One domain in E. */
  readDomain: sql(
    `SELECT name, state, registered_by, attribution_ref, registered_at
       FROM knowledge_domains
      WHERE organization = $1 AND project = $2 AND environment = $3 AND name = $4`,
  ),
  /** Whether D is registered and active in E (BR-MC-07). */
  domainActive: sql(
    `SELECT EXISTS (
       SELECT 1 FROM knowledge_domains
        WHERE organization = $1 AND project = $2 AND environment = $3 AND name = $4
          AND state = 'active') AS active`,
  ),

  // The record shape's data-access functions (BR-MC-40, 41).
  /** An agent-written record, approval state none ($4 id, $5 tier, $6 scope, $7 session, $8 content,
   * $9 registration, $10 instance, $11 attribution). */
  insertRecord: sql(
    `INSERT INTO memory_records (organization, project, environment, id, tier, provenance, scope,
       session_id, approval_state, content, writer_registration, writer_instance, attribution_ref,
       created_at)
     VALUES ($1, $2, $3, $4, $5, 'agent-written', $6, $7, 'none', $8, $9, $10, $11, now())`,
  ),
  /** A record's citations ($4 record, $5 traces, $6 spans, $7 accepted-at times). */
  insertCitations: sql(
    `INSERT INTO memory_citations (organization, project, environment, record, trace_id, span_id,
       accepted_at)
     SELECT $1, $2, $3, $4, t, s, a
       FROM unnest($5::text[], $6::text[], $7::timestamptz[]) AS c (t, s, a)`,
  ),
  /** A record in E, locked for the change (the candidacy first, then the record; NFR-MC-02). */
  lockRecord: sql(
    `SELECT id, tier, provenance, scope, session_id, approval_state, domain, content,
            writer_registration, writer_instance, current_candidacy
       FROM memory_records
      WHERE organization = $1 AND project = $2 AND environment = $3 AND id = $4
      FOR UPDATE`,
  ),
  /** A record in E, read for review. */
  readRecord: sql(
    `SELECT id, tier, provenance, scope, session_id, approval_state, domain, content,
            writer_registration, writer_instance, current_candidacy
       FROM memory_records
      WHERE organization = $1 AND project = $2 AND environment = $3 AND id = $4`,
  ),
  /** A record's citations, in order by (trace, span). */
  recordCitations: sql(
    `SELECT trace_id, span_id
       FROM memory_citations
      WHERE organization = $1 AND project = $2 AND environment = $3 AND record = $4
      ORDER BY trace_id COLLATE "C", span_id COLLATE "C"`,
  ),
  /** An open candidacy ($4 id, $5 record, $6 domain, $7 the proposal's attribution). */
  insertCandidacy: sql(
    `INSERT INTO memory_candidacies (organization, project, environment, id, record, domain,
       proposal_attribution_ref, proposed_at, outcome)
     VALUES ($1, $2, $3, $4, $5, $6, $7, now(), 'open')`,
  ),
  /** The record becomes a candidate in D ($4 record, $5 domain, $6 candidacy). */
  setCandidate: sql(
    `UPDATE memory_records
        SET approval_state = 'candidate', domain = $5, current_candidacy = $6
      WHERE organization = $1 AND project = $2 AND environment = $3 AND id = $4`,
  ),

  // Candidacies: list, review and the acts (BR-MC-10 to 27).
  /** A candidacy in E, read for review. */
  readCandidacy: sql(
    `SELECT id, record, domain, proposal_attribution_ref, outcome
       FROM memory_candidacies
      WHERE organization = $1 AND project = $2 AND environment = $3 AND id = $4`,
  ),
  /** A candidacy in E, locked for an act (BR-MC-16). */
  lockCandidacy: sql(
    `SELECT id, record, domain, proposal_attribution_ref, outcome
       FROM memory_candidacies
      WHERE organization = $1 AND project = $2 AND environment = $3 AND id = $4
      FOR UPDATE`,
  ),
  /** D's open candidacies after the position, by (proposed at, id) ($4 domain, $5 position
   * microseconds or null, $6 position id, $7 the limit). */
  listOpen: sql(
    `SELECT c.id, c.record, c.domain, c.proposed_at,
            (extract(epoch FROM c.proposed_at) * 1000000)::bigint::text AS proposed_us,
            r.tier, r.writer_registration, r.writer_instance
       FROM memory_candidacies c
       JOIN memory_records r
         ON r.organization = c.organization AND r.project = c.project
        AND r.environment = c.environment AND r.id = c.record
      WHERE c.organization = $1 AND c.project = $2 AND c.environment = $3
        AND c.domain = $4 AND c.outcome = 'open'
        AND ($5::bigint IS NULL OR (c.proposed_at, c.id COLLATE "C") >
             ('epoch'::timestamptz + $5::bigint * interval '1 microsecond', $6::text COLLATE "C"))
      ORDER BY c.proposed_at, c.id COLLATE "C"
      LIMIT $7`,
  ),
  /** The proposal's attribution record in E: its origin and chain (BR-MC-12; MC-Q4 A). */
  proposalAttribution: sql(
    `SELECT chain, origin
       FROM attribution_records
      WHERE organization = $1 AND project = $2 AND environment = $3 AND id = $4`,
  ),
  /** Settled, approved: the record (BR-MC-21) ($4 record, $5 tier). */
  approveRecord: sql(
    `UPDATE memory_records
        SET approval_state = 'approved', tier = $5, scope = 'environment', session_id = NULL
      WHERE organization = $1 AND project = $2 AND environment = $3 AND id = $4`,
  ),
  /** Settled, rejected: the record (BR-MC-22) ($4 record). */
  rejectRecord: sql(
    `UPDATE memory_records
        SET approval_state = 'none', domain = NULL, current_candidacy = NULL
      WHERE organization = $1 AND project = $2 AND environment = $3 AND id = $4`,
  ),
  /** Settled: the candidacy ($4 id, $5 outcome, $6 settled at, $7 the reject reason or null). */
  settleCandidacy: sql(
    `UPDATE memory_candidacies
        SET outcome = $5, settled_at = $6, reject_reason = $7
      WHERE organization = $1 AND project = $2 AND environment = $3 AND id = $4`,
  ),
  /** The approval record, insert-only (BR-MC-31, 32) ($4 id, $5 record, $6 candidacy, $7 outcome,
   * $8 domain, $9 approver, $10 grant provenance, $11 decided by, $12 recorded at, $13 attribution). */
  insertApproval: sql(
    `INSERT INTO approval_records (organization, project, environment, id, record, candidacy,
       outcome, domain, approver, grant_provenance, decided_by, recorded_at, attribution_ref)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10::jsonb, $11, $12, $13)`,
  ),
  /** The release's savepoint in the rejection's transaction (BR-MC-27). */
  savepoint: sql(`SAVEPOINT memory_release`),
  rollbackToSavepoint: sql(`ROLLBACK TO SAVEPOINT memory_release`),
  releaseSavepoint: sql(`RELEASE SAVEPOINT memory_release`),
  /** A rejection whose pins are still to release, or no longer ($4 id, $5 pending). */
  setReleasePending: sql(
    `UPDATE memory_candidacies
        SET release_pending = $5
      WHERE organization = $1 AND project = $2 AND environment = $3 AND id = $4`,
  ),

  // The approval history (BR-MC-33).
  /** D's approval records after the position, by (recorded at, id), each with its candidacy's
   * reject reason ($4 domain, $5 position microseconds or null, $6 position id, $7 the limit). */
  listApprovals: sql(
    `SELECT a.id, a.record, a.candidacy, a.outcome, a.domain, a.approver, a.grant_provenance,
            a.decided_by, a.recorded_at, a.attribution_ref,
            (extract(epoch FROM a.recorded_at) * 1000000)::bigint::text AS recorded_us,
            c.reject_reason
       FROM approval_records a
       LEFT JOIN memory_candidacies c
         ON c.organization = a.organization AND c.project = a.project
        AND c.environment = a.environment AND c.id = a.candidacy
      WHERE a.organization = $1 AND a.project = $2 AND a.environment = $3
        AND a.domain = $4
        AND ($5::bigint IS NULL OR (a.recorded_at, a.id COLLATE "C") >
             ('epoch'::timestamptz + $5::bigint * interval '1 microsecond', $6::text COLLATE "C"))
      ORDER BY a.recorded_at, a.id COLLATE "C"
      LIMIT $7`,
  ),

  // The release-pending sweep (BR-MC-28; NFR-MC-15).
  /** One rejected candidacy in E still to release, not tried in this pass, locked, skipping
   * any another pass holds ($4 the identifiers already tried). */
  nextPending: sql(
    `SELECT id
       FROM memory_candidacies
      WHERE organization = $1 AND project = $2 AND environment = $3
        AND release_pending AND outcome = 'rejected'
        AND id <> ALL ($4::text[])
      ORDER BY id COLLATE "C"
      LIMIT 1
      FOR UPDATE SKIP LOCKED`,
  ),
};
