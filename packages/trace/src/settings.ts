// SPDX-License-Identifier: FSL-1.1-ALv2
//
// The settings in effect (BR-TD-16, 22; TD-Q6 A): per environment, the
// settings history row with the latest effective from at or before the
// recording transaction's time, read in that transaction, with no cache; with
// no such row, the built-in defaults th = 0 (keep every trace) and
// keep_content. U4 writes no row: U5's setSettings adds rows to the same table.
import { createHash } from 'node:crypto';
import { recordAttribution } from '@soorma/attribution';
import { environmentParams, newRecordId } from '@soorma/env-store';
import { canonicalize } from '@soorma/jcs';
import { UnavailableError, type Clock, type Queryable } from '@soorma/service-kit';
import { CONTROL_SQL, SQL } from './sql.ts';
import type { Environment } from './stamp.ts';

/** `Settings` on the wire (BR-TD-22): a SamplingThreshold and a CaptureValue (an open set). */
export interface Settings {
  readonly sampling: { readonly threshold: string };
  readonly capture: string;
}

export const DEFAULT_SETTINGS: Settings = Object.freeze({
  sampling: Object.freeze({ threshold: '0' }),
  capture: 'keep_content',
});

export async function settingsInEffect(
  tx: Queryable,
  environment: Environment,
  at: Date,
): Promise<Settings> {
  const [row] = await tx.query<{ sampling_threshold: string; capture_value: string }>(
    SQL.settingsInEffect,
    [...environmentParams(environment), at],
  );
  if (!row) return DEFAULT_SETTINGS;
  // A row ingest cannot apply is a settings read that cannot complete (BR-TD-19): fail, never guess.
  if (!SAMPLING_THRESHOLD.test(row.sampling_threshold)) {
    throw new UnavailableError('the settings in effect cannot be read');
  }
  return { sampling: { threshold: row.sampling_threshold }, capture: row.capture_value };
}

/** SamplingThreshold (SC §Sampling; components.openapi.yaml). */
const SAMPLING_THRESHOLD = /^[0-9a-f]{1,14}$/;

// ---- M2 U5 trace-control: setting and reading the settings (BR-TC-01, 03, 07 to 09, 11) ----

/** A change on S2 (BR-TC-05): at least one of the two; the other is carried from the latest row. */
export interface SettingsChange {
  readonly sampling?: { readonly threshold: string };
  readonly capture?: string;
}

/** The human making the change, with the environment credential presented (BR-TC-08). */
export interface SettingsHuman {
  readonly principal: string;
  readonly credential: { readonly kind: 'environmentCredential'; readonly id: string };
}

export interface SetSettingsDeps {
  /** S2's clock, read under the lock after the latest row (TC-NFR-B2; NFR-TC-01). */
  readonly clock: Clock;
  /** The request's identifier, for the attribution record. */
  readonly requestId?: string;
}

/** Who set a setting (BR-TC-11): the change's attribution record and the human it names. */
export interface SetBy {
  readonly record: string;
  readonly principal: { readonly organization: string; readonly principal: string };
}

/** TraceSettingsView (BR-TC-11): per setting, its value, when it took effect and who set it. */
export interface SettingsView {
  readonly current: {
    readonly sampling: {
      readonly threshold: string;
      readonly effectiveFrom: string | null;
      readonly setBy: SetBy | null;
    };
    readonly capture: {
      readonly value: string;
      readonly effectiveFrom: string | null;
      readonly setBy: SetBy | null;
    };
  };
}

/**
 * BR-TC-07: the write's time is not later than every effective from recorded in E. S2 answers
 * condition_not_met, errors[] pointer "" and reason settings_not_later; the caller's transaction
 * rolls back, which releases E's lock.
 */
export class SettingsNotLaterError extends Error {
  constructor() {
    super('the change is not later than the latest change in this environment');
    this.name = 'SettingsNotLaterError';
  }
}

const CAPTURE_VALUES = new Set(['keep_content', 'drop_content']);

/** T-TC-05: E's lock key, 64 bits of SHA-256 over the canonical (E, 'trace_settings'). */
function lockKey(environment: Environment): string {
  const input = [
    environment.organization,
    environment.project,
    environment.environment,
    'trace_settings',
  ];
  const digest = createHash('sha256').update(canonicalize(input).bytes).digest();
  return digest.readBigInt64BE(0).toString();
}

