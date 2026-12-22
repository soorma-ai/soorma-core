// SPDX-License-Identifier: FSL-1.1-ALv2
//
// The registration request's own sets (U5 D-AR-10; BR-RQ-03, 04), decided
// before any state is read (check-order step 6):
// - humanOnly: the standing set's members in the human-only class, which has
//   one definition, isHumanOnly (U3 D-AE-03; M2 U3 BR-IC-04). Never a copy
// - humanOnlyDeclared: the re-broadening declaration's members in the class
//   (M2 U3 BR-IC-07: the class is checked over both sets, before acceptance)
// - outsideStanding: the declaration's members the standing set does not
//   contain, by the seam's containment (PF FR-019), never a local comparison
// Each is an index list, in request order: the pointers of
// human_only_permission and declaration_outside_standing.
import type { PermissionId, PolicyDecision } from '@soorma/policy-decision-seam';
import { isHumanOnly } from './human-only.ts';

export interface RegistrationRequestCheck {
  readonly humanOnly: readonly number[];
  readonly humanOnlyDeclared: readonly number[];
  readonly outsideStanding: readonly number[];
}

export function checkRegistrationRequest(input: {
  readonly policy: PolicyDecision;
  readonly standing: readonly PermissionId[];
  readonly declared: readonly PermissionId[];
}): RegistrationRequestCheck {
  const standing = new Set(input.standing);
  return {
    humanOnly: input.standing.flatMap((p, i) => (isHumanOnly(p) ? [i] : [])),
    humanOnlyDeclared: input.declared.flatMap((p, i) => (isHumanOnly(p) ? [i] : [])),
    outsideStanding: input.declared.flatMap((p, i) =>
      input.policy.contains(standing, new Set([p])) ? [] : [i],
    ),
  };
}
