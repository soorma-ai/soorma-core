// SPDX-License-Identifier: FSL-1.1-ALv2
//
// The memory family's grant validity (M2 U6 memory-control; BR-MC-07 to 09, 47; MEM FR-026; ID
// FR-015 v1.1): U3's FamilyValidity for `memory:approve:`, in-process over E's store (MC-Q10 A).
// A member is valid exactly while its domain is registered and active in E (domainActive); a
// store failure is no-answer, never a pass, and U3's checkGrantCeiling turns it into unavailable,
// as no answer within its deadline. Asked with no principal, it writes no attribution record
// (C-2). S2 wires it for this family only (G5); `eval:reference:` keeps PLANE_NOT_BUILT until U8.
import type { FamilyValidity, Validity } from '@soorma/registry';
import type { Queryable } from '@soorma/service-kit';
import { domainActive } from './domains.ts';
import type { Environment } from './model.ts';

export function memoryFamilyValidity(store: Queryable): FamilyValidity {
  return Object.freeze({
    async isValid(environment: Environment, parameter: string): Promise<Validity> {
      try {
        return await domainActive(store, environment, parameter);
      } catch {
        return 'no-answer';
      }
    },
  });
}
