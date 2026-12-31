// SPDX-License-Identifier: FSL-1.1-ALv2
//
// The promotion-approval seam's built-in default (M2 U6 memory-control; BR-MC-37, 38; MEM §12):
// single actor. Every act core calls it for is already authorized, so it settles in the act's own
// direction. Its stable identifier is written as each approval record's *Decided by*. No
// configuration selects an implementation (PI-Q1 B): S2 wires this default, and tests inject
// another through the acts' dependencies.
import type { PromotionApproval, SettleInput, Settlement } from '@soorma/promotion-approval-seam';

/** The single-actor default's stable identifier (MC-Q9 A). */
export const SINGLE_ACTOR = 'core.single-actor.v1';

/** Settles every authorized act in its own direction. */
export const singleActorDefault: PromotionApproval = Object.freeze({
  settle: (input: SettleInput): Promise<Settlement> =>
    Promise.resolve(input.act.kind === 'approve' ? 'settled-approved' : 'settled-rejected'),
});

/** An implementation, with the identifier its approval records name (MEM §12 *Selected by*). */
export interface Promotion {
  readonly seam: PromotionApproval;
  readonly decidedBy: string;
}

/** What S2 wires (BR-MC-38): the single-actor default, as `core.single-actor.v1`. */
export const SINGLE_ACTOR_PROMOTION: Promotion = Object.freeze({
  seam: singleActorDefault,
  decidedBy: SINGLE_ACTOR,
});
