// SPDX-License-Identifier: FSL-1.1-ALv2
//
// Approve and reject (M2 U6 memory-control; BR-MC-15a to 27, 30, 31, 45; MEM FR-016, FR-018,
// FR-021, §12; NFR-MC-02, 03). One transaction per act (MC-Q6 A), in this order:
//   1. the candidacy, then its record, locked FOR UPDATE in E (NFR-MC-02's order); an id absent in
//      E is forbidden, as an unheld D (MC-Q5 A)
//   2. memory:approve:{D} through P11 over the grants as read in this transaction (O3, O8; §6
//      decision 5), so a grant revoked during review denies the act
//   3. only an open candidacy is settled: otherwise not_a_candidate
//   4. grant provenance: every grant holding the permission, ordered, read in this transaction;
//      an empty list is forbidden (BR-MC-19; GAP-MC-001's interim build)
//   5. the seam, with references and platform facts only, under 1000 ms (BR-MC-20; NFR-MC-03). A
//      throw, no answer in time, or an answer other than the act's own direction is not settled:
//      the transaction rolls back, and the act's attribution record, its identifier allocated
//      before the seam was called and passed to it, is written in its own transaction (BR-MC-23)
//   6. settled: the attribution record, the approval record (BR-MC-31), then the record and the
//      candidacy (BR-MC-21, 22); a rejection then releases the candidacy's pins under a savepoint,
//      and a failed release sets release_pending instead of blocking the transition (BR-MC-27)
// Tier and scope come from the act, never from the seam (BR-MC-24). A store failure rolls the act
// back whole (BR-MC-25), and the caller answers unavailable.
import { recordAttribution, type AttributionRecord } from '@soorma/attribution';
import { evaluateHuman } from '@soorma/authority';
import { environmentParams, newRecordId } from '@soorma/env-store';
import { createPolicyDecision } from '@soorma/policy-decision';
import type { SettleAct, SettleInput } from '@soorma/promotion-approval-seam';
import { createHumanGrantSource, grantProvenance, sponsorForRecord } from '@soorma/registry';
import { globalTimers, UnavailableError, type Timers } from '@soorma/service-kit';
import { release } from '@soorma/trace';
import type { ApprovalRecord, GrantProvenanceEntry, HumanRequest, MemoryDeps } from './model.ts';
import type { Promotion } from './single-actor.ts';
import { MEMORY_SQL } from './sql.ts';

/** The seam's deadline (NFR-MC-03): no answer within it is not settled. */
export const SEAM_DEADLINE_MS = 1000;
/** A rejection's reason: at most 1024 characters, never interpreted (BR-MC-15; FR-032). */
export const MAX_REASON_CHARACTERS = 1024;

export interface ActDeps extends MemoryDeps {
  /** The promotion-approval implementation and its identifier; S2 wires the single-actor default. */
  readonly promotion: Promotion;
  readonly timers?: Timers;
}

export type ActOutcome =
  | { readonly kind: 'settled'; readonly approval: ApprovalRecord }
  | { readonly kind: 'forbidden' }
  | { readonly kind: 'not_a_candidate' }
  | { readonly kind: 'not_settled' };

type ActRequest = HumanRequest & { readonly candidacy: string };

/** BR-MC-21: approve as `tier`. */
export function approve(
  deps: ActDeps,
  request: ActRequest & { readonly tier: 'semantic' | 'procedural' },
): Promise<ActOutcome> {
  if (request.tier !== 'semantic' && request.tier !== 'procedural')
    return Promise.reject(new RangeError('an approval’s tier is semantic or procedural'));
  return act(deps, request, { kind: 'approve', tier: request.tier });
}

/** BR-MC-22: reject, with an optional reason. */
export function reject(
  deps: ActDeps,
  request: ActRequest & { readonly reason?: string },
): Promise<ActOutcome> {
  if (request.reason !== undefined && [...request.reason].length > MAX_REASON_CHARACTERS)
    return Promise.reject(new RangeError('a rejection’s reason is at most 1024 characters'));
  return act(
    deps,
    request,
    request.reason === undefined ? { kind: 'reject' } : { kind: 'reject', reason: request.reason },
  );
}

interface CandidacyRow {
  id: string;
  record: string;
  domain: string;
  proposal_attribution_ref: string;
  outcome: string;
}

interface RecordRow {
  writer_registration: string;
}

/** A refusal inside the transaction: thrown to roll it back, then answered. */
class Refused extends Error {
  readonly kind: 'forbidden' | 'not_a_candidate';
  constructor(kind: 'forbidden' | 'not_a_candidate') {
    super(kind);
    this.kind = kind;
  }
}

/** The seam did not settle the act in its own direction. */
class NotSettled extends Error {}

/** The seam's answer within its deadline: a throw or no answer is not settled. */
async function settle(deps: ActDeps, input: SettleInput): Promise<unknown> {
  const timers = deps.timers ?? globalTimers;
  let handle: unknown;
  const deadline = new Promise<'not-settled'>((resolve) => {
    handle = timers.set(() => resolve('not-settled'), SEAM_DEADLINE_MS);
  });
  try {
    return await Promise.race([
      Promise.resolve()
        .then(() => deps.promotion.seam.settle(input))
        .catch(() => 'not-settled' as const),
      deadline,
    ]);
  } finally {
    timers.clear(handle);
  }
}

