// SPDX-License-Identifier: FSL-1.1-ALv2
//
// The reaches answer (M2 U5 trace-control; BR-TC-25, 26; OBS FR-022): who may read a span, for
// Memory and Eval to enforce on a citation (later units). reachesSpan asks P11's containment of a
// trace read, trace:read in M2, in the effective set the caller computed under its own origin, and
// never widens it (I5); it reads nothing in M2, and its (E, span) are the seam for
// trace:read-sponsored. P11 is a parameter, typed structurally, so this package takes no workspace
// dependency on it. spanExists is keyed on E. The caller combines the two into one answer.
import { environmentParams } from '@soorma/env-store';
import type { Queryable } from '@soorma/service-kit';
import type { SpanRef } from './pins.ts';
import { CONTROL_SQL } from './sql.ts';
import type { Environment } from './stamp.ts';

/** P11's containment (`PolicyDecision.contains`), as reachesSpan calls it. */
export interface Containment {
  contains(effectiveSet: ReadonlySet<string>, requiredSet: ReadonlySet<string>): boolean;
}

/** The trace read that reaches every item in E in M2 (BR-TC-14, 25). */
const TRACE_READ: ReadonlySet<string> = new Set(['trace:read']);

/** BR-TC-25: whether a citer with `effectiveSet` may read `span` in `environment`. */
export function reachesSpan(
  environment: Environment,
  span: SpanRef,
  effectiveSet: ReadonlySet<string>,
  policy: Containment,
): boolean {
  // The seam for trace:read-sponsored (Out in M2): that read will consult the span's logical agent.
  void environment;
  void span;
  return policy.contains(effectiveSet, TRACE_READ);
}

/** BR-TC-26: whether an item is recorded in E for (trace, span); a span of E2 is false in E. */
export async function spanExists(
  tx: Queryable,
  environment: Environment,
  span: SpanRef,
): Promise<boolean> {
  const [row] = await tx.query<{ exists: boolean }>(CONTROL_SQL.spanExists, [
    ...environmentParams(environment),
    span.traceId,
    span.spanId,
  ]);
  return row?.exists === true;
}
