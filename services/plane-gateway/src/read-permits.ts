// SPDX-License-Identifier: FSL-1.1-ALv2
//
// readTraces' read permits (NFR-TD-03), inside the request permit: at most 4
// reads in flight per S5 instance, so at most 4 pages of 4 MiB are built at
// once (NFR-TD-04). Taken before the body is read, released once on the
// response or an abort. A wait past 1 second is unavailable (503, Retry-After
// 5), logged as throttle.refused with code `reads` (NFR-TD-17): no items, no
// attribution record.
import type { Semaphore } from '@soorma/service-kit';
import type { FastifyInstance } from 'fastify';
import { TRACE_READS } from './settings.ts';
import { installHold } from './throttle.ts';

const READ_PERMIT = Symbol('soorma.plane-gateway.read-permit');

export function installReadPermits(
  fastify: FastifyInstance,
  permits: Semaphore,
  onRefused: (requestId: string) => void,
): void {
  installHold(fastify, {
    key: READ_PERMIT,
    applies: (request) => request.routeOptions.url === TRACE_READS,
    acquire: (_request, signal) => permits.acquire(signal),
    onRefused,
  });
}