/**
 * BR-TC-07, 08, 09: one change, in the caller's transaction: E's lock; the latest row; the time,
 * read after both; the refusal unless that time is later than the latest row; the human's
 * attribution record; the new row (both values, what changed, its record); and the view as read in
 * the same transaction. The request carries no time: there is no parameter for one (BR-TC-03).
 */
export async function setSettings(
  deps: SetSettingsDeps,
  tx: Queryable,
  environment: Environment,
  human: SettingsHuman,
  change: SettingsChange,
): Promise<SettingsView> {
  const sampling = change.sampling?.threshold;
  const capture = change.capture;
  if (sampling === undefined && capture === undefined) {
    throw new RangeError('a change names sampling, capture, or both');
  }
  if (sampling !== undefined && !SAMPLING_THRESHOLD.test(sampling)) {
    throw new RangeError('sampling.threshold is not a SamplingThreshold');
  }
  if (capture !== undefined && !CAPTURE_VALUES.has(capture)) {
    throw new RangeError('capture is keep_content or drop_content');
  }
  const env = environmentParams(environment);
  await tx.query(CONTROL_SQL.lockSettings, [lockKey(environment)]);
  const [latest] = await tx.query<{
    effective_from: Date;
    sampling_threshold: string;
    capture_value: string;
  }>(CONTROL_SQL.latestSettings, env);
  const now = deps.clock.now();
  if (latest && now.getTime() <= latest.effective_from.getTime()) {
    throw new SettingsNotLaterError();
  }
  const record = newRecordId();
  await recordAttribution(tx, {
    id: record,
    recordedAt: now,
    ...(deps.requestId ? { requestId: deps.requestId } : {}),
    environment,
    operation: 'setTraceSettings',
    actor: { kind: 'human', principal: human.principal, credential: human.credential },
  });
  const changed = [
    ...(sampling !== undefined ? ['sampling'] : []),
    ...(capture !== undefined ? ['capture'] : []),
  ];
  await tx.query(CONTROL_SQL.insertSettings, [
    ...env,
    now,
    sampling ?? latest?.sampling_threshold ?? DEFAULT_SETTINGS.sampling.threshold,
    capture ?? latest?.capture_value ?? DEFAULT_SETTINGS.capture,
    changed,
    record,
  ]);
  return settingsView(tx, environment, now);
}

interface ViewRow {
  setting: 'sampling' | 'capture';
  effective_from: Date;
  sampling_threshold: string;
  capture_value: string;
  set_by: string;
  actor_kind: string | null;
  principal: string | null;
}

/**
 * BR-TC-11: per setting, the latest row at or before `at` whose changed names it; a setting never
 * changed reads its built-in default, effectiveFrom and setBy null. A row whose record names no
 * human cannot be attributed, and a stored threshold that is not a SamplingThreshold cannot be
 * read: either is a read that cannot complete, never a guess (CG-TC-D3 A; BR-TD-19).
 */
export async function settingsView(
  tx: Queryable,
  environment: Environment,
  at: Date,
): Promise<SettingsView> {
  const rows = await tx.query<ViewRow>(CONTROL_SQL.settingsView, [
    ...environmentParams(environment),
    at,
  ]);
  const of = (setting: ViewRow['setting']) => rows.find((r) => r.setting === setting);
  const author = (row: ViewRow): SetBy => {
    if (row.actor_kind !== 'human' || !row.principal) {
      throw new UnavailableError('the settings in effect cannot be attributed');
    }
    return {
      record: row.set_by,
      principal: { organization: environment.organization, principal: row.principal },
    };
  };
  const sampling = of('sampling');
  const capture = of('capture');
  if (sampling && !SAMPLING_THRESHOLD.test(sampling.sampling_threshold)) {
    throw new UnavailableError('the settings in effect cannot be read');
  }
  return {
    current: {
      sampling: sampling
        ? {
            threshold: sampling.sampling_threshold,
            effectiveFrom: sampling.effective_from.toISOString(),
            setBy: author(sampling),
          }
        : { threshold: DEFAULT_SETTINGS.sampling.threshold, effectiveFrom: null, setBy: null },
      capture: capture
        ? {
            value: capture.capture_value,
            effectiveFrom: capture.effective_from.toISOString(),
            setBy: author(capture),
          }
        : { value: DEFAULT_SETTINGS.capture, effectiveFrom: null, setBy: null },
    },
  };
}
