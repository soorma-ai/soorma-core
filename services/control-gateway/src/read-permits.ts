// SPDX-License-Identifier: FSL-1.1-ALv2
//
// M2 U5: the human readTraces' permits (NFR-TC-06, 15; T-TC-03; CG-TC-E3 A):
// at most 1 read in flight per S2 instance (CG-TC-F1 A; NFR-TC-06 approved as 4),
// inside the 64 request permits, so S2 builds one page at a time. Taken in the
// handler after step 9 (authority), just before readItems, so only an
// authorised read holds one; released once, whatever the outcome. A wait past 1 second is unavailable
// (503, Retry-After 5), logged as throttle.refused with code `reads`: no items,
// no attribution record.
import { Semaphore } from '@soorma/service-kit';
import { PERMIT_WAIT_MS, RETRY_AFTER_SECONDS, TRACE_READ_PERMITS } from './settings.ts';

export class ReadPermits {
  private readonly permits: Semaphore;

  constructor(permits: number = TRACE_READ_PERMITS, waitMs: number = PERMIT_WAIT_MS) {
    this.permits = new Semaphore({
      permits,
      waitMs,
      reason: 'reads',
      retryAfterSeconds: RETRY_AFTER_SECONDS,
    });
  }

  /** Runs `work` holding one permit, released once; rejects with UnavailableError past the wait. */
  async hold<T>(work: () => Promise<T>): Promise<T> {
    const release = await this.permits.acquire();
    try {
      return await work();
    } finally {
      release();
    }
  }
}
