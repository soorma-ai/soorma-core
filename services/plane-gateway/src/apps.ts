// SPDX-License-Identifier: FSL-1.1-ALv2
//
// S5's one NestJS application, the edge (as S4's): service-kit's Fastify
// adapter (TLS 1.3, request ids, the Soorma headers) with S5's route limits
// (submitSpans: the body bound from bounds.json; readTraces: 64 KiB; every
// other path 16 KiB), then the limits on its hooks, in this order: the 64
// request permits (every request); for submitSpans the byte budget, then the
// deadline once the reservation is held; for readTraces the 4 read permits.
// The Problem filter gives one Retry-After for every UnavailableError (5
// seconds) and a security event for each; a refusal at step 1, made before
// any handler, logs its operation's refusal event.
import { NestFactory } from '@nestjs/core';
import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { createAdapter, ProblemFilter, type ListenerTls } from '@soorma/service-kit/http';
import { installByteBudget } from './budget.ts';
import { installIngestDeadline } from './deadline.ts';
import { EdgeModule } from './edge/edge.module.ts';
import { reached } from './edge/reached.ts';
import { installReadPermits } from './read-permits.ts';
import type { Runtime } from './runtime.ts';
import { RETRY_AFTER_SECONDS, ROUTE_BODY_LIMITS, SPANS, TRACE_READS } from './settings.ts';
import { installRequestThrottle } from './throttle.ts';

export async function createEdgeApp(
  runtime: Runtime,
  tls?: ListenerTls,
): Promise<NestFastifyApplication> {
  const adapter = createAdapter(tls, { routeBodyLimits: ROUTE_BODY_LIMITS });
  const fastify = adapter.getInstance();
  const { limits, log } = runtime;
  installRequestThrottle(fastify, limits.requests, (id) => log.overload(id, 'requests'));
  installByteBudget(fastify, limits.budget, (id) => log.overload(id, 'bytes'));
  installIngestDeadline(fastify, limits.deadlineMs, (id) => log.overload(id, 'deadline'));
  installReadPermits(fastify, limits.reads, (id) => log.overload(id, 'reads'));
  // Step 1's refusal is Fastify's, before any handler: its one security event.
  fastify.addHook('onResponse', (request, reply, done) => {
    if (reply.statusCode === 413 && !reached(request)) {
      const url = request.routeOptions.url;
      if (url === SPANS)
        log.agentEvent('spans.refused', request.id, { code: 'payload_too_large', step: 1 });
      else if (url === TRACE_READS)
        log.agentEvent('traces.read_denied', request.id, { code: 'payload_too_large', step: 1 });
    }
    done();
  });
  const app = await NestFactory.create<NestFastifyApplication>(
    EdgeModule.forRuntime(runtime),
    adapter,
    { bodyParser: false, logger: false, abortOnError: false },
  );
  app.useGlobalFilters(
    new ProblemFilter(log, {
      retryAfterSeconds: RETRY_AFTER_SECONDS,
      onUnavailable: (requestId) => log.event('store.unavailable', requestId),
    }),
  );
  await app.init();
  return app;
}
