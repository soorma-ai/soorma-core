# NFR Requirements: U6 `memory-control`

**Unit**: U6 `memory-control`, the control face of Memory on S2 (`services/control-gateway/`), with
`packages/memory`, `seams/promotion-approval` and one addition to `packages/trace` (for #66). **Answers**:
MC-NFR-Q1 to Q5, Q7 and Q8 A (RV184, audit 2026-12-30T07:47:11Z); MC-NFR-Q6 B (RV185, audit
2026-12-30T07:51:00Z, re-decided after the rule re-check, `nfr-requirements.md` Step 1.5). The questions, their
options and the generator's recommendations are in the plan
(`construction/working/memory-control-nfr-requirements-plan.md`, git-ignored); each answer is logged in
`audit.md` by question ID. **Design stages** (MC-Q13 A): NFR Design is skipped, M1's patterns carrying over
(one attempt, a deadline, failure is `unavailable`, fail closed); Infrastructure Design runs next.
**Seeded from the shape** (`nfr-requirements.md` Step 1.5): U6 is a **plane face, control**, citing MEM §10
*NFR Profile* (M2-NFR-04). It is loaded at its `Built against` tag, `prd-memory-v1.1` (commit `1758908`). A bare
line number below is a line of `aiprd-docs/memory/requirements/prd.md` at that tag.
**Classification**: every question was classified **technology** under `prd-gap-classification.md` Step 1.
MEM leaves each value to technical design (:1083 "set in technical design"; :1085 "a budget set in technical
design"; :1075 "the mechanism is technical design"). No specification gap, nothing contract-backed.

---

## 1. Carried Forward (MEM §10 *NFR Profile* and *Failure Modes* @ v1.1, the control face)

The PRD's properties are settled and carried forward; this stage sets only the values they leave open.

| Property | The PRD's target (line) | What sets its value here |
|---|---|---|
| Consistency, approval | **Approval is atomic**: the approval state, tier, scope, approval record and kept pins change together or not at all (:1083) | BR-MC-25 (Functional Design); NFR-MC-01 bounds the transaction |
| Consistency, proposal | **Proposal is atomic with its pins** (:1083) | BR-MC-41 (`openCandidacy`, U7's caller); no value to set |
| Consistency, read-your-writes | **Read-your-writes** for the acting human (:1083) | NFR-MC-05 (met by design, D-2) |
| Consistency, recall | Approval and rejection **reach agents' recall within a bounded interval**, set in technical design (:1083); deprecation *Out* | NFR-MC-04 |
| Consistency, serialization | **Transitions on one record serialized** (:1083); two humans on one candidate: one wins, the other sees it is no longer a candidate (:1067) | NFR-MC-01, 02 |
| Durability | **Approval records: high, immutable. Records, pins and domains: high** (:1084) | NFR-MC-06, 07 |
| Human-in-the-loop latency | **Not a constraint** for review: **no expiry in core**. **Interactive** for a human's retrieval, inspection and review screen, a budget set in technical design (:1085) | NFR-MC-14 (the budgets); NFR-MC-20 (no expiry) |
| Auditability | Every principal's operation produces an attribution record (PF FR-025); internal operations follow #28 (:1086) | NFR-MC-23 (Functional Design's BR-MC-23, 29, 45, 46 unchanged) |
| Throughput | **Low** for review, approval and domain management; **moderate for human reads** (:1087) | NFR-MC-12, 16 |
| Failure, paging | A listing or a selection larger than one response is **paged**; the mechanism is technical design (:1075) | NFR-MC-09, 11 |
| Failure, the seam | No seam outcome: the candidate stays a candidate; the actor sees the failure (:1071) | NFR-MC-03 (D-1) |
| Failure, the validity query | No answer refuses the grant of `memory:approve:{D}` (:1072) | NFR-MC-19 (D-8) |

**Not carried**, because they belong to another face (Step 1.5): recall's and memory write's per-call latency
budgets, the writing agent's read-your-writes, and reflection's run budget (MEM §9's profile, :1021 to :1026;
U7's and U9's). **No per-request latency target is set for the acts** (MC-NFR-Q6 B): review is not latency
constrained (:1085). The removal rows of the profile and the failure modes are *Out* in M2.

**Requirements served**: M2-NFR-04 (this profile); M2-NFR-10 (every budget and interval a number set here,
**measured and reported on the local stack, not a CI gate**); M2-NFR-11 (the whole stack local); M2-NFR-12
(fail closed); M2-NFR-13, 14 (security baseline and invariants blocking).

---

## 2. NFR Requirements

| ID | Requirement | Source | Verification |
|---|---|---|---|
| NFR-MC-01 | **The act's deadline: 5 s, one attempt**, over the whole of `approve` and `reject` (BEGIN to COMMIT: the lock's wait, authority, grant provenance, the seam's 1000 ms, the writes, the release under its savepoint), with service-kit's **5 s** statement timeout per statement (`packages/service-kit/src/store/store.ts`:23, `STATEMENT_TIMEOUT_MS`). Past it: rollback, **503 `unavailable`**, `Retry-After: 5`, nothing changed, no attribution record (NFR-MC-18). The not-settled path's own attribution transaction (BR-MC-23) runs after the rollback under the statement timeout | MC-NFR-Q1 A; :1083; U5 NFR-TC-02 | A test: an act held past 5 s answers 503 and changes nothing |
| NFR-MC-02 | **Contention**: a second act on the same candidacy **waits on the row lock** within its own deadline, then reads the settled outcome and answers **409 `condition_not_met` (`not_a_candidate`)**. A detected deadlock is 503 `unavailable`, one attempt. Every U6 path takes the candidacy, then the record, then (through U5's `release`) the pins (D-9) | MC-NFR-Q1 A; :1067; BR-MC-16 | TC-MC-014: two concurrent acts, one 200 and one 409 `not_a_candidate`; no deadlock between approve, reject and the sweep |
| NFR-MC-03 | **The seam's deadline: 1000 ms** (BR-MC-20), inside NFR-MC-01. No answer within it is *not settled*: nothing changes, the act stays attributed (BR-MC-23). If NFR-MC-01's deadline passes first, the act is 503 with nothing recorded (MC-NFR-B4) | D-1; :1071; MC-Q6 A | Unit: a hanging test seam is not settled at 1000 ms; an act whose lock wait leaves less than the seam's time answers 503 |
| NFR-MC-04 | **The bounded interval for recall is zero after commit**: U6 holds no cache or copy of a record's state, and the act commits state, tier and scope in one transaction to E's one store (BR-MC-25), so a recall starting after the commit sees it. **Carried to U7** (§5) | MC-NFR-Q2 A; :1083; U4 NFR-TD-12 | Nothing to measure in U6; U7's e2e: a recall immediately after approval finds the record, after rejection does not |
| NFR-MC-05 | **Read-your-writes** for the acting human: E has one store and no replica (U4 NFR-TD-09); the act commits before its answer (BR-MC-26), and a later read on that store sees it. No value to set | D-2; :1083 | TC-MC-005: an immediate read shows the outcome |
| NFR-MC-06 | **Durability**: E's store runs with **`synchronous_commit=on`** (U4 NFR-TD-08; `deploy/local/compose.yaml`:227, :364, :611). An act, a registration and an approval record are acknowledged only after commit. **Approval records are immutable**: S2 holds no `UPDATE` or `DELETE` on `approval_records` (BR-MC-32, 50); domains are never deleted or renamed (BR-MC-03) | :1084; U4 NFR-TD-08 | The grants test (NFR-MC-07); a test: an answer follows the commit |
| NFR-MC-07 | **Restore keeps U6's rows and grants**: `packages/env-store/test/restore.test.ts` is extended. `TABLES` gains `knowledge_domains`, `memory_records`, `memory_citations`, `memory_candidacies` and `approval_records`, seeded with a domain, an approved and a rejected candidacy (one with `release_pending`) and their approval records; `checkPrivileges` gains BR-MC-50's grants and refusals (no `UPDATE` or `DELETE` on `approval_records` or `knowledge_domains`; no `DELETE` or `TRUNCATE` anywhere). The pin-table denials change with NFR-MC-08. **To Infrastructure Design** (§6), listed as a foreseen test change for Code Generation Part 1 | MC-NFR-Q8 A; :1084; U5 NFR-TC-05 | The extended `restore.test.ts`, run as M1 and U5 run it |
| NFR-MC-08 | **S2's grant on the pin table**: `SELECT, UPDATE` on `trace_pins` for U5's `release`, called by `reject` and the sweep (BR-MC-27, 28); `INSERT`, `DELETE` and `TRUNCATE` still refused. `UPDATE` is BR-MC-50's, as U5's BR-TC-24 ("U6: S2 release") and D-ID-TC-03 foresee; **`SELECT` is new**, because `releasePins` filters with `WHERE` and returns `RETURNING id` (`packages/trace/src/sql.ts`:197 to :201): **an amendment to BR-MC-50, to be recorded at Infrastructure Design** (§6). `restore.test.ts`:246 and :248 (`SELECT`, `UPDATE` on `trace_pins`) leave S2's denied list there. *Pointer note (Infrastructure Design; MC-ID-Q2, RV188), 2026-12-30: S2's `UPDATE` on `trace_pins` is column-level, **`UPDATE (released_at)` only**, beside table-level `SELECT` (BR-MC-50, amended). So `restore.test.ts`:248 (`UPDATE trace_pins SET citing_id`) **stays refused**, and only :246 leaves S2's denied list. The wording above is kept as approved; see U6 `infrastructure-design.md` §4* | MC-NFR-Q8 A; SECURITY-06 | The grants test: S2's `release` succeeds; `INSERT`, `DELETE`, `TRUNCATE` on `trace_pins` refused |
| NFR-MC-09 | **List bounds**, for the domain list, the candidate list and the approval history alike: `limit` **1 to 512, absent means 512**, and at most **4 MiB of items as serialized**, always at least one item (U4's page rule); the cursor 1 to 512 characters, opaque, bound to (E, the reader, the selection, the position) (BR-MC-14) | MC-NFR-Q3 A; :1075; U4 NFR-TD-10; `control-gateway.openapi.yaml`:565 to :569 | A test per list: 513 items page as 512 and 1; a `limit` of 0 or 513 is `malformed_request`; another reader's cursor is `malformed_request` at `/cursor` |
| NFR-MC-10 | **At most 64 citations per record**: `insertAgentRecord` refuses more as a `RangeError` (a programming error in the caller, U7). U7's wire schema states the same bound (§5). Recorded here; BR-MC-40 is not edited (RV185 step 4) | MC-NFR-Q4 A; U5 NFR-TC-12 | Unit: 64 citations written; 65 refused, nothing written |
| NFR-MC-11 | **Review's rendering budget**: reached spans are rendered up to **4 MiB of rendered items as serialized, always at least one**, in the citations' order by (trace, span) (MC-NFR-B2); each further reached citation is returned as its reference with `notRendered: over_budget`, read with `readTraces`; an unreached citation with `notRendered: unreached`; a reached citation whose span is not recorded in E with `notRendered: not_recorded`, the open enum's third value (MC-NFR-B1 A, RV186). Amends BR-MC-12, 12a and `CandidateReview`, each marked *(MC-NFR-Q4)* | MC-NFR-Q4 A; :1075; FR-017 | TC-MC-004 with the amended verification (BR-MC-12, 12a): the budget, the first span alone above it, the three markers |
| NFR-MC-12 | **Review's permit**: review takes **S2's one trace-read permit** (`TRACE_READ_PERMITS`, `services/control-gateway/src/settings.ts`:30), shared with `readTraces`; a wait of at most **1 s** (`PERMIT_WAIT_MS`, :16), then **503 `unavailable`**, `Retry-After: 5`, nothing returned, no attribution record. The lists take no read permit: their pages hold no span items | MC-NFR-Q5 A; :1087; U5 NFR-TC-06 and CG-TC-F1 | A test: a review while a `readTraces` holds the permit waits, and at 1 s is answered 503, no record |
| NFR-MC-13 | **S2's memory, measured at Code Generation** (as U5's NFR-TC-08): S2's peak on the local stack, against **`mem_limit: 256m`** (`deploy/local/compose.yaml`:106), with four concurrent reviews of a candidate at NFR-MC-10 and 11's bounds (64 reached citations), a record content of **1 MiB** of placeholder text, and one `readTraces` alongside, in two phases: the reached spans filling the 4 MiB budget, then a first reached span above it (MC-NFR-B3). Answers of 503 from the shared permit are expected and reported. A peak above **230.4 MiB (90 %)** is a **stop for the human**; the limit is **never raised**. **Carried to U7**: a content bound above 1 MiB re-runs this measurement (§5). *Pointer note (Infrastructure Design; MC-ID-Q1, P1, P2, RV188/RV189), 2026-12-30: **U6's Code Generation measures S2 idle only.** Every list phase and the review phases (four concurrent reviews, 64 reached citations, the two phases of MC-NFR-B3, the 230.4 MiB stop) run at **U7's Code Generation**, as soon as `proposeCandidate` exists, before U7's own measurement. The content used is **the larger of 1 MiB and U7's content bound** (MC-ID-P2), so there is no separate re-run. Until U7, no stack can hold a candidate, so the review path cannot be reached. The wording above is kept as approved; see U6 `infrastructure-design.md` §7 and §5 below* | MC-NFR-Q5 A; U5 NFR-TC-08; M2-NFR-10 | The measurement's report in U6's `code/code-summary.md`, each phase's peak against 230.4 MiB; not a CI gate |
| NFR-MC-14 | **The interactive budgets**: target **1 s at p95** for the first page of each list (512 items) and for a review of a candidate with 64 reached citations of U2's valid fixture shapes. **The acts' p95** (approve, reject, under the single-actor default) is **measured and reported, with no target** (review is not latency constrained, :1085). All measured on the local stack at Build and Test, **not a CI gate**; a miss is reported, not a failure | MC-NFR-Q6 B (RV185); :1085; M2-NFR-10; U4 NFR-TD-06, U5 NFR-TC-07 | **Measured and reported** at Build and Test |
| NFR-MC-15 | **The release-pending sweep**: at S2's start, then every **60 s** after the previous pass ends (passes never overlap); a pass selects at most **64** `rejected` candidacies with `release_pending` (`FOR UPDATE SKIP LOCKED`), each released in its own transaction under the statement timeout; one batch per pass; a failure is logged and left pending for the next pass. No attribution record (BR-MC-29) | MC-NFR-Q7 A; BR-MC-28; RV175-Q1 B | Unit: a pass driven directly (no wait on the interval) releases a pending candidacy; an injected failure leaves it pending; 65 pending take two passes |
| NFR-MC-16 | **Domain management's and the acts' load**: low throughput (:1087). S2's request throttle (**64** permits, a **1 s** wait, `settings.ts`:13, :16) covers `registerDomain`, the domain reads, the lists, the acts and the history, with no permit of their own | D-3; :1087 | Unchanged M1 throttle tests |
| NFR-MC-17 | **Every U6 body fits S2's 16 KiB bound**: `{name}` at most 64 characters (`DomainName`, `contract/conventions/components.openapi.yaml`:240 to :248); `{tier}` one of two values; `{reason}` at most 1024 characters, at most 4096 bytes as UTF-8 *(mine)*. No change to the bound | D-4; SECURITY-05 | Raw HTTP: a reason of 1025 characters is `malformed_request` |
| NFR-MC-18 | **Overload is unavailability, never a refusal**: a request-permit or read-permit wait past 1 s and the act's deadline are 503 `unavailable` with `Retry-After: 5`, nothing changed, no attribution record; logged as M1's `throttle.refused` with a code naming the limit (`requests`, `reads`) or the deadline. They bound work **in flight**, not volume over time | D-5; M2-NFR-12; U4 NFR-TD-17; U5 NFR-TC-15 | NFR-MC-01 and 12's tests assert nothing written; `logs.test.ts`: each code logged, no body |
| NFR-MC-19 | **The validity query's deadline is U3's**: it runs inside `checkGrantCeiling` under `FAMILY_CHECK_DEADLINE_MS = 1000`; no answer refuses the grant | D-8; :1072; BR-MC-08 | TC-MC-003, 012 |
| NFR-MC-20 | **No expiry** for a candidacy: nothing ages it | D-7; :1085; BR-MC-13 | Review |
| NFR-MC-21 | **The content bound is U7's** (RV176-Q2 A): `content` is `text`; U6 reads it in review only. NFR-MC-13 assumes 1 MiB | D-6 | — |
| NFR-MC-22 | **No new dependency**: row locks, `SKIP LOCKED`, savepoints and the cursor use PostgreSQL and Node's `crypto`, already in use (`tech-stack-decisions.md`) | D-10 | `check:deps` unchanged and green |
| NFR-MC-23 | **Auditability**: every principal's operation writes one attribution record in its transaction (BR-MC-45); an unsettled act writes its own after rollback (BR-MC-23); the sweep and the validity query write none (BR-MC-09, 29); an overload or deadline outcome writes none (NFR-MC-18) | :1086; PF FR-025 | Functional Design's tests (TC-MC-005 to 007, 013) |

---

## 3. Build-Time Questions Found While Writing (classified before resolving)

| ID | Question | Class | Resolution |
|---|---|---|---|
| MC-NFR-B1 | **What review returns for a reached citation whose span `renderSpans` omits**, not being recorded in E. `reachesSpan` reads nothing in M2 (`packages/trace/src/reach.ts`:24 to :35), so reach does not imply existence; MC-NFR-Q4 A's markers name only `unreached` and `over_budget`. In M2 the case is unreachable: `openCandidacy` checks each citation is recorded (BR-MC-41), pins hold the spans, no role may delete an item, and removal and expiry are *Out* | **Technology** (the response's mechanics; the PRD fixes only that review shows the cited spans under a reaching read, FR-017). **Silent in the design**: raised to the human | **Resolved** (MC-NFR-B1 A, RV186): the citation is returned as its reference with `notRendered: not_recorded`, a third value of the open enum, so the shape holds when removal (FR-023, governed removal) or expiry arrives (NFR-MC-11; BR-MC-12; `CandidateReview`) |
| MC-NFR-B2 | In what order does review render reached spans under the budget? | **Technology**: inside MC-NFR-Q4 A | By (trace, span), the citation key's order (domain-entities §1.3), so the outcome is deterministic |
| MC-NFR-B3 | Which workload does MC-NFR-Q5 A's measurement run? | **Technology**: the shape of a measurement the answer asked for "as U5's NFR-TC-08" | Two phases, as U5's: the budget filled by reached spans, then a first reached span above it; four concurrent reviews with one `readTraces` (NFR-MC-13) |
| MC-NFR-B4 | If the act's 5 s deadline passes while the seam is still running, what does the human see? | **Technology**: error-handling mechanics; the PRD fixes only that no outcome changes nothing (:1071) | 503 `unavailable`, nothing recorded, as every deadline (NFR-MC-03, 18); the seam's own 1000 ms gives *not settled* when it passes first |
| MC-NFR-B5 | Where is the 64-citation bound recorded, given BR-MC-40 does not state it? | **Technology**; the design text is not edited beyond the MC-NFR-Q4 amendments (RV185 step 4) | Here (NFR-MC-10), read at Code Generation with BR-MC-40 |

None changes a property the PRD states, and none is contract-backed. B1 is resolved by the human (MC-NFR-B1 A, RV186).

---

## 4. Security Compliance (per clause; security-baseline, `local-only`)

Every *(hosted)* clause is **N/A for the milestone, carried**, by reference to `aidlc-state.md`, *Carried
Security Obligations*. The Functional Design's per-rule outcomes stand; this table records what this stage sets.

| Rule | Clause | Outcome | Basis |
|---|---|---|---|
| SECURITY-01 | Encryption in transit | Compliant, unchanged | M1's E store connections, unchanged by U6 |
| SECURITY-01 | Encryption at rest *(hosted)* | N/A for the milestone, carried | *Carried Security Obligations* |
| SECURITY-02 | Access logging on intermediaries | Compliant, unchanged; *(hosted)* store N/A for the milestone, carried | No new intermediary |
| SECURITY-03 | Structured logging; no secrets in logs | Compliant | `throttle.refused` and the sweep's failure log carry codes and identifiers only, no content, reason or cursor (NFR-MC-15, 18) |
| SECURITY-03 | Central log service *(hosted)* | N/A for the milestone, carried | *Carried Security Obligations* |
| SECURITY-04 | HTTP security headers | N/A | S2 serves no HTML |
| SECURITY-05 | Request body size limits at the framework level | Compliant; value confirmed | S2's 16 KiB bound covers every U6 body (NFR-MC-17) |
| SECURITY-05 | Maximum sizes on arrays and payloads | Compliant; values set | `limit` 1 to 512, cursor 1 to 512, pages 4 MiB (NFR-MC-09); 64 citations per record (NFR-MC-10); review's response bounded (NFR-MC-11) |
| SECURITY-05 | Type, format, string lengths; sanitization; injection | Compliant, unchanged | Closed schemas, the reason bound, parameterized SQL (Functional Design) |
| SECURITY-06 | Least privilege | Compliant; values set | S2's grants are exactly what U6 calls (BR-MC-50); `SELECT, UPDATE` on `trace_pins` only, the least `release` needs (NFR-MC-08); recorded at Infrastructure Design |
| SECURITY-07 | Restrictive network configuration | Compliant, unchanged; *(hosted)* clauses N/A for the milestone, carried | No new port or network |
| SECURITY-08 | Application-level access control | Compliant, unchanged | Functional Design (BR-MC-05, 11, 17); a permit wait or a deadline never bypasses authority |
| SECURITY-09 | Hardening | Compliant, unchanged | No new component; generic 503s (NFR-MC-18) |
| SECURITY-10 | Pinning; scanning; unused; trusted sources; CI/CD integrity | Compliant | No new dependency (NFR-MC-22) |
| SECURITY-10 | SBOM *(hosted)* | N/A for the milestone, carried | *Carried Security Obligations* |
| SECURITY-11 | Rate limiting | Compliant; values set | S2's request throttle (NFR-MC-16); the shared read permit for review (NFR-MC-12) |
| SECURITY-11 | Misuse cases | Compliant | Added: a flood of reviews of a heavily cited candidate exhausting S2's memory (the budget, the shared permit, the measurement, NFR-MC-11 to 13); a held candidacy lock stalling other acts (the 5 s deadline, NFR-MC-01); a slow seam holding the lock (1000 ms, NFR-MC-03); a backlog of pending releases (the sweep's batch, NFR-MC-15) |
| SECURITY-11 | Separation of concerns; defense in depth | Compliant | The limits sit in S2's edge and `packages/memory`; the lock and the state re-check still serialize the acts |
| SECURITY-12 | Authentication and credentials | Compliant, unchanged | M1's human credential; no new credential |
| SECURITY-13 | Data integrity | Compliant | Nothing acknowledged before commit (NFR-MC-06); a deadline rolls back whole (NFR-MC-01); approval records immutable (NFR-MC-06); restore proven with U6's rows and grants (NFR-MC-07) |
| SECURITY-13 | Deserialization safety; artifact integrity; CDN | Compliant; N/A | Unchanged from Functional Design; no CDN or artifact change |
| SECURITY-14 | Monitoring | Compliant | Overload outcomes logged per limit (NFR-MC-18); the measured figures reported (NFR-MC-13, 14) |
| SECURITY-14 | Alerting, log integrity, retention *(hosted)* | N/A for the milestone, carried | *Carried Security Obligations* |
| SECURITY-15 | Fail closed; resource cleanup | Compliant | Every limit and deadline answers `unavailable`, never a pass; the permit released once; the transaction and its row locks released on rollback (NFR-MC-01, 12, 18); no seam outcome changes nothing (NFR-MC-03) |
| SECURITY-15 | Catch and handle; generic errors; global handler | Compliant, unchanged | Functional Design; M1's S2 error handler |

**Security findings**: none.

## 5. Carried to U7

- **No recall cache** (NFR-MC-04; MC-NFR-Q2 A): recall reads committed record state in its own transaction, with
  no cache or copy. A U7 cache would need its own bound, set at U7's NFR Requirements, with a pointer note here.
- **A content bound above 1 MiB re-runs NFR-MC-13's memory measurement** before U7's Code Generation
  (MC-NFR-Q5 A; NFR-MC-21). *Pointer note (MC-ID-P2, RV189), 2026-12-30: no separate re-run: U7's first run of
  the review phases uses the larger of 1 MiB and U7's content bound (the next item)*
- **NFR-MC-13's list and review phases run at U7's Code Generation** (MC-ID-Q1, P1, P2, RV188/RV189), 2026-12-30:
  as soon as `proposeCandidate` exists on S5, before U7's own measurement, every list phase and the review phases
  (four concurrent reviews of a candidate with 64 reached citations, the two phases of MC-NFR-B3), with content
  the larger of 1 MiB and U7's content bound, against the 230.4 MiB stop, `mem_limit` never raised. **U7's Code
  Generation does not complete until those phases are measured and reported.**
- **At most 64 citations per record** in U7's wire schema for `writeMemoryRecord` and `proposeCandidate`
  (NFR-MC-10).

## 6. Carried to Infrastructure Design

- **S2's grants** (MC-NFR-Q8 A): BR-MC-50 as approved, with **the `SELECT` amendment on `trace_pins`**
  (NFR-MC-08), recorded there and approved by the human there; and BR-MC-51's question for S5.
- **`restore.test.ts`'s extension** (NFR-MC-07), including the two pin-table statements leaving S2's denied
  list, listed as a foreseen change to an earlier unit's test for Code Generation Part 1.
- **S2's `mem_limit: 256m`** checked against NFR-MC-13 without raising it.

## 7. Invariant Coverage (what NFR Requirements adds)

| Code | Status | NFR basis |
|---|---|---|
| I1 Isolation | Covered, unchanged | Every limit is per instance and holds no environment's data; the sweep and the lists key on E; the cursor is bound to E (NFR-MC-09, 15) |
| I2 Perimeter enforcement | Covered, unchanged | The bounds hold whatever the client sends: S2 enforces `limit`, the body bound and the budget (NFR-MC-09, 11, 17) |
| I3 Portable credential | Covered, unchanged | No limit reads a network location; the permits are per instance |
| I4 Attribution recoverable | Covered, unchanged | Records commit with their rows; an overload or deadline writes neither (NFR-MC-18, 23) |
| I5 Monotonic authority | Covered, unchanged | The deadline and the seam's deadline never grant: past either, nothing changes (NFR-MC-01, 03) |
| I6 Two faces | Covered | Only control-face properties set; no per-request latency target on the acts (MC-NFR-Q6 B, Step 1.5); recall's budgets left to U7 |
| I7 Contract compatibility | Covered, unchanged | `notRendered` is an open enum (domain-entities §2, every enumerated value open to readers); the list bounds are stated in the contract at Code Generation |
| I8 Packaging rule | Covered, unchanged | The limits bound work in flight, never volume over time; no commercial quota or numeric cap standing in for a governance boundary (NFR-MC-18) |
| I9 Mechanism, not instance | Covered, unchanged | Content and reason opaque; the budget counts bytes, never meaning |
| I10 Runtime-later | Covered, unchanged | No limit depends on where code runs |
| I11 No technology selection | N/A | Construction selects technology by design |

`invariant-coverage-matrix.md` is not edited at this stage. **Invariant findings**: none.

## 8. L1 Coverage Re-check

The L1 gate's blocking stages are Functional Design, Code Generation and Build and Test; this stage re-checks
the rows its values touch, without editing `l1-coverage-matrix.md` (18 rows: covered 13, N/A 3, missing 2).
Row 16 (MEM §10's NFR profile), N/A for Functional Design by design, now has its values: atomicity and its
deadline (NFR-MC-01), serialization (NFR-MC-02), the recall interval (NFR-MC-04), read-your-writes (NFR-MC-05),
durability (NFR-MC-06, 07), paging (NFR-MC-09, 11) and the interactive budgets (NFR-MC-14). Rows 5 (transitions),
7 (pins and the sweep) and 11 (review, amended under MC-NFR-Q4) stay **Covered**, now with values; row 11's
point MC-NFR-B1 is resolved (MC-NFR-B1 A, RV186: `not_recorded`). Rows 4b and 4c stay **Missing**, provisionally mapped, cited to soorma-prd#60. No row is
added. Result: covered 13, N/A 3, missing 2.
