# NFR Requirements: U5 `trace-control`

**Unit**: U5 `trace-control`, the control face of Observability on S2 (`services/control-gateway/`), with
`packages/trace` (for #65). **Answers**: TC-NFR-Q1 to TC-NFR-Q4, all A, and the review's RV139-Q1 A (RV139,
audit 2026-12-26T21:04:34Z). The questions, their options and the generator's recommendations are in the plan
(`construction/working/trace-control-nfr-requirements-plan.md`, git-ignored); each answer is logged in
`audit.md` by question ID. **Design stages** (TC-Q8 A): NFR Design is skipped, M1's patterns carrying over
(one attempt, a deadline, failure is `unavailable`, fail closed); Infrastructure Design runs next.
**Seeded from the shape** (`nfr-requirements.md` Step 1.5): U5 is a **plane face, control**, citing OBS §10
*NFR Profile* (`unit-of-work.md` U5). It is loaded at its `Built against` tag, `prd-observability-v1.2`
(commit `fbf7be3`). A bare line number below is a line of `aiprd-docs/observability/requirements/prd.md` at
that tag.
**Classification**: every question was classified **technology** under `prd-gap-classification.md` Step 1.
OBS leaves each value to technical design (:1539 "set in technical design"; :1541 "an interactive budget, set
in technical design"). No specification gap, nothing contract-backed.

---

## 1. Carried Forward (OBS §10 *NFR Profile* @ v1.2, the control face)

The PRD's properties are settled and carried forward; this stage sets only the values they leave open.

| Property | The PRD's target (line) | What sets its value here |
|---|---|---|
| Consistency, settings | **Read-your-writes** for the acting principal (:1539) | NFR-TC-03 (met by design, D-1) |
| Consistency, ingest | **Ingest picks up a settings change within a bounded interval**, set in technical design (:1539) | NFR-TC-01, 02 |
| Consistency, pins | **Pins strongly ordered before expiry** (:1539); a pin takes effect before expiry can remove its spans (:1531) | NFR-TC-13 (the seam; expiry *Out*, D-2) |
| Durability | **Pins: high. Settings: high** (:1540); removal records and spent identities belong to removal and expiry (*Out*) and to U4 | NFR-TC-04, 05 |
| Human-in-the-loop latency | **Not a constraint** for configuration; **interactive for a human's read**, a budget set in technical design (:1541) | NFR-TC-06 to 09 |
| Auditability | Every principal's operation produces an attribution record; internal operations follow #28 (:1542) | Nothing new: BR-TC-08, 12, 15, 23 |
| Throughput | Low for configuration; **moderate for human reads** (:1543) | NFR-TC-06, 10 |

**Not carried**, because they belong to another face (Step 1.5: never add a property of the other face): a
per-request latency target for the settings operations; the data face's export-cycle acknowledgement and the
agent read's throughput (OBS §9, U4's NFR-TD-nn).

**Requirements served**: M2-NFR-02 (this profile); M2-NFR-10 (every budget and interval a number set here,
**measured and reported on the local stack, not a CI gate**); M2-NFR-11 (the whole stack local); M2-NFR-12
(fail closed); M2-NFR-13, 14 (security baseline and invariants blocking).

**Earlier units' NFRs stand**: M1's S2 values (`services/control-gateway/src/settings.ts`: 64 request permits,
a 1 s wait, `Retry-After: 5`; NFR-EHA-04) and its 16 KiB body bound; U4's page bounds (NFR-TD-10) and
acknowledge-after-commit (NFR-TD-08). Nothing here relaxes them. U4's NFR-TD-12 carries a pointer note
(TC-NFR-Q1 A): its "zero" is ingest's own read, with no cache; the interval under platform-set times is
NFR-TC-01.

---

## 2. New Requirements (NFR-TC-nn)

Figures marked *(mine)* are the generator's arithmetic from the cited values, not a source.

