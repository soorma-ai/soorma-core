// SPDX-License-Identifier: FSL-1.1-ALv2
//
// The grant:human ceiling over plane-declared family members (M2 U3
// identity-control; BR-IC-11 to 13; NFR-IC-09; ID FR-015 v1.1). A family member
// is valid in E exactly while its declaring plane registers its parameter
// there, active, so the ceiling asks that plane.
// - FamilyValidity is the interface P4 defines and each declaring plane
//   implements; P4 links no plane (U6 and U8 wire theirs; DO-10). Asked
//   internally, with no principal, writing no attribution record (C-2)
// - One question per distinct (family, parameter), one at a time, all under
//   one deadline of 1 second for the grant: a member not answered in time, a
//   thrown error, an answer that is not one of the three, or a family with no
//   wiring is no-answer, never a pass
// - Any no is unknown_permission at every position answered no (request
//   order, at most 10); otherwise any no-answer is unavailable; all yes is ok
import type { EnvironmentRef } from '@soorma/policy-decision-seam';
import { globalTimers, type Timers } from '@soorma/service-kit';
import { accept, MAX_UNACCEPTED_POINTERS } from './accepted.ts';

/** A declaring plane's answer for one parameter in E (BR-IC-12). */
export type Validity = 'yes' | 'no' | 'no-answer';

/** What each declaring plane implements (BR-IC-12): asked with no principal. */
export interface FamilyValidity {
  isValid(environment: EnvironmentRef, parameter: string): Promise<Validity>;
}

/** Each declared family's implementation, by its prefix (BR-IC-13). */
export type FamilyWiring = ReadonlyMap<string, FamilyValidity>;

export type CeilingOutcome =
  | { readonly kind: 'ok' }
  | { readonly kind: 'no'; readonly positions: readonly number[] }
  | { readonly kind: 'no-answer' };

/** One deadline for all of a grant's questions (NFR-IC-09). */
export const FAMILY_CHECK_DEADLINE_MS = 1000;

/** Until U6 (Memory) and U8 (Eval) wire theirs: every family grant is unavailable (BR-IC-13). */
export const PLANE_NOT_BUILT: FamilyValidity = Object.freeze({
  isValid: (): Promise<Validity> => Promise.resolve('no-answer' as const),
});

async function ask(
  implementation: FamilyValidity,
  environment: EnvironmentRef,
  parameter: string,
): Promise<Validity> {
  try {
    const answer: unknown = await implementation.isValid(environment, parameter);
    return answer === 'yes' || answer === 'no' ? answer : 'no-answer';
  } catch {
    return 'no-answer';
  }
}

/** BR-IC-11: the ceiling for a grant's identifiers in E, before the write. */
export async function checkGrantCeiling(
  environment: EnvironmentRef,
  permissions: readonly string[],
  wiring: FamilyWiring,
  options: { deadlineMs?: number; timers?: Timers } = {},
): Promise<CeilingOutcome> {
  const members = new Map<string, { family: string; parameter: string }>();
  for (const p of permissions) {
    const a = accept(p);
    if (a.kind === 'family' && !members.has(p))
      members.set(p, { family: a.family, parameter: a.parameter });
  }
  if (members.size === 0) return { kind: 'ok' };

  const timers = options.timers ?? globalTimers;
  let expired = false;
  let handle: unknown;
  const deadline = new Promise<Validity>((resolve) => {
    handle = timers.set(() => {
      expired = true;
      resolve('no-answer');
    }, options.deadlineMs ?? FAMILY_CHECK_DEADLINE_MS);
  });
  const answers = new Map<string, Validity>();
  try {
    for (const [identifier, { family, parameter }] of members) {
      const implementation = wiring.get(family);
      answers.set(
        identifier,
        expired || !implementation
          ? 'no-answer'
          : await Promise.race([ask(implementation, environment, parameter), deadline]),
      );
    }
  } finally {
    timers.clear(handle);
  }

  const positions = permissions
    .flatMap((p, i) => (answers.get(p) === 'no' ? [i] : []))
    .slice(0, MAX_UNACCEPTED_POINTERS);
  if (positions.length > 0) return { kind: 'no', positions };
  for (const answer of answers.values()) if (answer !== 'yes') return { kind: 'no-answer' };
  return { kind: 'ok' };
}
