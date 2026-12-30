# Tech Stack Decisions: U6 `memory-control` (M2)

**Unit**: U6 `memory-control` (for #66). **Scope**: what U6 adds to the workspace toolchain that M1 chose and
M2's U1 to U5 extended (T2-nn, T-SC-nn, T-TD-nn, T-TC-01 to T-TC-10). Every earlier decision stands unchanged.
**No new dependency** (NFR-MC-22).

| ID | Area | Choice | Kind | Rationale | Serves |
|---|---|---|---|---|---|
| T-MC-01 | S2's runtime | **`@soorma/service-kit`** as S2 already runs it (M1), with U6's operations added to `services/control-gateway/` | Runtime | U6 adds operations to an existing M1 service; no new service | NFR-MC-01, 12, 16 |
| T-MC-02 | The request throttle and body bound | **M1's S2 throttle and 16 KiB bound, unchanged** (`services/control-gateway/src/settings.ts`: 64 permits, 1 s, `Retry-After: 5`) | Runtime | Low throughput (:1087); the largest valid body is about 4 KiB *(mine)* | NFR-MC-16, 17 |
| T-MC-03 | Review's permit | **U5's in-process trace-read semaphore**, `TRACE_READ_PERMITS` (1), shared by `readTraces` and review, with M1's wait and release-once guard. No new semaphore | Runtime | One instance's memory is what it protects, and U5 measured it within bound at 1 permit (U5 `code/code-summary.md`, G4.8) | NFR-MC-12, 13, 18 |
| T-MC-04 | The act's deadline | **An `AbortSignal` timer of 5 s** over the act's transaction, with service-kit's 5 s `statement_timeout` per statement and `@soorma/env-store`'s `withTransaction` rollback, as U5's T-TC-04 | Runtime | M1's one-attempt, deadline pattern (MC-Q13 A); the rollback releases the row locks | NFR-MC-01, 03 |
| T-MC-05 | Serializing the acts | **PostgreSQL `SELECT ... FOR UPDATE`** on the candidacy, then the record, in the act's transaction; a lock wait inside the deadline | Runtime, data | The PRD's outcome for two humans (:1067) needs the loser to wait and re-read; S2 holds `UPDATE` on both tables (BR-MC-50) | NFR-MC-01, 02 |
| T-MC-06 | The seam's deadline | **A 1000 ms timer around `settle`**, the outcome *not settled* when it passes (BR-MC-20) | Runtime | Approved in Functional Design (MC-Q6 A) | NFR-MC-03 |
| T-MC-07 | The release-pending sweep | **A self-rescheduling timer in S2** (the next pass scheduled when the previous ends; first pass at start), selecting with **`FOR UPDATE SKIP LOCKED LIMIT 64`**, each release in its own transaction; stopped with S2 | Runtime, data | Passes never overlap, and replicas never take the same row; no scheduler library | NFR-MC-15 |
| T-MC-08 | Review's rendering budget | **`renderSpans` with a byte budget**, rendering in (trace, span) order and stopping as U4's page rule does (at least one item); how it learns an item's size before holding it is Code Generation's, as U4's read | Runtime, data | Bounds S2's memory whatever the cited spans' sizes (MC-NFR-Q4 A) | NFR-MC-11, 13 |
| T-MC-09 | E's store | **PostgreSQL 18.6**, M1's E store with `synchronous_commit=on`, unchanged (U4 T-TD-05); U6's migration `0010` joins `packages/env-store`'s single sequence | Runtime, data | Durability by commit is the store's own | NFR-MC-06, 07 |
| T-MC-10 | The lists' cursor | **Node's `crypto` SHA-256 over `@soorma/jcs` `canonicalize`**, as U4's and U5's cursors, bound to (E, the reader, the selection, the position) | Runtime | The same digest and binding (BR-MC-14) | NFR-MC-09 |
| T-MC-11 | Measurement | **Local-stack scripts**, as U5's `pnpm stack:control-memory`: S2's memory at Code Generation (NFR-MC-13); the lists' and review's p95 against 1 s, and the acts' p95 reported with no target, at Build and Test (NFR-MC-14); none a CI gate | Development | M2-NFR-10: measured and reported, not gated. The scripts are Code Generation's plan, with no new dependency | NFR-MC-13, 14 |
| T-MC-12 | Tests | **Vitest** (M1's), red then green | Development | The suite every package and service already runs | NFR-MC-01 to 23 |

**Considered and not chosen**:
- **`FOR UPDATE NOWAIT`** for contention (MC-NFR-Q1 B): a contended act would answer 503, not the PRD's "no
  longer a candidate" (:1067).
- **A nonzero recall interval** (MC-NFR-Q2 B): room for a cache nothing in M2 needs.
- **Paging review with a cursor** (MC-NFR-Q4 B): a cursor on a single-resource read, for the same bound.
- **A review permit of its own** (MC-NFR-Q5 B): S2 could then hold a review's rendering and a trace page at once,
  beyond what U5 measured.
- **A latency target on the acts** (MC-NFR-Q6 A): a per-request target the control face does not carry
  (`nfr-requirements.md` Step 1.5; :1085).
- **A job scheduler or queue for the sweep**: a new dependency for one timer.

**Versions**: no new version is pinned. **Infrastructure Design** decides `0010`'s tables, indexes and S2's
grants (BR-MC-50, with NFR-MC-08's `SELECT` amendment), whether S5 gets U7's now (BR-MC-51), and checks S2's
`mem_limit: 256m` against NFR-MC-13 without raising it.
