// SPDX-License-Identifier: FSL-1.1-ALv2
//
// The human-only class (U3 D-AE-03; PF §8b, FR-016; ID FR-013; ID OB-16):
// the permissions the plane PRDs declare human-only. Never an agent's,
// whatever its standing set holds. **One definition**: P3 refuses them at
// evaluation (defence in depth), and U5's registration check imports this
// module, never a copy. A later plane PRD declaring another adds it here.
//
// M2 U3 identity-control (BR-IC-04; RV14-Q1 A): M2's five flat identifiers
// join M1's three, matched literally; and every identifier starting with a
// plane-declared family prefix is human-only, whatever follows, well formed or
// not (P4's PERMISSION_FAMILIES names the same prefixes, and its tests assert
// that they agree: P4 may not depend on P3 at run time). It reads nothing.
export const HUMAN_ONLY_PERMISSIONS: readonly string[] = Object.freeze([
  'grant:human',
  'human:manage',
  'agent:delegate',
  'trace:configure',
  'memory:domain-manage',
  'eval:domain-manage',
  'eval:define',
  'memory:inspect',
]);

/** Memory's approval family and Eval's reference family: every member is human-only. */
export const HUMAN_ONLY_PREFIXES: readonly string[] = Object.freeze([
  'memory:approve:',
  'eval:reference:',
]);

const FLAT = new Set(HUMAN_ONLY_PERMISSIONS);

/** Whether `identifier` is in the human-only class (BR-IC-04). */
export function isHumanOnly(identifier: string): boolean {
  return FLAT.has(identifier) || HUMAN_ONLY_PREFIXES.some((p) => identifier.startsWith(p));
}