| ID | Requirement | Source | Verification |
|---|---|---|---|
| NFR-TC-01 | **The bounded interval** in which ingest picks up a settings change is **the settings write's own window**, from S2's clock read to the write's commit, at most the **5 s write deadline** (NFR-TC-02), plus the offset between S2's and S5's clocks, **zero on the local stack** (one host clock, M2-NFR-11). An ingest transaction that starts at or after the effective time but reads the settings before the commit applies the earlier row (`packages/trace/src/ingest.ts`:82 to :84). The write reads S2's time **as late as it can**: under the lock, after the latest row, just before the attribution record and the row insert (BR-TC-07, 08). A hosted deployment carries the clock offset | TC-NFR-Q1 A; :1539; TC-Q13 A; BR-TC-03, 07, 08 | **Measured and reported** at Build and Test on the local stack, not a CI gate: the p95 duration of `setTraceSettings`' transaction, from the clock read to the commit. A test: a change's row becomes visible to ingest's settings read on the next submission after its 200 |
| NFR-TC-02 | **The settings write's deadline: 5 s, one attempt**, over the whole transaction (the lock's wait, the latest row, the record, the row, the view, the commit), with service-kit's **5 s** statement timeout per statement (`packages/service-kit/src/store/store.ts`:24). Past it: rollback, **503 `unavailable`**, `Retry-After: 5`, nothing written, no attribution record | TC-NFR-Q1 A; D-5; TC-Q8 A | A test: the write held past 5 s (a held lock or a slow statement): 503, no row, no record |
| NFR-TC-03 | **Read-your-writes** on settings: E has one store and no replica (U4 NFR-TD-09); `setTraceSettings` returns the view read in its own transaction (BR-TC-09), and every later read on that store sees the committed row. No value to set | D-1; :1539; BR-TC-09 | TC-TC-001: the response and a following `readTraceSettings` both show the change |
| NFR-TC-04 | **Durability, settings and pins**: E's store runs with **`synchronous_commit=on`** (U4 NFR-TD-08; `deploy/local/compose.yaml`:227, :364, :611). A settings change is acknowledged only after its row and record commit; a pin commits in the citing record's transaction, so it is durable when the caller's act is. M1's on-demand backup dumps the whole `soorma_env` database (U4 NFR-TD-09), so the pin table and `trace_settings` are in every dump with no change. Replication and hosted backups are carried to the first hosted deployment | D-1; :1540; U4 NFR-TD-08, 09; M2-NFR-11 | An integration test on the local stack: a settings change and a held pin are read back after E's store restarts; NFR-TC-05 |
| NFR-TC-05 | **Restore keeps U5's rows and grants**: `packages/env-store/test/restore.test.ts` is extended: `TABLES` gains the pin table, seeded with one held and one released pin; the seed gains a `trace_settings` row whose `changed` is one setting; `checkPrivileges` (S2's role) gains BR-TC-30's grants: `SELECT, INSERT` on `trace_settings` and `SELECT` on `trace_items` succeed; `UPDATE` and `DELETE` on both, and anything on the pin table, are refused (42501). **Foreseen test change T-6, class 1** (adds coverage, relaxes nothing), for approval at Code Generation Part 1, beside T-1 to T-5 (`functional-design/business-rules.md`, *Foreseen Changes to U4*) | TC-NFR-Q2 A; :1540; TC-Q12 A | `restore.test.ts` green with the extension; a dump that lost a pin or one of S2's grants fails it |
| NFR-TC-06 | **S2's read permits**: **4** concurrent human `readTraces` per S2 instance, inside S2's 64 request permits, a wait of at most **1 s**, then **503 `unavailable`**, `Retry-After: 5`, no items and no attribution record. The page bounds stay U4's: at most 512 items and 4 MiB of items as serialized, always at least one item (NFR-TD-10). S2 then holds at most **4 pages of 4 MiB**, about 16 MiB, plus at most four oversized single items *(mine)* | TC-NFR-Q3 A; :1541, :1543; U4 NFR-TD-03, 10 | A test: a fifth concurrent read waits, and at 1 s is answered 503, no items, no record *Pointer note (Code Generation, CG-TC-F1 A; RV159, 2026-12-28T08:59:11Z): S2 runs **1** read permit (`TRACE_READ_PERMITS`), not 4: with 4, G4.8 measured 256.0 MiB, above 230.4 MiB (CG-TC-F1). The wording here is kept as approved; the 1 s wait and 503 stand; see U5 `infrastructure-design.md` §7* |
| NFR-TC-07 | **The human read's interactive budget**: the p95 time to the **first page** of a trace of 512 items of U2's valid fixture shapes, at the default `limit`, target **1 s** | TC-NFR-Q3 A; :1541; M2-NFR-10 | **Measured and reported** at Build and Test on the local stack, not a CI gate |
| NFR-TC-08 | **S2's memory, measured** (RV139-Q1 A): S2's peak memory on the local stack with **four concurrent human reads of oversized single items, then four of maximum pages** (as U4 measured S5, D-ID-TD-10), against S2's **`mem_limit: 256m`** (`deploy/local/compose.yaml`:106, the one definition every S2 uses). **Measured at Code Generation.** A peak above **230.4 MiB (90 %)** *(mine: 0.9 × 256)* is a **stop for the human**; the limit is **never raised** to pass it | RV139-Q1 A; TC-NFR-Q3 A; U4 D-ID-TD-10; M2-NFR-10 | The measurement's report in U5's `code/code-summary.md`, each phase's peak against 230.4 MiB; not a CI gate |
| NFR-TC-09 | **The human read's failure pattern is M1's**: NFR-TC-06's wait, each statement's 5 s timeout, one attempt, failure `unavailable` (503, `Retry-After: 5`) with no items (BR-TC-15). No new deadline | TC-NFR-Q3 A; TC-Q8 A; :1541 | A statement timeout injected in the read: 503, no items; the attribution write failing: 503, no items |
| NFR-TC-10 | **The settings operations' load**: configuration is low-throughput and not latency-constrained (:1541, :1543). S2's request throttle (64 permits, 1 s) and its 16 KiB body bound cover `setTraceSettings` and `readTraceSettings`, with no permit of their own. The largest valid `setTraceSettings` body is under 100 bytes *(mine)* | D-3; :1541, :1543; NFR-EHA-04 | M1's throttle tests unchanged; a 16 KiB + 1 body: 413 |
| NFR-TC-11 | **The human read's body fits S2's 16 KiB bound**: at most 64 `logicalAgents` of at most 64 characters, 16 `kinds`, a 512-character cursor and two 35-character times, about 6 KiB as JSON *(mine, from `components.openapi.yaml`:172 to :177 and `plane-gateway.openapi.yaml` `TraceReadRequest`, :135)*. S2's bound is not changed | D-4; SECURITY-05 | A test: the largest valid read body is accepted |
| NFR-TC-12 | **The pin path's cost**: `pin` issues **one existence check and one multi-row insert** for any number of spans, the rows **sorted by (trace, span)** so two citing transactions take their locks in one order (as U4's NFR-TD-07); `release` one update; `isKept` one recursive query. **No count bound in U5**: each caller bounds the spans a citation names at its own NFR Requirements (U6 to U9) | TC-NFR-Q4 A; BR-TC-19 to 21 | A test: a 1-span and a 64-span pin issue the same number of statements; two pins over overlapping spans in opposite orders both complete without a deadlock |
| NFR-TC-13 | **Pins before expiry, the seam**: expiry is *Out* in M2. A pin commits in the citing record's transaction (BR-TC-19), so a confirmed citation's pin exists before the caller acknowledges; expiry, when added, reads held pins through `isKept` in its own transaction (BR-TC-21). Nothing to measure in M2 | D-2; :1531, :1539 | TC-TC-005 (the kept rule); recorded for the expiry unit |
| NFR-TC-14 | **No new dependency**: the advisory lock, the recursive query and the cursor's digest use PostgreSQL and Node's `crypto`, already in use (`tech-stack-decisions.md`) | D-6 | `check:deps` unchanged and green |
| NFR-TC-15 | **Every overload outcome is an availability failure, never a refusal**: a read-permit or request-permit wait past 1 s and the write deadline are 503 `unavailable` with `Retry-After`, nothing written, no attribution record; logged as M1's `throttle.refused` with a code naming the limit (`requests`, `reads`) or the deadline. They bound work **in flight**, not volume over time | TC-NFR-Q3 A; TC-NFR-Q1 A; M2-NFR-12; U4 NFR-TD-17 | NFR-TC-02 and 06's tests assert nothing written; `logs.test.ts`: each code logged, no body or cursor |

