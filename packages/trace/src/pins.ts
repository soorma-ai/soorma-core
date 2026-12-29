// SPDX-License-Identifier: FSL-1.1-ALv2
//
// Citation pins (M2 U5 trace-control; BR-TC-18 to 23; NFR-TC-12): internal, with no surface and no
// principal, each in the caller's transaction (Memory's or Eval's, later units). A pin holds a
// recorded span for a citing record until released; ancestors are derived, never stored. No
// attribution record is written for either (C-2): the citing record's own operation is attributed
// by its plane. Every statement keys on E; the pin and the release take the transaction's time
// (CG-TC-D7 A). A store failure throws UnavailableError, and the caller's transaction rolls back.
import { environmentParams, newRecordId } from '@soorma/env-store';
import type { Queryable } from '@soorma/service-kit';
import { CONTROL_SQL } from './sql.ts';
import type { Environment } from './stamp.ts';

/** A recorded span: its trace and span identifiers. */
export interface SpanRef {
  readonly traceId: string;
  readonly spanId: string;
}

/** The record citing the span (BR-TC-18): its plane and its identifier there. */
export interface CitingRecord {
  readonly plane: 'memory' | 'eval';
  readonly id: string;
}

/** `pinned`: every span is held for the citing record; `absent`: one is not recorded in E, nothing created. */
export type PinOutcome = 'pinned' | 'absent';

const PLANES = new Set(['memory', 'eval']);

/** The citing record as trace_pins' CHECKs accept it: a caller defect is refused before any statement. */
function checkCiting(citing: CitingRecord): void {
  if (!PLANES.has(citing.plane)) throw new RangeError('the citing plane is memory or eval');
  if (citing.id.length < 1 || citing.id.length > 128) {
    throw new RangeError('the citing identifier is 1 to 128 characters');
  }
}

/**
 * BR-TC-19: every span must be an item recorded in E, otherwise `absent` and nothing is created
 * for any; otherwise one held pin per span not already held for the citing record, and `pinned`. A
 * repeat for a held pin is a no-op. One existence check and one multi-row insert for any number of
 * spans, the rows sorted by (trace, span) so racing citations lock in one order (NFR-TC-12). An empty
 * list is a caller defect: RangeError, no statement (CG-TC-D6 A).
 */
export async function pin(
  tx: Queryable,
  environment: Environment,
  spans: readonly SpanRef[],
  citing: CitingRecord,
): Promise<PinOutcome> {
  if (spans.length === 0) throw new RangeError('a pin names at least one span');
  checkCiting(citing);
  const byKey = new Map<string, SpanRef>();
  for (const span of spans) byKey.set(`${span.traceId}\u0000${span.spanId}`, span);
  const sorted = [...byKey.values()].sort(
    (a, b) =>
      (a.traceId < b.traceId ? -1 : a.traceId > b.traceId ? 1 : 0) ||
      (a.spanId < b.spanId ? -1 : a.spanId > b.spanId ? 1 : 0),
  );
  const env = environmentParams(environment);
  const traces = sorted.map((s) => s.traceId);
  const spanIds = sorted.map((s) => s.spanId);
  const [recorded] = await tx.query<{ n: number }>(CONTROL_SQL.recordedSpans, [
    ...env,
    traces,
    spanIds,
  ]);
  if (!recorded || recorded.n !== sorted.length) return 'absent';
  await tx.query(CONTROL_SQL.insertPins, [
    ...env,
    sorted.map(() => newRecordId()),
    traces,
    spanIds,
    citing.plane,
    citing.id,
  ]);
  return 'pinned';
}

/**
 * BR-TC-20: releases every held pin of the citing record, and answers how many; none is not an
 * error. A released pin is never held again; a new citation pins anew.
 */
export async function release(
  tx: Queryable,
  environment: Environment,
  citing: CitingRecord,
): Promise<number> {
  checkCiting(citing);
  const rows = await tx.query(CONTROL_SQL.releasePins, [
    ...environmentParams(environment),
    citing.plane,
    citing.id,
  ]);
  return rows.length;
}

/**
 * BR-TC-21: whether (trace, span) is kept in E: a held pin is on it or on a descendant. One
 * recursive query up the parent links from each held pin, stopping at a parent not recorded in E
 * and at a span already visited. With expiry Out, it is the seam expiry will call.
 */
export async function isKept(
  tx: Queryable,
  environment: Environment,
  traceId: string,
  spanId: string,
): Promise<boolean> {
  const [row] = await tx.query<{ kept: boolean }>(CONTROL_SQL.isKept, [
    ...environmentParams(environment),
    traceId,
    spanId,
  ]);
  return row?.kept === true;
}
