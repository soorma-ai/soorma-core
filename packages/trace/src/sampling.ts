// SPDX-License-Identifier: FSL-1.1-ALv2
//
// Sampling at ingest (BR-TD-14; SC §Sampling): R is the trace identifier's last
// 14 hex digits as a 56-bit unsigned integer, T the threshold right-padded with
// 0 to 14 digits and read the same way; keep the trace iff R >= T, whatever the
// sampled flag. Integers only, never floating point.

const THRESHOLD = /^[0-9a-f]{1,14}$/;
const TRACE_ID = /^[0-9a-f]{32}$/;

/** Whether the trace is kept under `threshold` (a SamplingThreshold). Throws on any other form. */
export function keepTrace(traceId: string, threshold: string): boolean {
  if (!THRESHOLD.test(threshold))
    throw new Error('the sampling threshold is not a SamplingThreshold');
  if (!TRACE_ID.test(traceId)) throw new Error('not a trace identifier');
  const r = BigInt(`0x${traceId.slice(-14)}`);
  const t = BigInt(`0x${threshold.padEnd(14, '0')}`);
  return r >= t;
}
