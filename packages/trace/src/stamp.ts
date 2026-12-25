// SPDX-License-Identifier: FSL-1.1-ALv2
//
// The platform's stamps (BR-TD-13, 27): set at ingest from the verified
// credential and the submission only, never from an item (I3), held as columns,
// and rendered on read as the seven soorma.* span attributes of span contract
// v1 §Reserved names. soorma.environment is the environment's identifier alone
// (CG-TD-C3 A); soorma.recorded_at is Unix nanoseconds and
// soorma.span_contract_version the declared version, each an intValue written
// as a decimal string, as OTLP JSON writes 64-bit integers.
import type { ContentState } from './capture.ts';

/** An environment's configured identity (as env-store's environmentParams takes it). */
export interface Environment {
  readonly organization: string;
  readonly project: string;
  readonly environment: string;
}

/** The verified credential's agent: its registration (the logical agent) and instance. */
export interface Submitter {
  readonly registration: string;
  readonly instance: string;
}

export interface Stamps {
  readonly environment: string;
  readonly logicalAgent: string;
  readonly instance: string;
  /** `asserted` for every emitted item (OBS FR-002); an open set on read. */
  readonly itemClass: string;
  readonly contentState: string;
  readonly recordedAt: Date;
  readonly spanContractVersion: number;
}

export function stampsFor(
  environment: Environment,
  submitter: Submitter,
  contentState: ContentState,
  recordedAt: Date,
  spanContractVersion: number,
): Stamps {
  return {
    environment: environment.environment,
    logicalAgent: submitter.registration,
    instance: submitter.instance,
    itemClass: 'asserted',
    contentState,
    recordedAt,
    spanContractVersion,
  };
}

/** Microseconds since the epoch, as the store gives them, in Unix nanoseconds, exactly. */
export function unixNano(micros: string): string {
  if (!/^(0|[1-9][0-9]*)$/.test(micros)) throw new Error('not a count of microseconds');
  return micros === '0' ? '0' : `${micros}000`;
}

const text = (key: string, value: string) => ({ key, value: { stringValue: value } });
const int = (key: string, value: string) => ({ key, value: { intValue: value } });

/** The seven stamps as span attributes, in §Reserved names' order. */
export function renderStamps(stamps: Omit<Stamps, 'recordedAt'>, recordedAtUnixNano: string) {
  return [
    text('soorma.environment', stamps.environment),
    text('soorma.logical_agent', stamps.logicalAgent),
    text('soorma.instance', stamps.instance),
    text('soorma.class', stamps.itemClass),
    text('soorma.content_state', stamps.contentState),
    int('soorma.recorded_at', recordedAtUnixNano),
    int('soorma.span_contract_version', String(stamps.spanContractVersion)),
  ];
}
