# Tech Stack Decisions: U5 `trace-control` (M2)

**Unit**: U5 `trace-control` (for #65). **Scope**: what U5 adds to the workspace toolchain that M1 chose and
M2's U1 to U4 extended (T2-nn, T-SC-nn, T-TD-01 to T-TD-10). Every earlier decision stands unchanged. **No new
dependency** (NFR-TC-14).

| ID | Area | Choice | Kind | Rationale | Serves |
|---|---|---|---|---|---|
| T-TC-01 | S2's runtime | **`@soorma/service-kit`** as S2 already runs it (M1), with the three operations added to `services/control-gateway/` | Runtime | U5 adds operations to an existing M1 service; no new service | NFR-TC-02, 06, 10 |
| T-TC-02 | The request throttle and body bound | **M1's S2 throttle and 16 KiB bound, unchanged** (`services/control-gateway/src/throttle.ts`; `settings.ts`: 64 permits, 1 s, `Retry-After: 5`) | Runtime | Configuration is low-throughput (:1543); the largest valid body is about 6 KiB | NFR-TC-10, 11 |
| T-TC-03 | The read permits | **An in-process counting semaphore** of 4 for S2's `readTraces`, with M1's wait and release-once guard, as U4's T-TD-03 on S5. No library | Runtime | One instance's memory is what it protects (NFR-TC-08) | NFR-TC-06, 08, 15 *Pointer note (Code Generation, CG-TC-F1 A; RV159, 2026-12-28T08:59:11Z): S2 runs **1** read permit (`TRACE_READ_PERMITS`), not 4: with 4, G4.8 measured 256.0 MiB, above 230.4 MiB (CG-TC-F1). The wording here is kept as approved; the 1 s wait and 503 stand; see U5 `infrastructure-design.md` §7* |
| T-TC-04 | The settings write's deadline | **An `AbortSignal` timer of 5 s** over the write's transaction, with service-kit's 5 s `statement_timeout` per statement and `@soorma/env-store`'s `withTransaction` rollback, as U4's T-TD-04 | Runtime | M1's one-attempt, deadline pattern (TC-Q8 A); the rollback releases the advisory lock | NFR-TC-01, 02 |
| T-TC-05 | The environment write lock | **PostgreSQL `pg_advisory_xact_lock`** on a key derived from E, inside the write's transaction | Runtime, data | Needs no table privilege, so `trace_settings` stays insert-only for S2 (BR-TC-07, 30); released at commit or rollback. The key's derivation is Code Generation's | NFR-TC-01, 02 |
| T-TC-06 | E's store | **PostgreSQL 18.6**, M1's E store with `synchronous_commit=on`, unchanged (U4 T-TD-05); U5's migration `0009` joins `packages/env-store`'s single sequence | Runtime, data | Durability by commit is the store's own (NFR-TC-04) | NFR-TC-04, 05 |
| T-TC-07 | The pin path and the kept rule | **One existence check and one multi-row `INSERT`, rows sorted by (trace, span)**; **one `WITH RECURSIVE` query** for `isKept`, its visited set stopping a cycle | Runtime, data | A fixed statement count and one lock order (TC-NFR-Q4 A); the statement shapes are Code Generation's to confirm against BR-TC-19 to 21 | NFR-TC-12 |
| T-TC-08 | The human cursor's digest | **Node's `crypto` SHA-256 over `@soorma/jcs` `canonicalize`**, as U4's cursor | Runtime | The same digest, with the tagged human input (BR-TC-16) | BR-TC-16 |
| T-TC-09 | Measurement | **Local-stack scripts**, as U4's `pnpm stack:plane-memory`: S2's memory at Code Generation (NFR-TC-08); the write's p95 duration and the read's first-page p95 at Build and Test (NFR-TC-01, 07); none a CI gate | Development | M2-NFR-10: measured and reported, not gated. The scripts are Code Generation's plan, with no new dependency | NFR-TC-01, 07, 08 |
| T-TC-10 | Tests | **Vitest** (M1's), red then green | Development | The suite every package and service already runs | NFR-TC-01 to 15 |

**Considered and not chosen**:
- **A table lock or `SELECT ... FOR UPDATE`** for the write's serialisation: each needs `UPDATE` (or more) on
  `trace_settings`, which BR-TC-30 does not grant.
- **A lock in ingest's settings read** to make the interval zero (TC-NFR-Q1 C): a lock on every ingest
  transaction, and a change to U4's code, for a guarantee the PRD does not ask.
- **No read permits on S2** (TC-NFR-Q3 B): 64 concurrent 4 MiB pages, about 256 MiB *(mine)*, against a 256m
  limit.
- **A per-call span bound in `pin`** (TC-NFR-Q4 B): a number with no basis, which a caller might have to raise.

**Versions**: no new version is pinned. **Infrastructure Design** decides `0009`'s tables, indexes and S2's
grants, and checks S2's `mem_limit: 256m` against NFR-TC-08 without raising it.