---

## 3. Build-Time Questions Found While Writing (classified before resolving)

| ID | Question | Class | Resolution |
|---|---|---|---|
| TC-NFR-B1 | Which workload does RV139-Q1 A's "four concurrent maximum-page human trace reads" mean, given a page holds one item above 4 MiB alone? | **Technology**: the shape of a measurement the answer asked for "as U4 did for S5" | Both of U4's phases: four oversized single items, then four maximum pages (NFR-TC-08), as U4's S5 measurement ran (U4 `code/code-summary.md`:171 to :178) |
| TC-NFR-B2 | Where is the write's clock read in its transaction? | **Technology**: inside TC-NFR-Q1 A ("as late as it can") | Under the lock, after the latest row, before the record and the row (NFR-TC-01), consistent with BR-TC-07, 08 |
| TC-NFR-B3 | How is a deadline overrun logged? | **Technology**: M1's pattern | M1's `throttle.refused` with a code for the deadline (NFR-TC-15) |

None changes a property the PRD states, and none is contract-backed.

---

## 4. Security Compliance (per clause; security-baseline, `local-only`)

Every *(hosted)* clause is **N/A for the milestone, carried**, by reference to `aidlc-state.md`, *Carried
Security Obligations*. The Functional Design's per-rule outcomes (`functional-design/business-logic-model.md`
§7) stand; this table records what this stage sets.

