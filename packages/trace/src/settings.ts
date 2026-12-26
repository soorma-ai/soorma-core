// SPDX-License-Identifier: FSL-1.1-ALv2
//
// The settings in effect (BR-TD-16, 22; TD-Q6 A): per environment, the
// settings history row with the latest effective from at or before the
// recording transaction's time, read in that transaction, with no cache; with
// no such row, the built-in defaults th = 0 (keep every trace) and
// keep_content. U4 writes no row: U5's setSettings adds rows to the same table.
import { environmentParams } from '@soorma/env-store';
import { UnavailableError, type Queryable } from '@soorma/service-kit';
import { SQL } from './sql.ts';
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
