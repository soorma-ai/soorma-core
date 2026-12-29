// SPDX-License-Identifier: FSL-1.1-ALv2
//
// M2 U5's S2 test helpers: requests at the operations' version (0.2.0), raw
// HTTP through S2's own edge (Fastify's inject, no SDK: I2), a gateway per
// environment so each test's settings history is its own, and E's store read
// as its owner through packages/trace's test store.
import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import type { Store } from '@soorma/service-kit';
import type { LightMyRequestResponse } from 'fastify';
import { openTraceStore, type TraceStore } from '../../../packages/trace/test/store.ts';
import { gateway, member, type Gateway, type Response } from './support.ts';

export { openTraceStore, type TraceStore };

/** The version U5's three operations are marked since. */
export const V2 = '0.2.0';

let environments = 0;
/** An environment name of its own, so a test's settings history meets no other's. */
export const freshEnvironment = (): {
  organization: string;
  project: string;
  environment: string;
} => ({
  organization: 'o1',
  project: 'p1',
  environment: `t${++environments}`,
});

/** A gateway serving an environment of its own, over the test store's database. */
export async function traceGateway(
  s: TraceStore,
  options: { store?: Store } = {},
): Promise<Gateway> {
  return gateway(s.db, { environment: freshEnvironment(), ...options });
}

function wrap(r: LightMyRequestResponse): Response {
  const text = r.body;
  let body: unknown;
  try {
    body = text.length > 0 ? JSON.parse(text) : undefined;
  } catch {
    body = undefined;
  }
  return { status: r.statusCode, headers: r.headers, body, text };
}

/** A request at 0.2.0, the body sent as given (a string is sent as is). */
export async function call(
  app: NestFastifyApplication,
  method: 'GET' | 'POST',
  url: string,
  options: { credential?: string; body?: unknown; headers?: Record<string, string> } = {},
): Promise<Response> {
  const r = await app
    .getHttpAdapter()
    .getInstance()
    .inject({
      method,
      url,
      headers: {
        'soorma-contract-version': V2,
        ...(options.body === undefined ? {} : { 'content-type': 'application/json' }),
        ...(options.credential === undefined
          ? {}
          : { authorization: `Bearer ${options.credential}` }),
        ...options.headers,
      },
      ...(options.body === undefined
        ? {}
        : {
            payload: typeof options.body === 'string' ? options.body : JSON.stringify(options.body),
          }),
    });
  return wrap(r);
}

export const setSettings = (g: Gateway, credential: string, body: unknown) =>
  call(g.edge, 'POST', '/trace-settings', { credential, body });
export const readSettings = (g: Gateway, credential: string, url = '/trace-settings') =>
  call(g.edge, 'GET', url, { credential });
export const readTraces = (g: Gateway, credential: string, body: unknown) =>
  call(g.edge, 'POST', '/trace-reads', { credential, body });

/** A fresh human holding `permissions` in the gateway's environment, with a credential. */
export const humanWith = (g: Gateway, permissions: string[]) => member(g, permissions);

/** The gateway's environment as packages/trace's test helpers take it. */
export const envOf = (g: Gateway) => g.runtime.environment;

/** The events of one name, each with its keys. */
export const eventsNamed = (g: Gateway, name: string) => g.log.named(name);
