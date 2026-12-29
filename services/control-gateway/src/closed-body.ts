// SPDX-License-Identifier: FSL-1.1-ALv2
//
// M2 U5 (CG-TC-B1 A; RV145-Q1 A): S2's one helper for a closed body's schema
// failures. An undefined top-level member is `unknown_field` at its pointer:
// every such member first and alone, ordered by pointer (code unit), at most
// 10. Any other failure is `malformed_request` with the validator's errors.
// setTraceSettings and readTraces call it; M1's and U3's operations do not, and
// answer every schema failure `malformed_request` as merged (a later item,
// recorded in aidlc-state.md). Another S2 operation can adopt it.
import { ProblemError, type FieldError } from '@soorma/perimeter';

/** At most this many entries in errors[] (U1 BR-ERR; D-AR-03). */
const MAX_POINTERS = 10;

const escapePointer = (segment: string): string => segment.replace(/~/g, '~0').replace(/\//g, '~1');

/** The Problem for a body's schema failures, or undefined when there are none. */
export function judgeClosedBody(
  members: readonly string[],
  value: unknown,
  errors: FieldError[],
): ProblemError | undefined {
  if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
    const defined = new Set(members);
    const unknown = Object.keys(value)
      .filter((member) => !defined.has(member))
      .map((member) => `/${escapePointer(member)}`)
      .sort()
      .slice(0, MAX_POINTERS);
    if (unknown.length > 0)
      return new ProblemError('unknown_field', {
        errors: unknown.map((pointer) => ({ pointer, detail: 'Not a member of this request' })),
      });
  }
  if (errors.length > 0) return new ProblemError('malformed_request', { errors });
  return undefined;
}
