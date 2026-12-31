// SPDX-License-Identifier: FSL-1.1-ALv2
//
// The record shape's data-access functions (M2 U6 memory-control; BR-MC-40 to 42; domain-entities
// §1): U7's write and proposal call them after their own authority (memory:write, memory:propose,
// the reach of each citation, the writer as proposer), and U6's tests write every memory row
// through them, as the store's owner (D-ID-MC-03; the fixture rule). Each runs in the caller's
// transaction. A record rule refused is a typed outcome, and nothing is written: every rule is
// checked before the first write. A caller defect (more than 64 citations, NFR-MC-10; a span
// cited twice) is a RangeError before any statement. No attribution record: the caller's
// operation writes its own (C-2).
import { environmentParams, newRecordId } from '@soorma/env-store';
import type { Queryable } from '@soorma/service-kit';
import { pin, spanExists } from '@soorma/trace';
import { domainActive } from './domains.ts';
import type { Environment } from './model.ts';
import { MEMORY_SQL } from './sql.ts';

/** At most 64 citations per record (NFR-MC-10). */
export const MAX_CITATIONS = 64;

/** A citation as written: the span, and when the citer's authority was found to reach it. */
export interface CitationInput {
  readonly traceId: string;
  readonly spanId: string;
  readonly acceptedAt: Date;
}

/** BR-MC-40's input: an agent-written record, approval state none. */
export interface AgentRecordInput {
  readonly tier: 'working' | 'episodic';
  readonly scope: 'session' | 'agent';
  /** The session key, exactly for session scope. */
  readonly sessionId?: string;
  /** Opaque, never interpreted (FR-032). */
  readonly content: string;
  readonly writer: { readonly registration: string; readonly instance: string };
  readonly citations?: readonly CitationInput[];
  /** The write's attribution record, written by the caller. */
  readonly attributionRef: string;
}

export type InsertRefusal =
  | 'invalid_tier'
  | 'invalid_scope'
  | 'session_mismatch'
  | 'citations_not_episodic'
  | 'span_not_recorded';

export type InsertOutcome =
  | { readonly kind: 'written'; readonly id: string }
  | { readonly kind: 'refused'; readonly reason: InsertRefusal };

export type CandidacyRefusal =
  | 'not_found'
  | 'not_agent_written'
  | 'not_episodic'
  | 'not_none'
  | 'no_citations'
  | 'domain_inactive'
  | 'span_not_recorded';

export type CandidacyOutcome =
  | { readonly kind: 'opened'; readonly candidacy: string }
  | { readonly kind: 'refused'; readonly reason: CandidacyRefusal };

const key = (s: { traceId: string; spanId: string }) => `${s.traceId}\u0000${s.spanId}`;

/** BR-MC-40: writes an agent-written record and its citations, or refuses with nothing written. */
export async function insertAgentRecord(
  tx: Queryable,
  environment: Environment,
  input: AgentRecordInput,
): Promise<InsertOutcome> {
  const citations = input.citations ?? [];
  if (citations.length > MAX_CITATIONS)
    throw new RangeError('a record has at most 64 citations (NFR-MC-10)');
  if (new Set(citations.map(key)).size !== citations.length)
    throw new RangeError('a record cites each span once');
  const refused = (reason: InsertRefusal): InsertOutcome => ({ kind: 'refused', reason });
  if (input.tier !== 'working' && input.tier !== 'episodic') return refused('invalid_tier');
  if (input.scope !== 'session' && input.scope !== 'agent') return refused('invalid_scope');
  if ((input.scope === 'session') !== (input.sessionId !== undefined))
    return refused('session_mismatch');
  if (citations.length > 0 && input.tier !== 'episodic') return refused('citations_not_episodic');
  for (const citation of citations)
    if (!(await spanExists(tx, environment, citation))) return refused('span_not_recorded');

  const id = newRecordId();
  const env = environmentParams(environment);
  await tx.query(MEMORY_SQL.insertRecord, [
    ...env,
    id,
    input.tier,
    input.scope,
    input.sessionId ?? null,
    input.content,
    input.writer.registration,
    input.writer.instance,
    input.attributionRef,
  ]);
  if (citations.length > 0)
    await tx.query(MEMORY_SQL.insertCitations, [
      ...env,
      id,
      citations.map((c) => c.traceId),
      citations.map((c) => c.spanId),
      citations.map((c) => c.acceptedAt),
    ]);
  return { kind: 'written', id };
}

interface LockedRecord {
  provenance: string;
  tier: string;
  approval_state: string;
}

/**
 * BR-MC-41: locks the record and opens a candidacy for it in D, pinning its citations under
 * {memory, candidacy id} through U5's pin, in the caller's transaction. The pins are taken before
 * any memory row is written, so a span no longer recorded in E (`absent`) refuses it whole.
 */
export async function openCandidacy(
  tx: Queryable,
  environment: Environment,
  input: {
    readonly record: string;
    readonly domain: string;
    readonly proposalAttributionRef: string;
  },
): Promise<CandidacyOutcome> {
  const refused = (reason: CandidacyRefusal): CandidacyOutcome => ({ kind: 'refused', reason });
  const env = environmentParams(environment);
  const [record] = await tx.query<LockedRecord>(MEMORY_SQL.lockRecord, [...env, input.record]);
  if (!record) return refused('not_found');
  if (record.provenance !== 'agent-written') return refused('not_agent_written');
  if (record.tier !== 'episodic') return refused('not_episodic');
  if (record.approval_state !== 'none') return refused('not_none');
  const citations = await tx.query<{ trace_id: string; span_id: string }>(
    MEMORY_SQL.recordCitations,
    [...env, input.record],
  );
  if (citations.length === 0) return refused('no_citations');
  if ((await domainActive(tx, environment, input.domain)) !== 'yes')
    return refused('domain_inactive');

  const candidacy = newRecordId();
  const pinned = await pin(
    tx,
    environment,
    citations.map((c) => ({ traceId: c.trace_id, spanId: c.span_id })),
    { plane: 'memory', id: candidacy },
  );
  if (pinned === 'absent') return refused('span_not_recorded');
  await tx.query(MEMORY_SQL.insertCandidacy, [
    ...env,
    candidacy,
    input.record,
    input.domain,
    input.proposalAttributionRef,
  ]);
  await tx.query(MEMORY_SQL.setCandidate, [...env, input.record, input.domain, candidacy]);
  return { kind: 'opened', candidacy };
}