| Rule | Clause | Outcome | Basis |
|---|---|---|---|
| SECURITY-05 | Request body size limits at the framework level | Compliant; value confirmed | S2's 16 KiB bound covers all three operations, the largest valid body about 6 KiB (NFR-TC-10, 11) |
| SECURITY-05 | Maximum sizes on arrays and payloads | Compliant | The read's arrays and `limit` as U4 (NFR-TD-10); the response page bounded (NFR-TC-06) |
| SECURITY-05 | Type, format, string lengths; sanitization; injection | Compliant | Unchanged from Functional Design (closed schemas; parameterized SQL) |
| SECURITY-10 | Dependency pinning; scanning; unused; trusted sources; CI/CD integrity | Compliant | No new dependency (NFR-TC-14) |
| SECURITY-10 | SBOM *(hosted)* | N/A for the milestone, carried | *Carried Security Obligations* |
| SECURITY-11 | Rate limiting | Compliant; values set | S2's request throttle and the 4 read permits (NFR-TC-06, 10) *Pointer note (Code Generation, CG-TC-F1 A; RV159, 2026-12-28T08:59:11Z): S2 runs **1** read permit (`TRACE_READ_PERMITS`), not 4: with 4, G4.8 measured 256.0 MiB, above 230.4 MiB (CG-TC-F1). The wording here is kept as approved; the 1 s wait and 503 stand; see U5 `infrastructure-design.md` §7* |
| SECURITY-11 | Misuse cases | Compliant | Added: a flood of maximum-page reads exhausting S2's memory (4 permits, measured against 256m, NFR-TC-06, 08); a held settings lock stalling configuration (the 5 s deadline, NFR-TC-02); racing citations deadlocking on pins (sorted inserts, NFR-TC-12) *Pointer note (Code Generation, CG-TC-F1 A; RV159, 2026-12-28T08:59:11Z): S2 runs **1** read permit (`TRACE_READ_PERMITS`), not 4: with 4, G4.8 measured 256.0 MiB, above 230.4 MiB (CG-TC-F1). The wording here is kept as approved; the 1 s wait and 503 stand; see U5 `infrastructure-design.md` §7* |
| SECURITY-11 | Separation of concerns; defense in depth | Compliant | The limits sit in S2's edge; the store's keys and the lock still order the writes |
| SECURITY-13 | Data integrity | Compliant | Nothing acknowledged before commit (NFR-TC-04); a deadline rolls back whole (NFR-TC-02); restore proven with U5's rows and grants (NFR-TC-05) |
| SECURITY-13 | Deserialization safety; artifact integrity; CDN | Compliant; N/A | Unchanged from Functional Design; no CDN or artifact change |
| SECURITY-14 | Monitoring | Compliant | Overload outcomes logged per limit (NFR-TC-15); the measured figures reported (NFR-TC-01, 07, 08) |
| SECURITY-14 | Alerting, log integrity, retention *(hosted)* | N/A for the milestone, carried | *Carried Security Obligations* |
| SECURITY-15 | Fail closed; resource cleanup | Compliant | Every limit and deadline answers `unavailable`, never a pass; permits released once; the transaction and its advisory lock released on rollback (NFR-TC-02, 15) |
| SECURITY-15 | Catch and handle; generic errors; global handler | Compliant | Unchanged from Functional Design |
| SECURITY-01 to 04, 06, 07, 08, 09, 12 | Every clause | Unchanged from Functional Design | This stage sets no encryption, network, header, IAM, authorization, credential or HTML value; Infrastructure Design owns the migration, grants and S2's `mem_limit` check; their *(hosted)* clauses N/A for the milestone, carried |

