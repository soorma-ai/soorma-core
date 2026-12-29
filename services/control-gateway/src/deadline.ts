// SPDX-License-Identifier: FSL-1.1-ALv2
//
// M2 U5: the settings write's deadline (NFR-TC-02; T-TC-04; CG-TC-E3 A), S5's
// pattern (services/plane-gateway/src/deadline.ts) over one transaction: 5 s,
// one attempt, from the transaction's start, covering the lock's wait, the
// latest row, the record, the row, the view and the commit.
//
// Past the deadline the caller is answered at once (DeadlineExpiredError: 503
// unavailable, Retry-After 5, logged as throttle.refused with code `deadline`),
// and every later statement and the commit are refused, so the transaction
// rolls back whole and E's advisory lock is released with it: nothing written,
// no attribution record. A statement already in flight ends by itself (each
// has the store's 5 s statement timeout), and the next is refused. Once the
// commit has begun the deadline no longer answers: the commit is one statement,
// and its outcome is the answer.
import type { Queryable, Statement, Store } from '@soorma/service-kit';

/** The deadline passed before the commit began. */
export class DeadlineExpiredError extends Error {
  constructor() {
    super('deadline');
    this.name = 'DeadlineExpiredError';
  }
}

/** A transaction's statements, each refused once the deadline has passed. */
class Guarded implements Queryable {
  private readonly tx: Queryable;
  private readonly signal: AbortSignal;

  constructor(tx: Queryable, signal: AbortSignal) {
    this.tx = tx;
    this.signal = signal;
  }

  query<R extends Record<string, unknown>>(statement: Statement, params?: unknown[]): Promise<R[]> {
    if (this.signal.aborted) return Promise.reject(new DeadlineExpiredError());
    return this.tx.query<R>(statement, params);
  }
}

/**
 * Runs `work` in one transaction of `store`, held to `ms`. Rejects with
 * DeadlineExpiredError when the deadline passes before the commit begins,
 * calling `onExpired` once; the transaction then rolls back.
 */
export function withinDeadline<T>(
  store: Store,
  ms: number,
  onExpired: () => void,
  work: (tx: Queryable) => Promise<T>,
): Promise<T> {
  const controller = new AbortController();
  let committing = false;
  const transaction = store.transaction(async (tx) => {
    const result = await work(new Guarded(tx, controller.signal));
    if (controller.signal.aborted) throw new DeadlineExpiredError();
    committing = true;
    return result;
  });
  return new Promise<T>((resolve, reject) => {
    let answered = false;
    const timer = setTimeout(() => {
      controller.abort();
      if (committing || answered) return;
      answered = true;
      onExpired();
      reject(new DeadlineExpiredError());
    }, ms);
    transaction.then(
      (result) => {
        clearTimeout(timer);
        if (answered) return;
        answered = true;
        resolve(result);
      },
      (error: unknown) => {
        clearTimeout(timer);
        if (answered) return;
        answered = true;
        reject(error instanceof Error ? error : new Error(String(error)));
      },
    );
  });
}
