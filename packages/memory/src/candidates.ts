// SPDX-License-Identifier: FSL-1.1-ALv2
//
// Listing and review (M2 U6 memory-control; BR-MC-10 to 14, 45; MEM FR-017; NFR-MC-11). The list
// runs after S2's step 9 (memory:approve:{D}, D in the path). Review decides its authority inside
// its transaction, from the candidacy's D (MC-Q5 A): an id absent in E, another environment's, or in
// a D the human does not hold is forbidden alike, before anything of it is read; a candidacy no
// longer open is not_a_candidate. Review shows the record whole (NT-2), the proposer's origin and
// chain from the proposal's attribution record only (MC-Q4 A), and each citation in (trace, span)
// order: rendered by U5's renderSpans where the reviewer's trace read reaches it, within 4 MiB as
// serialized and always one (BR-MC-12 as amended); otherwise its reference with notRendered
// (unreached, over_budget, not_recorded). An unreached span is never passed to the renderer. Each
// read writes one attribution record in its transaction; a refusal writes none.
import { recordAttribution } from '@soorma/attribution';
import { readHumanAuthority } from '@soorma/authority';
import { environmentParams, newRecordId } from '@soorma/env-store';
import { createPolicyDecision } from '@soorma/policy-decision';
import { createHumanGrantSource } from '@soorma/registry';
import { UnavailableError, type Queryable } from '@soorma/service-kit';
import { reachesSpan, renderSpans, type SpanRef } from '@soorma/trace';
import { positionFrom, type CursorBinding } from './cursor.ts';
import { isDomainName } from './domains.ts';
import type { Environment, HumanRequest, MemoryDeps, Page, Paging } from './model.ts';
import { limitOf, pageOf } from './paging.ts';
import { MEMORY_SQL } from './sql.ts';

/**
 * The fixed statement review shows (FR-017; domain-entities §2): what approval does to the record.
 * Its wording follows the contract's description of `widening`.
 */
export const WIDENING =
  'Approval makes this record environment-scoped: readable by every agent in this environment holding memory:read.';

/** Review's rendering budget: 4 MiB of rendered items as serialized (NFR-MC-11). */
export const REVIEW_BUDGET_BYTES = 4 * 1024 * 1024;

/** The record's writer (domain-entities §2). */
export interface MemoryWriter {
  readonly logicalAgent: string;
  readonly instance: string;
}

/** A candidate in a domain's list (domain-entities §2). `id` is the candidacy's (BR-MC-15a). */
export interface CandidateSummary {
  readonly id: string;
  readonly record: string;
  readonly domain: string;
  readonly proposedAt: Date;
  readonly tier: string;
  readonly writer: MemoryWriter;
}

/** One citation as review returns it: rendered, or its reference and why not. */
export interface ReviewCitation extends SpanRef {
  readonly item?: unknown;
  readonly notRendered?: 'unreached' | 'over_budget' | 'not_recorded';
}

/** What an approver needs to decide (domain-entities §2): nothing redacted or edited. */
export interface CandidateReview {
  readonly candidacy: string;
  readonly record: string;
  readonly content: string;
  readonly tier: string;
  readonly writer: MemoryWriter;
  readonly proposer: { readonly origin: unknown; readonly chain: readonly unknown[] };
  readonly domain: string;
  readonly citations: readonly ReviewCitation[];
  readonly widening: string;
}

export type ReviewOutcome =
  | { readonly kind: 'review'; readonly review: CandidateReview }
  | { readonly kind: 'forbidden' }
  | { readonly kind: 'not_a_candidate' };

const MICROS = /^(0|[1-9][0-9]*)$/;
const RECORD_ID = /^[A-Za-z0-9_-]{22}$/;

interface SummaryRow {
  id: string;
  record: string;
  domain: string;
  proposed_at: Date;
  proposed_us: string;
  tier: string;
  writer_registration: string;
  writer_instance: string;
}

/** BR-MC-10: a page of D's open candidacies, by proposedAt then id; one listCandidates record. */
export async function listCandidates(
  deps: MemoryDeps,
  request: HumanRequest & Paging & { readonly domain: string },
): Promise<Page<CandidateSummary>> {
  if (!isDomainName(request.domain))
    throw new RangeError('a domain name is the contract’s DomainName');
  const limit = limitOf(request.limit);
  const binding: CursorBinding = {
    environment: request.environment,
    principal: request.human.principal,
    selection: ['listCandidates', request.domain],
  };
  const after =
    request.cursor === undefined
      ? undefined
      : positionFrom(
          binding,
          request.cursor,
          2,
          ([us, id]) => MICROS.test(us ?? '') && RECORD_ID.test(id ?? ''),
        );
  return deps.store.transaction(async (tx) => {
    const rows = await tx.query<SummaryRow>(MEMORY_SQL.listOpen, [
      ...environmentParams(request.environment),
      request.domain,
      after?.[0] ?? null,
      after?.[1] ?? null,
      limit + 1,
    ]);
    await recordAttribution(tx, {
      id: newRecordId(),
      recordedAt: deps.clock.now(),
      ...(request.requestId === undefined ? {} : { requestId: request.requestId }),
      environment: request.environment,
      operation: 'listCandidates',
      actor: {
        kind: 'human',
        principal: request.human.principal,
        credential: request.human.credential,
      },
      target: { kind: 'knowledgeDomain', id: request.domain },
    });
    return pageOf(
      rows,
      limit,
      (row): CandidateSummary => ({
        id: row.id,
        record: row.record,
        domain: row.domain,
        proposedAt: row.proposed_at,
        tier: row.tier,
        writer: { logicalAgent: row.writer_registration, instance: row.writer_instance },
      }),
      (row) => [row.proposed_us, row.id],
      binding,
    );
  });
}