**Security findings**: none.

## 5. Invariant Coverage (what NFR Requirements adds)

| Code | Status | NFR basis |
|---|---|---|
| I1 Isolation | Covered, unchanged | Every limit is per instance and holds no environment's data; the write lock is keyed on E (NFR-TC-02) |
| I2 Perimeter enforcement | Covered, unchanged | The read's limits hold whatever the client sends (NFR-TC-06, 11) |
| I4 Attribution recoverable | Covered, unchanged | Records commit with their rows; an overload or deadline writes neither (NFR-TC-02, 15) |
| I7 Contract compatibility | Covered, unchanged | No bound in the contract changes; the read's bounds are U4's |
| I8 Packaging rule | Covered, unchanged | The limits bound work in flight, never volume over time; no commercial quota (NFR-TC-15) |
| I3, I5, I6, I9, I10 | Covered, unchanged | `functional-design/invariant-coverage-matrix.md` |
| I11 No technology selection | N/A | Construction selects technology by design |

`invariant-coverage-matrix.md` is not edited at this stage. **Invariant findings**: none.

## 6. L1 Coverage Re-check

The L1 gate's blocking stages are Functional Design, Code Generation and Build and Test; this stage re-checks
the rows its values touch, without editing `l1-coverage-matrix.md` (covered 12, N/A 2, missing 0). Row 13 (the
control face's NFR profile), N/A at Functional Design by design, now has its values: read-your-writes
(NFR-TC-03), the bounded interval (NFR-TC-01, 02), durability (NFR-TC-04, 05) and the interactive read
(NFR-TC-06 to 09). Rows 4 (never retroactive; the interval), 7 and 8 (pins) stay **Covered**, now with values.
No row is added and none becomes missing. Result: covered 12, N/A 2, missing 0.
