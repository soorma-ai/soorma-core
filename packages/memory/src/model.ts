// SPDX-License-Identifier: FSL-1.1-ALv2
//
// The values @soorma/memory's functions take and return (domain-entities §1, §2): the domain's
// own shapes, principals as their identifiers and times as Dates. S2 maps them to the contract's
// wire shapes (G5). Every function takes the environment from its caller, which S2 takes from the
// verified credential only (I3; O4), never from a request.
import type { EnvironmentRef } from '@soorma/policy-decision-seam';
import type { Clock, Store } from '@soorma/service-kit';

export type Environment = EnvironmentRef;

/** The verified human and the environment credential presented (S2's HC path). */
export interface Human {
  readonly principal: string;
  readonly credential: { readonly kind: 'environmentCredential'; readonly id: string };
}

/** What every principal's operation needs: E's store as S2's role, and the clock. */
export interface MemoryDeps {
  readonly store: Store;
  readonly clock: Clock;
}

/** A request's common inputs: the environment, the human, the request identifier. */
export interface HumanRequest {
  readonly environment: Environment;
  readonly human: Human;
  readonly requestId?: string;
}

/** A page of a list (NFR-MC-09): its items, and a cursor when more follow. */
export interface Page<T> {
  readonly items: readonly T[];
  readonly nextCursor?: string;
}

/** A list request's paging inputs (NFR-MC-09): `limit` 1 to 512, absent 512; the cursor sent back. */
export interface Paging {
  readonly cursor?: string;
  readonly limit?: number;
}

/** Who granted a grant (U3's GrantedBy): the configuration, or a principal with its credential. */
export type GrantedBy =
  | { readonly kind: 'configuration' }
  | { readonly kind: 'principal'; readonly principal: string; readonly credential: string };

/** One grant that held the approver's memory:approve:{D} at the act (domain-entities §1.6). */
export interface GrantProvenanceEntry {
  readonly grant: string;
  readonly grantedBy: GrantedBy;
  readonly grantedAt: Date;
  readonly selfGrant: boolean;
}

/** An approval record (domain-entities §1.5, §2; BR-MC-31): immutable, §7a's attributes only. */
export interface ApprovalRecord {
  readonly id: string;
  readonly record: string;
  /** Null only on a later curated-write or deprecation record, which M2 does not write. */
  readonly candidacy: string | null;
  readonly outcome: 'approved' | 'rejected' | 'deprecated';
  readonly domain: string;
  /** The approving human's principal. */
  readonly approver: string;
  /** Every grant holding the permission at the act, ordered; never empty (GAP-MC-001's interim). */
  readonly grantProvenance: readonly GrantProvenanceEntry[];
  /** The promotion-approval implementation that settled the act; null on a deprecation. */
  readonly decidedBy: string | null;
  readonly recordedAt: Date;
  /** The act's attribution record. */
  readonly attribution: string;
}
