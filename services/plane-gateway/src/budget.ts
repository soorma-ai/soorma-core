// SPDX-License-Identifier: FSL-1.1-ALv2
//
// submitSpans' byte budget (NFR-TD-02; TD-NFR-B2), inside the request permit:
// before its body is read, a submission reserves its declared Content-Length,
// or the body bound when it declares none, from a budget equal to the body
// bound (bounds.json, never a constant), so the budget always admits one
// maximum-size body. Waiters are served in arrival order: a large body is not
// starved by smaller ones behind it. The reservation is released once, on the
// response, on an abort, or at the deadline (deadline.ts). A wait past 1
// second is unavailable (503, Retry-After 5), logged as throttle.refused with
// code `bytes` (NFR-TD-17). A declared length above the body bound takes no
// reservation: Fastify refuses it payload_too_large at step 1 (BR-TD-02).
import { AcquireAbortedError, UnavailableError, type Release } from '@soorma/service-kit';
import type { FastifyInstance, FastifyRequest } from 'fastify';
import { RETRY_AFTER_SECONDS, SPANS } from './settings.ts';
import { installHold, release } from './throttle.ts';

interface Waiter {
  readonly bytes: number;
  grant(): void;
  fail(error: Error): void;
  timer: ReturnType<typeof setTimeout> | undefined;
}

/** A budget of bytes, reserved in arrival order, each reservation released once. */
export class ByteBudget {
  readonly capacity: number;
  private readonly waitMs: number;
  private free: number;
  private readonly queue: Waiter[] = [];

  constructor(options: { capacity: number; waitMs: number }) {
    if (!Number.isSafeInteger(options.capacity) || options.capacity < 1)
      throw new RangeError('capacity must be a positive integer');
    this.capacity = options.capacity;
    this.waitMs = options.waitMs;
    this.free = options.capacity;
  }

  /** The bytes not reserved: for tests and the README's figures. */
  get available(): number {
    return this.free;
  }

  /** Reserves `bytes` (1 to the capacity); waits in arrival order, at most the wait. */
  reserve(bytes: number, signal?: AbortSignal): Promise<Release> {
    if (!Number.isSafeInteger(bytes) || bytes < 0 || bytes > this.capacity)
      return Promise.reject(new RangeError(`a reservation is 0 to ${this.capacity} bytes`));
    if (signal?.aborted) return Promise.reject(new AcquireAbortedError());
    if (this.queue.length === 0 && this.free >= bytes) {
      this.free -= bytes;
      return Promise.resolve(this.releaser(bytes));
    }
    return new Promise<Release>((resolve, reject) => {
      const leave = (): boolean => {
        const i = this.queue.indexOf(waiter);
        if (i === -1) return false;
        this.queue.splice(i, 1);
        clearTimeout(waiter.timer);
        signal?.removeEventListener('abort', onAbort);
        // The head leaving may let the next one in.
        this.pump();
        return true;
      };
      const onAbort = (): void => {
        if (leave()) reject(new AcquireAbortedError());
      };
      const waiter: Waiter = {
        bytes,
        grant: () => {
          clearTimeout(waiter.timer);
          signal?.removeEventListener('abort', onAbort);
          resolve(this.releaser(bytes));
        },
        fail: (error) => reject(error),
        timer: undefined,
      };
      waiter.timer = setTimeout(() => {
        if (leave()) waiter.fail(new UnavailableError('bytes', RETRY_AFTER_SECONDS));
      }, this.waitMs);
      signal?.addEventListener('abort', onAbort, { once: true });
      this.queue.push(waiter);
    });
  }

  private releaser(bytes: number): Release {
    let held = true;
    return () => {
      if (!held) return;
      held = false;
      this.free += bytes;
      this.pump();
    };
  }

  /** Grants waiters from the head while each fits: arrival order, never skipping ahead. */
  private pump(): void {
    while (this.queue.length > 0 && this.queue[0]!.bytes <= this.free) {
      const next = this.queue.shift()!;
      this.free -= next.bytes;
      next.grant();
    }
  }
}

const RESERVATION = Symbol('soorma.plane-gateway.byte-reservation');

/** What a submission reserves: its declared length, or the bound; nothing above the bound. */
export function reservationOf(request: FastifyRequest, bound: number): number | undefined {
  const declared = request.headers['content-length'];
  if (declared === undefined) return bound;
  const length = Number(declared);
  if (!Number.isSafeInteger(length) || length < 0) return bound;
  return length > bound ? undefined : length;
}

/** Frees the submission's reservation, once (the deadline frees it early). */
export function releaseBytes(request: FastifyRequest): void {
  release(request, RESERVATION);
}

export function installByteBudget(
  fastify: FastifyInstance,
  budget: ByteBudget,
  onRefused: (requestId: string) => void,
): void {
  installHold(fastify, {
    key: RESERVATION,
    applies: (request) => request.routeOptions.url === SPANS,
    acquire: async (request, signal) => {
      const bytes = reservationOf(request, budget.capacity);
      return bytes === undefined ? undefined : budget.reserve(bytes, signal);
    },
    onRefused,
  });
}
