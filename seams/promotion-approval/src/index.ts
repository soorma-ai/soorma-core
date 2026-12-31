// SPDX-License-Identifier: Apache-2.0
//
// The promotion-approval seam (MEM §12 *Seam: Promotion Approval*; M2-FR-25; M2 U6 BR-MC-36).
// Type definitions only: no code, no configuration selection. The built-in default, single
// actor (`core.single-actor.v1`), is @soorma/memory's `singleActorDefault` (BR-MC-37).
//
// Core calls `settle` only after an approve or reject act is authorized and the candidacy found
// open (BR-MC-17, 18, 24), with references and platform facts in one environment, never the
// record's content (I9). The seam decides no authority: it can withhold a settlement, never grant
// one. Core treats a throw, no answer within its deadline, or an answer in the other direction as
// not settled (BR-MC-20), and takes the tier and scope from the act, never from the seam.

/** The seam's answer (domain-entities §1.6): settled in the act's direction, or not settled. */
export type Settlement = 'settled-approved' | 'settled-rejected' | 'not-settled';

/** The act being settled: an approval with its target tier, or a rejection with its optional reason. */
export type SettleAct =
  | { readonly kind: 'approve'; readonly tier: 'semantic' | 'procedural' }
  | { readonly kind: 'reject'; readonly reason?: string };

/** What core passes (domain-entities §1.6; MEM §12 *Interface*): references and platform facts only. */
export interface SettleInput {
  /** The environment the act is in; every reference below is in it. */
  readonly environment: {
    readonly organization: string;
    readonly project: string;
    readonly environment: string;
  };
  /** The candidacy's identifier. */
  readonly candidacy: string;
  /** The candidate record's identifier. */
  readonly record: string;
  /** The knowledge domain D. */
  readonly domain: string;
  readonly act: SettleAct;
  /** The acting human. */
  readonly approver: { readonly principal: string };
  /** The act's attribution record, allocated before the seam is called. */
  readonly actAttribution: string;
  /** The writer's logical agent and its sponsor. */
  readonly writer: { readonly logicalAgent: string; readonly sponsor: string };
  /** The proposal's attribution record (its origin and chain). */
  readonly proposalAttribution: string;
}

/** A promotion-approval implementation (MEM §12). */
export interface PromotionApproval {
  settle(input: SettleInput): Promise<Settlement>;
}
