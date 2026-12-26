// SPDX-License-Identifier: FSL-1.1-ALv2
//
// The ingest deadline (NFR-TD-05; T-TD-04): 10 s, one attempt, from the byte
// reservation to the commit, covering the body read, judgement, the
// transaction and the response. It starts in an onRequest hook registered
// after the byte budget's, so it runs once the reservation is held.
//
// Past the deadline: the transaction rolls back (DeadlineStore refuses every
// later statement and the commit), the reservation is released, and the
// answer is 503 unavailable with Retry-After 5: nothing recorded, no
// attribution record, no settings (BR-TD-19), logged as throttle.refused with
// code `deadline`. A body that stops arriving frees its reservation at the
// deadline, and its connection is closed once the 503 is written. Once the
// commit has begun the deadline no longer answers: the commit is one
// statement, under service-kit's 5 s statement timeout, and its outcome is
// the answer.
import {
  ProblemError,
  Store,
  UnavailableError,
  type Queryable,
  type Statement,
} from '@soorma/service-kit';
import { sendProblem } from '@soorma/service-kit/http';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { releaseBytes } from './budget.ts';
import { RETRY_AFTER_SECONDS, SPANS } from './settings.ts';

/** One submission's deadline: aborted when it passes; `committing` once the commit begins. */
export interface Deadline {
  readonly signal: AbortSignal;
  /** True once the deadline has answered: the handler sends nothing more. */
  readonly answered: boolean;
  /** Called by DeadlineStore just before the commit: from then on the deadline stays silent. */
  committing(): void;
}

const DEADLINE = Symbol('soorma.plane-gateway.deadline');
type WithDeadline = FastifyRequest & { [DEADLINE]?: DeadlineState };

interface DeadlineState extends Deadline {
  timer: ReturnType<typeof setTimeout> | undefined;
}

/** The request's deadline, set by the hook on every submission. */
export function deadlineOf(request: FastifyRequest): Deadline | undefined {
  return (request as WithDeadline)[DEADLINE];
}

function stop(request: FastifyRequest): void {
  const state = (request as WithDeadline)[DEADLINE];
  if (state) clearTimeout(state.timer);
}

export function installIngestDeadline(
  fastify: FastifyInstance,
  ms: number,
  onExpired: (requestId: string) => void,
): void {
  fastify.addHook('onRequest', (request: FastifyRequest, reply: FastifyReply, done) => {
    if (request.routeOptions.url !== SPANS) return done();
    const controller = new AbortController();
    let answered = false;
    let committing = false;
    const state: DeadlineState = {
      signal: controller.signal,
      get answered() {
        return answered;
      },
      committing: () => {
        committing = true;
      },
      timer: undefined,
    };
    state.timer = setTimeout(() => {
      controller.abort();
      if (committing || reply.sent) return;
      answered = true;
      releaseBytes(request);
      onExpired(request.id);
      // A body still arriving: close the connection once the answer is written.
      reply.raw.once('finish', () => {
        if (!request.raw.complete) request.raw.destroy();
      });
      sendProblem(
        reply,
        request.id,
        new ProblemError('unavailable', { retryAfterSeconds: RETRY_AFTER_SECONDS }),
      );
    }, ms);
    (request as WithDeadline)[DEADLINE] = state;
    done();
  });
  fastify.addHook('onResponse', (request, _reply, done) => {
    stop(request);
    done();
  });
  fastify.addHook('onRequestAbort', (request, done) => {
    stop(request);
    done();
  });
}

const passed = (): UnavailableError => new UnavailableError('deadline', RETRY_AFTER_SECONDS);

/** A transaction's statements, each refused once the deadline has passed. */
class Guarded implements Queryable {
  private readonly tx: Queryable;
  private readonly deadline: Deadline;

  constructor(tx: Queryable, deadline: Deadline) {
    this.tx = tx;
    this.deadline = deadline;
  }

  query<R extends Record<string, unknown>>(statement: Statement, params?: unknown[]): Promise<R[]> {
    if (this.deadline.signal.aborted) return Promise.reject(passed());
    return this.tx.query<R>(statement, params);
  }
}

/**
 * E's store, held to one submission's deadline: once it passes, every later
 * statement and the commit are refused, so the transaction rolls back whole.
 * Built per submission over the same pool; ingest uses transactions only.
 */
export class DeadlineStore extends Store {
  private readonly deadline: Deadline;

  constructor(store: Store, deadline: Deadline) {
    super(store.pool);
    this.deadline = deadline;
  }

  override async transaction<T>(work: (tx: Queryable) => Promise<T>): Promise<T> {
    const { deadline } = this;
    if (deadline.signal.aborted) throw passed();
    return super.transaction(async (tx) => {
      const result = await work(new Guarded(tx, deadline));
      if (deadline.signal.aborted) throw passed();
      deadline.committing();
      return result;
    });
  }
}
