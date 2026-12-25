# Tech Stack Decisions: U4 `trace-data` (M2)

**Unit**: U4 `trace-data` (for #64). **Scope**: what U4 adds to the workspace toolchain that M1 chose
(m1-walking-skeleton's `tech-stack-decisions.md` files) and M2's U1 and U2 extended (T2-01 to T2-03,
T-SC-01 to T-SC-06). Every earlier decision stands unchanged. **No new dependency** (NFR-TD-16).

| ID | Area | Choice | Kind | Rationale | Serves |
|---|---|---|---|---|---|
| T-TD-01 | S5's runtime | **`@soorma/service-kit`** as M1's services use it: NestJS 12.6.3 on Fastify 5.12.8, `pg` 8.23.1, Ajv 8.20.0 (`packages/service-kit/package.json`), on Node `^26.13.0` (root `package.json`) | Runtime | S5 is a new M1-shaped service (`services/plane-gateway/`); the kit's per-route body limit (`routeBodyLimits`, `packages/service-kit/src/http/http.ts`:38, :50) carries the body bound | NFR-SC-03; NFR-TD-01 |
| T-TD-02 | The request throttle | **M1's throttle module shape** (`services/event-ingest/src/throttle.ts`): a permit in Fastify's `onRequest` hook before the body is read, a release-once guard on response and abort, a 1 s wait, `throttle.refused` logged | Runtime | The pattern three M1 services run; values unchanged (64, 1 s, `Retry-After: 5`) | NFR-TD-01, 17 |
| T-TD-03 | The byte budget and read permits | **In-process counting semaphores**, written in S5 beside the throttle: a byte budget (weighted, arrival order) and a 4-permit read gate, each with M1's wait and release-once guard. No library | Runtime | One instance's memory is what they protect (NFR-SC-21), so a process-local count is exact; a library would be a new dependency for a few dozen lines | NFR-TD-02, 03, 04 |
| T-TD-04 | The deadline | **An `AbortSignal` timer of 10 s** from the reservation, over the body read and the transaction, with service-kit's 5 s `statement_timeout` per statement (`packages/service-kit/src/store/store.ts`:24, :36) and `@soorma/env-store`'s `withTransaction` rollback (M1) | Runtime | M1's one-attempt, deadline pattern (TD-Q7 A); the signal frees the reservation and rolls back on expiry | NFR-TD-05 |
| T-TD-05 | E's store | **PostgreSQL 18.6** (`deploy/local/compose.yaml`:44, pinned by digest), M1's E store, **`synchronous_commit=on`** (:202, :337, :554), unchanged; U4's tables join `packages/env-store`'s single migration sequence | Runtime, data | Durability by commit is the store's own (NFR-TD-08); no new store | NFR-TD-07, 08, 09 |
| T-TD-06 | The identity check | **Multi-row `INSERT ... ON CONFLICT DO NOTHING ... RETURNING`** into `trace_identities`, rows sorted by (trace, span), then one `SELECT` of the conflicting identities' recorded items, then one multi-row item insert | Runtime, data | A fixed statement count per submission; one lock order across racing submissions (TD-NFR-Q4 A). The statement shape is Code Generation's to confirm against BR-TD-20, 33, 34 | NFR-TD-07 |
| T-TD-07 | The content measure | **`@soorma/jcs` `canonicalize`**, unchanged (`packages/jcs/src/index.ts`:45 to :54, :100), one value at a time | Runtime | The RFC 8785 measure U2 specified (DO-9, T-SC-05); no second serializer (TD-NFR-Q8 A) | NFR-TD-13 |
| T-TD-08 | Settings | **No cache**: one indexed read per ingest transaction | Runtime, data | BR-TD-16 as designed (TD-NFR-Q7 A) | NFR-TD-12 |
| T-TD-09 | Measurement | **A local-stack script**, run at Build and Test, reporting the acknowledgement figures, the heap peak and the read's items per second; not a CI gate | Development | M2-NFR-10: measured and reported, not gated. Its tool (a Node script over U2's OTLP JSON fixtures) is Code Generation's plan, with no new dependency | NFR-TD-04, 06, 11 |
| T-TD-10 | Tests | **Vitest** (M1's, T-09), red then green | Development | The suite every package and service already runs | NFR-TD-01 to 17 |

**Considered and not chosen**:
- **A semaphore or rate-limit library** (for example a token-bucket package): a new dependency, and a rate
  limit over time would be the volume cap OBS §9 *Volume* rules out (:1472); only in-flight work is bounded.
- **A counting JCS measure in `packages/jcs`** that stops at Bc + 1 (TD-NFR-Q8 B): a second RFC 8785
  implementation whose disagreement with `canonicalize` would change which items are `member_over_bound`.
- **A settings cache** (TD-NFR-Q7 B): it would need an invalidation rule and a stated staleness, for no
  measured cost.
- **WAL archiving or replication on the local stack** (TD-NFR-Q5 B): no requirement behind it in M2; the
  on-demand dump M1 already provides covers U4's tables (NFR-TD-09).

**Versions**: no new version is pinned. Those named above are as in the workspace at `438d34b`.
**Infrastructure Design** sets S5's `mem_limit` against NFR-TD-04, its ports, network and store role.
