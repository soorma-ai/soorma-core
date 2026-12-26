// SPDX-License-Identifier: FSL-1.1-ALv2
//
// Eval's internal read (BR-TD-30; OBS FR-025): traceFactsForEval(E, trace),
// with no principal, no surface and no attribution record, in E only, never
// content. One query keyed on (E, trace). rootSubmittingInstance is the
// instance stamped on the trace's root item (no parentSpanId) when exactly one
// parentless item is recorded; with none, or more than one, it is absent
// (CG-TD-C4 B), which Eval's binding refuses. A store failure is thrown: no
// answer, which the caller treats as refusing.
import { environmentParams } from '@soorma/env-store';
import type { Queryable } from '@soorma/service-kit';
import { SQL } from './sql.ts';
import type { Environment } from './stamp.ts';

export interface TraceFacts {
  readonly rootSubmittingInstance?: string;
  /** The distinct logical agents stamped on the trace's items, sorted. */
  readonly actingAgents: readonly string[];
  /** The earliest recorded at among the trace's items. */
  readonly ingested: Date;
}

/** The trace's facts, or undefined when no item of it is recorded in E. */
export async function traceFactsForEval(
  store: Queryable,
  environment: Environment,
  traceId: string,
): Promise<TraceFacts | undefined> {
  const [row] = await store.query<{
    items: number;
    roots: number;
    root_instance: string | null;
    agents: string[] | null;
    ingested: Date | null;
  }>(SQL.traceFacts, [...environmentParams(environment), traceId]);
  if (!row || row.items === 0 || row.ingested === null) return undefined;
  return {
    ...(row.roots === 1 && row.root_instance !== null
      ? { rootSubmittingInstance: row.root_instance }
      : {}),
    actingAgents: [...(row.agents ?? [])].sort(),
    ingested: row.ingested,
  };
}
