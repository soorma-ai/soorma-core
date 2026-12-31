// SPDX-License-Identifier: FSL-1.1-ALv2
//
// A domain's approval history (M2 U6 memory-control; BR-MC-32, 33, 45; MEM FR-021, FR-022), after
// S2's step 9 (memory:approve:{D}, D in the path). Every approval record in D, by recorded at then
// id, cursor-paged; each an unchanged ApprovalRecord, its grant provenance as captured at the act
// and never resolved again (FR-021), with its candidacy's rejection reason where one was given
// (RV176-Q4 A; GAP-MC-002's interim build). One readApprovalHistory record in the read's transaction.
import { recordAttribution } from '@soorma/attribution';
import { environmentParams, newRecordId } from '@soorma/env-store';
import { positionFrom, type CursorBinding } from './cursor.ts';
import { isDomainName } from './domains.ts';
import type {
  ApprovalRecord,
  GrantedBy,
  GrantProvenanceEntry,
  HumanRequest,
  MemoryDeps,
  Page,
  Paging,
} from './model.ts';
import { limitOf, pageOf } from './paging.ts';
import { MEMORY_SQL } from './sql.ts';

/** A history entry (domain-entities §2): the approval record, and the rejection's reason if any. */
export interface ApprovalHistoryEntry {
  readonly approvalRecord: ApprovalRecord;
  readonly rejectionReason?: string;
}

const MICROS = /^(0|[1-9][0-9]*)$/;
const RECORD_ID = /^[A-Za-z0-9_-]{22}$/;

interface ApprovalRow {
  id: string;
  record: string;
  candidacy: string | null;
  outcome: ApprovalRecord['outcome'];
  domain: string;
  approver: string;
  grant_provenance: {
    grant: string;
    grantedBy: GrantedBy;
    grantedAt: string;
    selfGrant: boolean;
  }[];
  decided_by: string | null;
  recorded_at: Date;
  attribution_ref: string;
  recorded_us: string;
  reject_reason: string | null;
}

function entryOf(row: ApprovalRow): ApprovalHistoryEntry {
  const grantProvenance: GrantProvenanceEntry[] = row.grant_provenance.map((g) => ({
    grant: g.grant,
    grantedBy: g.grantedBy,
    grantedAt: new Date(g.grantedAt),
    selfGrant: g.selfGrant,
  }));
  const approvalRecord: ApprovalRecord = {
    id: row.id,
    record: row.record,
    candidacy: row.candidacy,
    outcome: row.outcome,
    domain: row.domain,
    approver: row.approver,
    grantProvenance,
    decidedBy: row.decided_by,
    recordedAt: row.recorded_at,
    attribution: row.attribution_ref,
  };
  return row.reject_reason === null
    ? { approvalRecord }
    : { approvalRecord, rejectionReason: row.reject_reason };
}

/** BR-MC-33: a page of D's approval history; one readApprovalHistory record. */
export async function approvalHistory(
  deps: MemoryDeps,
  request: HumanRequest & Paging & { readonly domain: string },
): Promise<Page<ApprovalHistoryEntry>> {
  if (!isDomainName(request.domain))
    throw new RangeError('a domain name is the contract’s DomainName');
  const limit = limitOf(request.limit);
  const binding: CursorBinding = {
    environment: request.environment,
    principal: request.human.principal,
    selection: ['readApprovalHistory', request.domain],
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
    const rows = await tx.query<ApprovalRow>(MEMORY_SQL.listApprovals, [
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
      operation: 'readApprovalHistory',
      actor: {
        kind: 'human',
        principal: request.human.principal,
        credential: request.human.credential,
      },
      target: { kind: 'knowledgeDomain', id: request.domain },
    });
    return pageOf(rows, limit, entryOf, (row) => [row.recorded_us, row.id], binding);
  });
}
