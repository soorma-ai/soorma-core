<!-- SPDX-License-Identifier: FSL-1.1-ALv2 -->

# plane-gateway (S5)

An environment's data face for the planes' agent operations. One runs in each environment. An
agent instance submits the spans it produced, and reads the environment's trace items, with its
agent credential. Its operations are defined in
[`contract/plane-gateway.openapi.yaml`](../../contract/plane-gateway.openapi.yaml):

| Operation     | Request             | What it does                                                                                                                                                                                                                                                                  |
| ------------- | ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `submitSpans` | `POST /spans`       | An OTLP JSON `ExportTraceServiceRequest`, up to the span contract's body bound (16 MiB): each span is judged against the span contract, sampled, captured, stamped and recorded in one transaction with an attribution record. `200` with the counts and the settings applied |
| `readTraces`  | `POST /trace-reads` | With `{ draft, ... }` naming a trace, or a window, agents and kinds: the items recorded in this environment, in order, a page at a time with a cursor, and one attribution record. Requires `trace:read`                                                                      |

**Every check runs here, on the raw request.** The credential is checked with the environment's
agent verify keys and its revocation state; a read's draft, any forwarded context, and authority
by `@soorma/authority`'s entry point. S5 verifies a forwarded envelope's seal and never seals one
itself. S5 serves one environment: every query is keyed on it, and another environment's
credential, or a scope supplied beside the credential, is refused. S5 never calls the
organization level.

## Running it

S5 is not yet in the local stack: its Compose service, secrets and smoke test come with the next
group of this unit. Its configuration is the `planeGateway` part of each environment in
[`deploy/local/config/tenancy.yaml`](../../deploy/local/config/tenancy.yaml): its edge and health
ports, its database role, `soorma_env_plane`, and the names of its secrets (its TLS certificate,
its database password, the environment's agent verify keys, and the seal keys it shares with S4,
for verification only). Its image holds no organization-level code, no identity resolution, no
agent identity, no abuse bound, and no migrations (`{env}-migrate` applies them).

## The fixed values

S5's constants are in `src/settings.ts`: at most 64 requests in flight, a byte budget equal to the
body bound (so one maximum-size body always fits) reserved in arrival order, at most 4 reads at a
time, each wait at most 1 second, a 10-second deadline on a submission, a 64 KiB read body, and
`Retry-After: 5` on every overload. The body bound and the span contract version come from the
span contract's `bounds.json`, never a constant.

## What it keeps, and what it does not

- Each accepted span, as an item in the environment's own store, with its identity, and an
  attribution record for each submission and read, in the same transaction. An overload, a
  deadline or a store failure records nothing
- Content only as the environment's capture setting allows; a read returns numbers exactly as
  they were recorded, and S5 refuses to start in a runtime that cannot carry them
  (`JSON.rawJSON`), or on a store that does not commit synchronously
- Logs are JSON on stdout, naming the agent, the instance, the environment, a code, a check step
  and counts; never a span's content, an attribute value, a body, a credential or a cursor. A drop
  warning's pointer names only OTLP's own field names; any other name is written as its length

## Layout

| Path                  | What it is                                                                                                        |
| --------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `src/main.ts`         | S5: the `JSON.rawJSON` self-check, configuration, the verify-only rings, the store and its commit check, shutdown |
| `src/runtime.ts`      | The components, wired once: the caches, the entry point, the judge, the limits                                    |
| `src/edge/`           | The two operations, in the check order, and the submission's parse                                                |
| `src/throttle.ts`     | The request limit                                                                                                 |
| `src/budget.ts`       | The byte budget                                                                                                   |
| `src/read-permits.ts` | The read limit                                                                                                    |
| `src/deadline.ts`     | The submission deadline, and the store that honours it                                                            |
| `src/security-log.ts` | The security events, and the drop warning's pointer                                                               |
| `src/seal-verify.ts`  | The seal ring, for verification only                                                                              |
| `src/healthcheck.ts`  | The Compose healthcheck (the image has no shell)                                                                  |
| `Dockerfile`          | The image: built on `node:26.15.0`, run on distroless, both pinned by digest; S5's closure only                   |
| `test/`               | Tests                                                                                                             |

The domain lives in the workspace packages: `@soorma/trace` (trace data), `@soorma/authority`
(P3, the entry point), `@soorma/credentials` (P5), `@soorma/registry` (P4),
`@soorma/attribution` (P7), `@soorma/jcs`, `@soorma/env-store`, `@soorma/service-kit`,
`@soorma/perimeter` (P1), `@soorma/policy-decision` (P11), and `@soorma/config` (P9).