async function act(deps: ActDeps, request: ActRequest, settling: SettleAct): Promise<ActOutcome> {
  const { environment } = request;
  const env = environmentParams(environment);
  const at = deps.clock.now();
  const attribution: AttributionRecord = {
    id: newRecordId(),
    recordedAt: at,
    ...(request.requestId === undefined ? {} : { requestId: request.requestId }),
    environment,
    operation: settling.kind === 'approve' ? 'approveCandidate' : 'rejectCandidate',
    actor: {
      kind: 'human',
      principal: request.human.principal,
      credential: request.human.credential,
    },
    target: { kind: 'memoryCandidacy', id: request.candidacy },
  };
  try {
    return await deps.store.transaction(async (tx) => {
      const [candidacy] = await tx.query<CandidacyRow>(MEMORY_SQL.lockCandidacy, [
        ...env,
        request.candidacy,
      ]);
      if (!candidacy) throw new Refused('forbidden');
      const [record] = await tx.query<RecordRow>(MEMORY_SQL.lockRecord, [...env, candidacy.record]);
      if (!record) throw new UnavailableError('the candidacy’s record cannot be read');

      const permission = `memory:approve:${candidacy.domain}`;
      const policy = createPolicyDecision({ environment, grants: createHumanGrantSource(tx) });
      const { allowed } = await evaluateHuman({
        policy,
        environment,
        principal: request.human.principal,
        required: [permission],
      });
      if (!allowed) throw new Refused('forbidden');
      if (candidacy.outcome !== 'open') throw new Refused('not_a_candidate');
      const provenance: GrantProvenanceEntry[] = (
        await grantProvenance(tx, environment, request.human.principal, permission)
      ).map((g) => ({
        grant: g.id,
        grantedBy: g.grantedBy,
        grantedAt: g.grantedAt,
        selfGrant: g.selfGrant,
      }));
      if (provenance.length === 0) throw new Refused('forbidden');
      // The writer's sponsor, through its registration record (MEM *Recoverability*: Sponsorship).
      const sponsor = await sponsorForRecord(tx, environment, record.writer_registration);
      if (sponsor === undefined) throw new UnavailableError('the writer’s sponsor cannot be read');

      const input: SettleInput = Object.freeze({
        environment: Object.freeze({
          organization: environment.organization,
          project: environment.project,
          environment: environment.environment,
        }),
        candidacy: candidacy.id,
        record: candidacy.record,
        domain: candidacy.domain,
        act: Object.freeze({ ...settling }),
        approver: Object.freeze({ principal: request.human.principal }),
        actAttribution: attribution.id,
        writer: Object.freeze({ logicalAgent: record.writer_registration, sponsor }),
        proposalAttribution: candidacy.proposal_attribution_ref,
      });
      const settlement = await settle(deps, input);
      const own = settling.kind === 'approve' ? 'settled-approved' : 'settled-rejected';
      if (settlement !== own) throw new NotSettled();

      await recordAttribution(tx, attribution);
      const approval: ApprovalRecord = {
        id: newRecordId(),
        record: candidacy.record,
        candidacy: candidacy.id,
        outcome: settling.kind === 'approve' ? 'approved' : 'rejected',
        domain: candidacy.domain,
        approver: request.human.principal,
        grantProvenance: provenance,
        decidedBy: deps.promotion.decidedBy,
        recordedAt: at,
        attribution: attribution.id,
      };
      await tx.query(MEMORY_SQL.insertApproval, [
        ...env,
        approval.id,
        approval.record,
        approval.candidacy,
        approval.outcome,
        approval.domain,
        approval.approver,
        JSON.stringify(provenance),
        approval.decidedBy,
        at,
        attribution.id,
      ]);
      if (settling.kind === 'approve') {
        await tx.query(MEMORY_SQL.approveRecord, [...env, candidacy.record, settling.tier]);
        await tx.query(MEMORY_SQL.settleCandidacy, [...env, candidacy.id, 'approved', at, null]);
      } else {
        await tx.query(MEMORY_SQL.rejectRecord, [...env, candidacy.record]);
        await tx.query(MEMORY_SQL.settleCandidacy, [
          ...env,
          candidacy.id,
          'rejected',
          at,
          settling.reason ?? null,
        ]);
        await tx.query(MEMORY_SQL.savepoint);
        try {
          await release(tx, environment, { plane: 'memory', id: candidacy.id });
          await tx.query(MEMORY_SQL.releaseSavepoint);
        } catch {
          // BR-MC-27: a failed release never blocks the rejection; the sweep retries it.
          await tx.query(MEMORY_SQL.rollbackToSavepoint);
          await tx.query(MEMORY_SQL.setReleasePending, [...env, candidacy.id, true]);
        }
      }
      return { kind: 'settled' as const, approval };
    });
  } catch (error) {
    if (error instanceof Refused) return { kind: error.kind };
    if (error instanceof NotSettled) {
      // BR-MC-23: the act stays recorded by its own attribution record (PF FR-025).
      await deps.store.transaction((tx) => recordAttribution(tx, attribution));
      return { kind: 'not_settled' };
    }
    throw error;
  }
}
