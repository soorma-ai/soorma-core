// SPDX-License-Identifier: FSL-1.1-ALv2
//
// S5's fixed values, each from its requirement (NFR-TD-01 to 05). None is
// configuration: a change is a reviewed code change. **The body bound and the
// byte budget are not constants here**: both are span contract v1's bodyBound,
// read from bounds.json through @soorma/trace's BOUNDS (BR-TD-02; NFR-TD-02),
// so a compatible raise of the bound raises both.
import { BOUNDS } from '@soorma/trace';

/** Retry-After on every S5 503: throttle, budget, read permits, deadline, store (NFR-TD-01 to 05, 17). */
export const RETRY_AFTER_SECONDS = 5;
/** Requests in flight per instance, and how long one waits for a permit (NFR-TD-01). */
export const REQUEST_PERMITS = 64;
export const PERMIT_WAIT_MS = 1000;
/** submitSpans' byte budget: equal to the body bound, so it admits one maximum-size body (NFR-TD-02). */
export const BYTE_BUDGET = BOUNDS.bodyBound;
export const BUDGET_WAIT_MS = 1000;
/** readTraces' permits in flight, inside the request permit (NFR-TD-03). */
export const READ_PERMITS = 4;
export const READ_WAIT_MS = 1000;
/** The ingest deadline: from the byte reservation to the commit, one attempt (NFR-TD-05; T-TD-04). */
export const INGEST_DEADLINE_MS = 10_000;

/** The span submission path, and the trace read's (plane-gateway.openapi.yaml). */
export const SPANS = '/spans';
export const TRACE_READS = '/trace-reads';

/** readTraces' body limit: 64 KiB, as S4's subscribe, which carries the same draft (plan §6 decision 6). */
export const TRACE_READ_BODY_LIMIT = 65_536;

/** Step 1's limits on the raw body (BR-TD-02; NFR-SC-03). Every other path keeps 16 KiB. */
export const ROUTE_BODY_LIMITS: Readonly<Record<string, number>> = Object.freeze({
  [SPANS]: BOUNDS.bodyBound,
  [TRACE_READS]: TRACE_READ_BODY_LIMIT,
});

/** The span contract versions S5 judges (SC §Version and window). */
export const SPAN_CONTRACT_VERSIONS: readonly number[] = Object.freeze([
  BOUNDS.spanContractVersion,
]);

/** Shutdown: the edge stops taking requests, and in-flight ones get this long. */
export const SHUTDOWN_MS = 5_000;
