// SPDX-License-Identifier: FSL-1.1-ALv2
//
// The release-pending sweep's pass (M2 U6 memory-control; BR-MC-28, 29; NFR-MC-15; RV175-Q1 B). A
// rejection whose pin release failed is committed with release_pending (BR-MC-27); a pass retries
// at most 64 of them in E, each in its own transaction: the next pending candidacy not yet tried
// in this pass, locked FOR UPDATE SKIP LOCKED (so S2's replicas never take the same one), U5's
// release, then release_pending false. A failure rolls that one back and leaves it pending for the
// next pass. Internal, with no principal: no attribution record (C-2; BR-MC-29). S2's timer runs a
// pass at start and 60 s after each ends, and logs the counts (G5).
import { environmentParams } from '@soorma/env-store';
import type { Store } from '@soorma/service-kit';
import { release } from '@soorma/trace';
import type { Environment } from './model.ts';
import { MEMORY_SQL } from './sql.ts';

/** The most candidacies one pass releases (NFR-MC-15). */
export const SWEEP_BATCH = 64;

/** What one pass did: how many released, how many failed and left pending. */
export interface SweepPass {
  readonly released: number;
  readonly failed: number;
}

/** No pending candidacy is left for this pass to take. */
class NonePending extends Error {}

/** One pass over E's pending releases. */
export async function releasePending(
  deps: { readonly store: Store },
  environment: Environment,
): Promise<SweepPass> {
  const env = environmentParams(environment);
  const tried: string[] = [];
  let released = 0;
  let failed = 0;
  while (tried.length < SWEEP_BATCH) {
    let id: string | undefined;
    try {
      await deps.store.transaction(async (tx) => {
        const [row] = await tx.query<{ id: string }>(MEMORY_SQL.nextPending, [...env, tried]);
        if (!row) throw new NonePending();
        id = row.id;
        await release(tx, environment, { plane: 'memory', id: row.id });
        await tx.query(MEMORY_SQL.setReleasePending, [...env, row.id, false]);
      });
      released += 1;
    } catch (error) {
      if (error instanceof NonePending) break;
      // The store refused or failed: left pending; a failure before a candidacy was taken ends the pass.
      if (id === undefined) throw error;
      failed += 1;
    }
    if (id !== undefined) tried.push(id);
  }
  return { released, failed };
}
