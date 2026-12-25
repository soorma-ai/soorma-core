// SPDX-License-Identifier: FSL-1.1-ALv2
//
// Span submission's ingest (BR-TD-13 to 22), called by S5 after its edge
// checks (BR-TD-02 to 04) with the verified credential's agent. The judge runs
// first, outside the store; then one transaction (BR-TD-17) at one clock time:
// the settings in effect, sampling and capture over the accepted items, the
// identity rule with every recorded item, and one attribution record (operation
// submitSpans; the agent with its instance, the sponsor as of the write and the
// credential presented; no chain, origin or re-broadening, BR-TD-18). A store,
// settings or attribution failure rolls back whole and is thrown: nothing
// recorded, no record, no result (BR-TD-19). Drops are logged after the commit,
// by pointer only (BR-TD-10, 31).
import { recordAttribution } from '@soorma/attribution';
import { newRecordId, withTransaction } from '@soorma/env-store';
import type { Clock, Queryable, Store } from '@soorma/service-kit';
import { capture, contentStateOf } from './capture.ts';
import { recordUnderIdentityRule, type Candidate } from './identity.ts';
import { createJudge, type DropWarning, type Judge } from './judge.ts';
import { keepTrace } from './sampling.ts';
import { settingsInEffect, type Settings } from './settings.ts';
import { stampsFor, type Environment, type Submitter } from './stamp.ts';

export interface Submission {
  readonly requestId?: string;
  /** S5's one environment, E. */
  readonly environment: Environment;
  /** The verified credential's agent, and the credential presented. */
  readonly agent: Submitter & {
    readonly credential: { readonly kind: string; readonly id: string };
  };
  /** The declared span contract version, accepted at S5's edge. */
  readonly spanContractVersion: number;
  /** The parsed body, past S5's parse boundary (BR-TD-03). */
  readonly body: unknown;
}

/** A rejected entry (BR-TD-07): its pointer, its one reason, its identifiers when well-formed. */
export interface RejectedEntry {
  readonly pointer: string;
  readonly reason: string;
  readonly traceId?: string;
  readonly spanId?: string;
}

export interface SubmissionResult {
  readonly accepted: number;
  readonly rejected: readonly RejectedEntry[];
  readonly droppedBySampling: number;
  readonly alreadyRecorded: number;
  readonly settings: Settings;
}

/** Where ingest's drop warnings go: a pointer and what was dropped, never a value. */
export interface IngestLog {
  dropped(requestId: string | undefined, warning: DropWarning): void;
}

export interface IngestDeps {
  /** E's store, as soorma_env_plane. */
  readonly store: Store;
  readonly clock: Clock;
  /** The agent's sponsor as of the write, read in the transaction (S5 passes the registry's). */
  readonly sponsorOf: (
    tx: Queryable,
    environment: Environment,
    agent: string,
  ) => Promise<string | undefined>;
  readonly log: IngestLog;
  readonly judge?: Judge;
}

let defaultJudge: Judge | undefined;

export async function ingest(deps: IngestDeps, submission: Submission): Promise<SubmissionResult> {
  const { environment, agent, requestId } = submission;
  const judge = deps.judge ?? (defaultJudge ??= createJudge());
  const warnings: DropWarning[] = [];
  const judged = judge.judge(submission.body, submission.spanContractVersion, (w) =>
    warnings.push(w),
  );

  const result = await withTransaction(deps.store, async (tx) => {
    const now = deps.clock.now();
    const settings = await settingsInEffect(tx, environment, now);

    let droppedBySampling = 0;
    const kept: { index: number; candidate: Candidate }[] = [];
    for (const o of judged) {
      if (o.outcome !== 'accepted') continue;
      if (!keepTrace(o.traceId, settings.sampling.threshold)) {
        droppedBySampling += 1;
        continue;
      }
      kept.push({
        index: o.index,
        candidate: {
          traceId: o.traceId,
          spanId: o.spanId,
          kind: o.kind,
          item: capture(o.item, settings.capture).item,
        },
      });
    }

    const stamps = stampsFor(
      environment,
      agent,
      contentStateOf(settings.capture),
      now,
      submission.spanContractVersion,
    );
    const outcomes = await recordUnderIdentityRule(tx, {
      environment,
      stamps,
      candidates: kept.map((k) => k.candidate),
    });

    const sponsor = await deps.sponsorOf(tx, environment, agent.registration);
    // A verified agent always has its registration (never deleted), as S4 holds.
    if (sponsor === undefined) throw new Error('no registration for a verified agent');
    await recordAttribution(tx, {
      id: newRecordId(),
      recordedAt: now,
      ...(requestId ? { requestId } : {}),
      environment,
      operation: 'submitSpans',
      actor: {
        kind: 'agent',
        registration: agent.registration,
        instance: agent.instance,
        sponsor,
        credential: { kind: agent.credential.kind, id: agent.credential.id },
      },
    });

    // The rejected entries in submission order: the judge's, and the identity rule's duplicates.
    const duplicate = new Set(
      kept.filter((_k, i) => outcomes[i] === 'duplicate').map((k) => k.index),
    );
    const rejected: RejectedEntry[] = [];
    for (const o of judged) {
      if (o.outcome === 'rejected') {
        rejected.push({
          pointer: o.pointer,
          reason: o.reason,
          ...(o.traceId !== undefined ? { traceId: o.traceId } : {}),
          ...(o.spanId !== undefined ? { spanId: o.spanId } : {}),
        });
      } else if (duplicate.has(o.index)) {
        rejected.push({
          pointer: o.pointer,
          reason: 'duplicate',
          traceId: o.traceId,
          spanId: o.spanId,
        });
      }
    }
    return {
      accepted: outcomes.filter((x) => x === 'recorded').length,
      rejected,
      droppedBySampling,
      alreadyRecorded: outcomes.filter((x) => x === 'alreadyRecorded').length,
      settings,
    };
  });

  for (const w of warnings) deps.log.dropped(requestId, w);
  return result;
}