interface CandidacyRow {
  id: string;
  record: string;
  domain: string;
  proposal_attribution_ref: string;
  outcome: string;
}

interface RecordRow {
  id: string;
  tier: string;
  content: string;
  writer_registration: string;
  writer_instance: string;
}

/** A refusal inside a transaction: thrown to roll it back, then answered. */
class Refused extends Error {
  readonly kind: 'forbidden' | 'not_a_candidate';
  constructor(kind: 'forbidden' | 'not_a_candidate') {
    super(kind);
    this.kind = kind;
  }
}

const key = (s: SpanRef) => `${s.traceId}\u0000${s.spanId}`;

/** P11 for E over the human grants as read in this transaction (§6 decision 5). */
function policyOver(tx: Queryable, environment: Environment) {
  return createPolicyDecision({ environment, grants: createHumanGrantSource(tx) });
}

/** BR-MC-11, 12: one candidacy for review, with the reviewer's authority decided inside. */
export async function review(
  deps: MemoryDeps,
  request: HumanRequest & { readonly candidacy: string },
): Promise<ReviewOutcome> {
  const env = environmentParams(request.environment);
  try {
    return await deps.store.transaction(async (tx) => {
      const [candidacy] = await tx.query<CandidacyRow>(MEMORY_SQL.readCandidacy, [
        ...env,
        request.candidacy,
      ]);
      if (!candidacy) throw new Refused('forbidden');
      const policy = policyOver(tx, request.environment);
      const authority = await readHumanAuthority({
        policy,
        environment: request.environment,
        principal: request.human.principal,
      });
      if (!authority.allows([`memory:approve:${candidacy.domain}`])) throw new Refused('forbidden');
      if (candidacy.outcome !== 'open') throw new Refused('not_a_candidate');

      const [record] = await tx.query<RecordRow>(MEMORY_SQL.readRecord, [...env, candidacy.record]);
      if (!record) throw new UnavailableError('the candidacy’s record cannot be read');
      const citations = (
        await tx.query<{ trace_id: string; span_id: string }>(MEMORY_SQL.recordCitations, [
          ...env,
          candidacy.record,
        ])
      ).map((c): SpanRef => ({ traceId: c.trace_id, spanId: c.span_id }));
      const [proposal] = await tx.query<{ chain: unknown[] | null; origin: unknown }>(
        MEMORY_SQL.proposalAttribution,
        [...env, candidacy.proposal_attribution_ref],
      );
      // The proposer is shown from its proposal's record only, never assumed: fail closed.
      if (!proposal || proposal.chain === null || proposal.origin === null)
        throw new UnavailableError('the proposal’s attribution record cannot be read');

      const effective = new Set(authority.snapshot());
      const reached = citations.filter((c) =>
        reachesSpan(request.environment, c, effective, policy),
      );
      const rendered =
        reached.length === 0
          ? { items: [], stoppedBefore: [] }
          : await renderSpans(tx, request.environment, reached, REVIEW_BUDGET_BYTES);
      const items = new Map(rendered.items.map((r) => [key(r.span), r.item]));
      const over = new Set(rendered.stoppedBefore.map(key));
      const reachedKeys = new Set(reached.map(key));
      const shown = citations.map((c): ReviewCitation => {
        const k = key(c);
        if (!reachedKeys.has(k)) return { ...c, notRendered: 'unreached' };
        if (items.has(k)) return { ...c, item: items.get(k) };
        return { ...c, notRendered: over.has(k) ? 'over_budget' : 'not_recorded' };
      });

      await recordAttribution(tx, {
        id: newRecordId(),
        recordedAt: deps.clock.now(),
        ...(request.requestId === undefined ? {} : { requestId: request.requestId }),
        environment: request.environment,
        operation: 'reviewCandidate',
        actor: {
          kind: 'human',
          principal: request.human.principal,
          credential: request.human.credential,
        },
        target: { kind: 'memoryCandidacy', id: candidacy.id },
      });
      return {
        kind: 'review' as const,
        review: {
          candidacy: candidacy.id,
          record: record.id,
          content: record.content,
          tier: record.tier,
          writer: { logicalAgent: record.writer_registration, instance: record.writer_instance },
          proposer: { origin: proposal.origin, chain: proposal.chain },
          domain: candidacy.domain,
          citations: shown,
          widening: WIDENING,
        },
      };
    });
  } catch (error) {
    if (error instanceof Refused) return { kind: error.kind };
    throw error;
  }
}
