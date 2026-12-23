// SPDX-License-Identifier: FSL-1.1-ALv2
//
// The accepted-identifier set (BR-ACC-01 to 03; M1-FR-15), widened by M2 U3
// identity-control (BR-IC-01 to 05): the plane-declared flat identifiers and
// the two plane-declared parameterised families, defined once, here. Tenant-
// defined identifiers stay refused (#24 open; GAP-INT-006), and widening is
// additive (pre-release statement 4). The schema accepts any well-formed
// identifier (BR-ACC-02), so acceptance is checked in code. Flat identifiers
// are matched literally, never by pattern; a family member is its declared
// prefix followed by a DomainName, never asked of a plane otherwise (IC-Q7 A).

/** PF's seven and ID's two (M1), then the thirteen M2's In operations declare (BR-IC-01). */
export const ACCEPTED_PERMISSIONS: readonly string[] = Object.freeze([
  'agent:register',
  'credential:revoke',
  'agent:retire',
  'grant:human',
  'event:publish',
  'event:subscribe',
  'attribution:read',
  'human:manage',
  'agent:delegate',
  'trace:read',
  'trace:configure',
  'memory:write',
  'memory:read',
  'memory:propose',
  'memory:domain-manage',
  'eval:domain-manage',
  'eval:define',
  'eval:run',
  'eval:score',
  'eval:compare',
  'eval:read',
  'eval:reference-read',
]);

const ACCEPTED = new Set(ACCEPTED_PERMISSIONS);

/** A plane-declared parameterised family (BR-IC-02): its prefix and declaring plane. */
export interface PermissionFamily {
  readonly prefix: string;
  readonly plane: 'memory' | 'eval';
}

/** Memory's approval family (MEM FR-025, 026) and Eval's reference family (EVAL FR-016, 019). */
export const PERMISSION_FAMILIES: readonly PermissionFamily[] = Object.freeze([
  Object.freeze({ prefix: 'memory:approve:', plane: 'memory' } as const),
  Object.freeze({ prefix: 'eval:reference:', plane: 'eval' } as const),
]);

/** The contract's DomainName (components.openapi.yaml; U1 BR-WC2-27), a family's parameter. */
export const DOMAIN_NAME = Object.freeze({
  pattern: /^[a-z][a-z0-9._-]*$/,
  minLength: 1,
  maxLength: 64,
});

function isDomainName(value: string): boolean {
  return (
    value.length >= DOMAIN_NAME.minLength &&
    value.length <= DOMAIN_NAME.maxLength &&
    DOMAIN_NAME.pattern.test(value)
  );
}

/** What an identifier is to P4 (BR-IC-03). */
export type Acceptance =
  | { readonly kind: 'flat' }
  | { readonly kind: 'family'; readonly family: string; readonly parameter: string }
  | { readonly kind: 'unknown' };

/** Flat, a well-formed family member, or unknown (BR-IC-03). It reads nothing. */
export function accept(identifier: string): Acceptance {
  if (ACCEPTED.has(identifier)) return { kind: 'flat' };
  for (const { prefix } of PERMISSION_FAMILIES)
    if (identifier.startsWith(prefix)) {
      const parameter = identifier.slice(prefix.length);
      return isDomainName(parameter)
        ? { kind: 'family', family: prefix, parameter }
        : { kind: 'unknown' };
    }
  return { kind: 'unknown' };
}

/** At most this many pointers on unknown_permission (D-EHA-06). */
export const MAX_UNACCEPTED_POINTERS = 10;

/**
 * The positions of identifiers `accept` calls unknown, in order, at most 10:
 * the pointers of `unknown_permission` (`/permissions/{i}`).
 */
export function unacceptedPositions(permissions: readonly string[]): number[] {
  const out: number[] = [];
  for (const [i, p] of permissions.entries()) {
    if (accept(p).kind === 'unknown') out.push(i);
    if (out.length === MAX_UNACCEPTED_POINTERS) break;
  }
  return out;
}
