// SPDX-License-Identifier: FSL-1.1-ALv2
//
// The request throttle, S4's module and values (NFR-TD-01; BR-TD-32): at most
// 64 requests in flight per S5 instance. A permit is taken in Fastify's
// onRequest hook, before the body is read, so a flood holds at most 64
// bodies. It is released through a release-once guard, in onResponse and in
// onRequestAbort, so a later hook frees nothing twice. A request aborted while
// still waiting leaves the queue and holds nothing. A wait past 1 second is
// unavailable (503, Retry-After 5) and logs throttle.refused with code
// `requests` (NFR-TD-17). S5 has no stream, so nothing releases early.
import {
  AcquireAbortedError,
  ProblemError,
  UnavailableError,
  type Release,
  type Semaphore,
} from '@soorma/service-kit';
import { sendProblem } from '@soorma/service-kit/http';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { RETRY_AFTER_SECONDS } from './settings.ts';

/**
 * A wait for something a request holds until its response: taken in an
 * onRequest hook, watched for the client going away, and released once, in
 * onResponse or onRequestAbort. The byte budget and the read permits use it too.
 */
export interface Held {
  readonly key: symbol;
  /** Whether this hook applies to the request. */
  readonly applies: (request: FastifyRequest) => boolean;
  /** Waits for the hold; rejects with UnavailableError past its wait. */
  readonly acquire: (request: FastifyRequest, signal: AbortSignal) => Promise<Release | undefined>;
  /** Logs the refusal (throttle.refused, with the limit's code). */
  readonly onRefused: (requestId: string) => void;
}

type Holding = FastifyRequest & Record<symbol, Release | undefined>;

/** Frees what `key` holds for the request, once: later calls, and the hooks, free nothing. */
export function release(request: FastifyRequest, key: symbol): void {
  const held = request as Holding;
  const free = held[key];
  held[key] = undefined;
  free?.();
}

export function installHold(fastify: FastifyInstance, hold: Held): void {
  fastify.addHook('onRequest', async (request: FastifyRequest, reply: FastifyReply) => {
    if (!hold.applies(request)) return;
    const controller = new AbortController();
    const socket = request.raw.socket as { once?: unknown; off?: unknown } | undefined;
    const onClose = (): void => controller.abort();
    const watch = typeof socket?.once === 'function';
    if (watch) request.raw.socket.once('close', onClose);
    try {
      (request as Holding)[hold.key] = await hold.acquire(request, controller.signal);
    } catch (error) {
      if (error instanceof AcquireAbortedError) return reply.hijack();
      if (!(error instanceof UnavailableError)) throw error;
      hold.onRefused(request.id);
      sendProblem(
        reply,
        request.id,
        new ProblemError('unavailable', { retryAfterSeconds: RETRY_AFTER_SECONDS }),
      );
      return reply;
    } finally {
      if (watch) request.raw.socket.off('close', onClose);
    }
  });
  fastify.addHook('onResponse', (request, _reply, done) => {
    release(request, hold.key);
    done();
  });
  fastify.addHook('onRequestAbort', (request, done) => {
    release(request, hold.key);
    done();
  });
}

const REQUEST_PERMIT = Symbol('soorma.plane-gateway.request-permit');

/** The 64 request permits, on every request. */
export function installRequestThrottle(
  fastify: FastifyInstance,
  permits: Semaphore,
  onRefused: (requestId: string) => void,
): void {
  installHold(fastify, {
    key: REQUEST_PERMIT,
    applies: () => true,
    acquire: (_request, signal) => permits.acquire(signal),
    onRefused,
  });
}
