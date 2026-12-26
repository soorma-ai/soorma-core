# NFR Requirements: U4 `trace-data`

**Unit**: U4 `trace-data`, the data face of Observability on S5 (`services/plane-gateway/`), with
`packages/trace` (for #64). **Answers**: TD-NFR-Q1 to TD-NFR-Q9, all A (RV106, audit
2026-12-25T02:06:34Z). The questions, their options and the generator's recommendations are in the plan
(`construction/working/trace-data-nfr-requirements-plan.md`, git-ignored); each answer is logged in
`audit.md` by question ID. **Design stages** (TD-Q7 A): NFR Design is skipped, M1's patterns carrying over
(one attempt, a deadline, failure is `unavailable`, fail closed); Infrastructure Design runs next.
**Seeded from the shape** (`nfr-requirements.md` Step 1.5): U4 is a **plane face, data**, citing OBS §9
*NFR Profile* (`unit-of-work.md` U4). It is loaded at its `Built against` tag, `prd-observability-v1.2`
(commit `fbf7be3`). A bare line number below is a line of `aiprd-docs/observability/requirements/prd.md`
at that tag.
**Classification**: every question was classified **technology** under `prd-gap-classification.md`
Step 1. OBS leaves each value to technical design (:1493, :1495) and records that every number not
decidable without a technology is technical design's (§15 I11, :2052). TD-NFR-Q9 is a consistency question
inside this repository (U1's convention against U4's own approved rule). No specification gap, nothing
contract-backed. GAP-TD-001 stays Resolved — PRD amended.

---

## 1. Carried Forward (OBS §9 *NFR Profile* @ v1.2, the data face)

The PRD's properties are settled and carried forward; this stage sets only the values they leave open.

| Property | The PRD's target (line) | What sets its value here |
|---|---|---|
| Latency, per export (span submission) | **Not in any request path.** Acknowledgement within the SDK's export cycle; the value is set in technical design (:1493) | NFR-TD-05, 06 |
| Latency, per reflection run (an agent's read) | **Throughput-shaped**: items per run, not per-request latency; set in technical design (:1495) | NFR-TD-10, 11, 15 |
| Availability, ingest | High, but **never the agent's floor** (CF-18); bounded below by the attribution store's under #31 reading 1 (:1496) | Nothing new: C-1 applies (BR-TD-19); every overload outcome is `unavailable` (NFR-TD-17) |
| Availability, an agent's read | **No per-request floor** (:1497) | Nothing |
| Throughput | Scales with the environment's emission volume; what ingest accepts is bounded by the sampling rule and by revocation; quotas are commercial (:1498). **No numeric cap in core** (§9 *Volume*, :1472) | NFR-TD-01 to 03 bound work **in flight**, never volume over time (NFR-TD-17) |
| Isolation | Per environment, on every operation (:1499) | Nothing new: BR-TD-28 |
| Durability, an accepted submission | Once ingest acknowledges an item, **accepted or *already recorded***, it is recorded durably (:1500) | NFR-TD-08, 09 |

**Not carried**, because they belong to another face or another unit (Step 1.5: never add a property of the
other face):
- derivation's freshness (:1494): *Out* in M2;
- the control face's profile (§10, :1535 to :1543): read-your-writes on settings, the human's interactive
  read, and the durability of pins, removal records, settings and **spent identities** (:1540). U5 owns
  settings and the human's read; removal and expiry are *Out* in M2. U4's identity rows (BR-TD-34) are
  written in the submission's transaction, so they share NFR-TD-08's durability; no control-face property
  is added here;
- M2-NFR-02's "ingest picks up a settings change within a bounded interval" (§10, :1539) is U5's profile.
  U4's half, how ingest reads the settings, is NFR-TD-12.

**Requirements served**: M2-NFR-01 (this profile, with v1.2's durability); M2-NFR-10 (every budget and
interval a number set here, **measured and reported on the local stack, not a CI gate**); M2-NFR-11 (the
whole stack local); M2-NFR-12 (fail closed).

**Earlier units' NFRs stand**: U1's NFR-WC-07, 08, 10 and NFR-WC2-12 for S5's schemas; U2's bounds as
published in `contract/span-contract/v1/bounds.json` (item bound 512, body bound 16,777,216 bytes, Bc
98,304 bytes, content depth 8; NFR-SC-02, 03, 08). Nothing here relaxes them.

---

## 2. New Requirements (NFR-TD-nn)

Figures marked *(mine)* are the generator's arithmetic from the cited values, not a source. Figures marked
*(recalled)* were not read from a source in this session.

| ID | Requirement | Source | Verification |
|---|---|---|---|
| NFR-TD-01 | **S5's request throttle, every S5 request**: at most **64** requests in flight per instance, the permit taken before the body is read, a wait of at most **1 s**, then **503 `unavailable`** with `Retry-After: 5`. M1's values and module shape, as S3 and S4 | TD-NFR-Q1 A; BR-TD-32; M1 NFR-ET-12; `services/event-ingest/src/settings.ts`:9 to :12; `services/event-ingest/src/throttle.ts`:3 to :10; `services/data-gateway/src/settings.ts`:9 to :11 | A throttle test at these values (BR-TD-32): the 65th request in flight waits, and at 1 s is answered 503 with `Retry-After: 5`, nothing recorded |
| NFR-TD-02 | **`submitSpans`' byte budget**, inside NFR-TD-01's permit: before its body is read, a submission reserves its declared `Content-Length`, or the body bound when none is declared, from a budget **equal to the body bound, 16,777,216 bytes, read from `bounds.json`** (never a constant), so the budget rises with the bound and always admits one maximum-size body. Waiters are served in arrival order. The reservation is released once, on response or abort. A wait past **1 s** is `unavailable` (503, `Retry-After: 5`). A declared length above the body bound takes no reservation: it is refused `payload_too_large` at step 1 (BR-TD-02) | TD-NFR-Q1 A; NFR-SC-21; NFR-SC-03; BR-TD-02 | Unit tests on the budget: reservations whose sum exceeds it wait, and are admitted in order as earlier ones release; release on abort and on response, once; a wait past 1 s gives 503 with nothing recorded; the budget equals `bounds.json`'s `bodyBound` (the test reads the file); an over-bound declared length is 413 with no reservation taken |
| NFR-TD-03 | **`readTraces`' read permits**: **4** in flight, inside NFR-TD-01's permit, a wait of at most 1 s, then 503 `unavailable`, `Retry-After: 5` | TD-NFR-Q1 A; :1495, :1497 | A test: a fifth concurrent read waits, and at 1 s is answered 503, no items, no attribution record |
| NFR-TD-04 | **S5's memory bound**. Submissions: about **341 MiB** of heap for one maximum-size body of the worst shape U2 measured, the budget admitting at most one such body at a time, with many typical exports in flight within the same 16 MiB *(NFR-SC-21: 341.3 MiB per 16 MiB body, Node v26.13.0, measured by U2)*. Reads: at most **4 pages of 4 MiB**, about 16 MiB of pages, plus at most four oversized single items *(mine)*. The content measure's transient memory is inside the submission's reservation (NFR-TD-13). S5's `mem_limit` is set to fit at **Infrastructure Design** | TD-NFR-Q1 A, Q6 A, Q8 A; NFR-SC-21; NFR-SC-09; M2-NFR-10 | **Measured and reported** at Build and Test on the local stack, not a CI gate: S5's peak heap with a worst-shape maximum-size body in flight beside typical exports, and with four maximum pages read at once, against the `mem_limit` Infrastructure Design sets |
| NFR-TD-05 | **The ingest deadline: 10 s, one attempt**, from the byte reservation (NFR-TD-02) to the commit, covering the body read, judgement, the transaction and the response. Each statement keeps service-kit's **5 s** statement timeout. Past the deadline: rollback, the reservation released, **503 `unavailable`**, `Retry-After: 5`, nothing recorded, no attribution record, no settings (BR-TD-19). A slow body frees its reservation at the deadline. Worst case before any answer: 1 s + 1 s + 10 s = **12 s** *(mine)*, inside an OpenTelemetry SDK's default **30 s** export timeout *(recalled: the OpenTelemetry batch span processor's defaults, export every 5 s, a 30 s export timeout, a batch of 512, were not read in this session; soorma-sdk sets its own)* | TD-NFR-Q2 A; :1493; `packages/service-kit/src/store/store.ts`:24; TD-Q7 A | Tests: a body that stops arriving holds its reservation only to 10 s, then 503 and the reservation free; a statement held past the deadline: rollback, 503, nothing recorded, no record (as TC-TD-012) |
| NFR-TD-06 | **Acknowledgement within the export cycle, measured**: the p95 acknowledgement for a **typical export**, 512 items of U2's valid fixture shapes with sampling and capture at their defaults, target **1 s**; and the acknowledgement at the **body bound** with U2's maximum-size fixture, target **within NFR-TD-05's deadline**. The identity check's share (NFR-TD-07) is reported with both | TD-NFR-Q3 A, Q4 A; :1493; M2-NFR-01, 10; NFR-SC-02 | **Measured and reported** at Build and Test on the local stack, not a CI gate |
| NFR-TD-07 | **The identity check batched**: a fixed number of statements per submission, whatever its item count. First, in memory, the in-submission pass in submission order (BR-TD-20 (a) to (c)); then one multi-row insert of the remaining identities into `trace_identities`, **sorted by (trace, span)**, so two racing submissions take their locks in one order and cannot deadlock; the conflicts it reports read in one statement and matched in memory (BR-TD-33); then one multi-row insert of the recorded items. Sorting the store's insert changes no outcome: the in-memory pass has already decided order | TD-NFR-Q4 A; BR-TD-17, 20, 33, 34; :679 to :682 | TC-TD-019 to 023 outcomes unchanged; a test that a 1-item and a 512-item submission issue the same number of statements; a race test: two submissions with overlapping identities in opposite orders both complete without a deadlock, one item per identity |
| NFR-TD-08 | **Acknowledge only after commit**, on E's store with **`synchronous_commit=on`**: an accepted item is durable when the 200 is sent; an *already recorded* item is acknowledged only after its recorded item has been read as committed (the conflicting insert waits on an uncommitted one, BR-TD-20). The identity rows (BR-TD-34) and the attribution record commit in the same transaction (BR-TD-17) | TD-NFR-Q5 A; :1500; BR-TD-17, 20; `deploy/local/compose.yaml`:202, :337, :554 | An integration test on the local stack: an acknowledged item of each kind, accepted and *already recorded*, is read back after E's store restarts |
| NFR-TD-09 | **Replication and the hosted deployment's backups are carried** to the first hosted deployment. M2 has no hosted deployment (M2-NFR-11), and E's store has no replica (`deploy/local/compose.yaml`:28). M1's **on-demand** backup and restore of E's store (`pnpm stack:backup`, `stack:restore`; M1 U5 NP-AR-08) dumps the whole `soorma_env` database (`compose.yaml`:411 to :420), so U4's tables are in it with no change | TD-NFR-Q5 A; M2-NFR-11; `deploy/local/compose.yaml`:28, :53 to :71, :411 to :420 | Reported at Build and Test: replication and hosted backups carried; the on-demand dump covers U4's tables because it dumps the whole database |
| NFR-TD-10 | **The read's bounds**: a page holds at most **512 items** and at most **4 MiB of items as serialized** (the UTF-8 length of each item's JSON as written into the response, summed), and always at least one item: an item above 4 MiB is a page of its own. **`limit`** 1 to 512, default 512 (U1's name, NFR-TD-14); `cursor` as U1 (1 to 512, base64url); **`logicalAgents` at most 64** entries; **`kinds` at most 16**; **no longest window**, because keyset paging bounds each page whatever the window | TD-NFR-Q6 A, Q9 A; BR-TD-25, 26; NFR-WC2-12; `contract/conventions/README.md`:50 to :52; :1495 | Tests: 513 items available, a page of 512 and a `nextCursor`; a page closes before the item that would take it over 4 MiB; one item above 4 MiB is returned alone; `limit` 0 or 513, 65 agents or 17 kinds: `malformed_request` with the pointer (the schema, `errors.md`) |
| NFR-TD-11 | **The read's throughput shape**: reported as **items per second** for a reflection run paging a trace of **10,000 items** at the default `limit` | TD-NFR-Q6 A; :1495; M2-NFR-10 | **Measured and reported** at Build and Test on the local stack, not a CI gate |
| NFR-TD-12 | **No settings cache**: the settings in effect are read in each ingest transaction (BR-TD-16), one indexed row by (environment, effective from), so a setting effective from t applies to every submission whose transaction time is at or after t. The interval M2-NFR-02 asks of ingest is **zero** *(U5 NFR Requirements, TC-NFR-Q1 A, RV139: "zero" is ingest's own read, with no cache. Under TC-Q13 A the platform takes a change's effective time at the write, so the interval is the settings write's window, from S2's clock read to its commit, within a 5 s write deadline, plus the S2 to S5 clock offset, zero on the local stack: `construction/trace-control/nfr-requirements/nfr-requirements.md` NFR-TC-01)* | TD-NFR-Q7 A; BR-TD-16; TD-Q6 A; M2-NFR-02; :1539 | BR-TD-16's tests; a test: a row made effective while S5 runs applies to the next submission, with no restart |
| NFR-TD-13 | **The content measure's memory**: each content value is measured with `@soorma/jcs` `canonicalize` **one value at a time**, each freed before the next. Transient memory is about three times the value's own size *(mine)*, for a value already within the body and inside its reservation. **No change to `packages/jcs`**. The worst case is part of NFR-TD-04's measurement | TD-NFR-Q8 A; DO-9; BR-TD-09; NFR-SC-08, 13; `packages/jcs/src/index.ts`:45 to :54, :100 | BR-TD-09's fixtures (Bc accepted, Bc + 1 `member_over_bound`); NFR-TD-04's report |
| NFR-TD-14 | **The read's page-size member is `limit`**, U1's convention; the Functional Design's three mentions were amended (TD-NFR-Q9 A) | TD-NFR-Q9 A; `contract/conventions/README.md`:50 to :52; U1 BR-WC2-31 | Review of `readTraces`' request schema at Code Generation; `check:contract` green |
| NFR-TD-15 | **`readTraces`' failure pattern is M1's S4 read, unchanged**: NFR-TD-01 and 03's waits, each statement's 5 s timeout, one attempt, failure `unavailable` (503, `Retry-After: 5`) with no items (BR-TD-29). No new deadline or value (build-time question TD-NFR-B1, §3) | TD-Q7 A; BR-TD-29; `packages/service-kit/src/store/store.ts`:24; :1497 | A statement timeout injected in the read: 503, no items; the attribution write failing: 503, no items (BR-TD-29's test) |
| NFR-TD-16 | **No new dependency** (`tech-stack-decisions.md`) | TD-NFR-Q8 A; NFR-WC-13 to 15 | `check:deps` unchanged and green |
| NFR-TD-17 | **Every overload outcome is an availability failure, never a refusal**: a throttle, budget or read-permit wait past 1 s and a deadline are 503 `unavailable` with `Retry-After`, nothing recorded, no attribution record, no settings, and are logged as M1's `throttle.refused` with a code naming the limit (`requests`, `bytes`, `reads`). They bound work **in flight**, not volume over time, so they are not the numeric cap OBS §9 rules out; the SDK retries within its own bound (FR-024, :521) | TD-NFR-Q1 A; BR-TD-19; :1416, :1427, :1472, :1481 to :1484; `services/event-ingest/src/throttle.ts`:10 to :11 | NFR-TD-01 to 03 and 05's tests assert the body has no `settings` and the store no item or record; `logs.test.ts`: each code logged, no content |

**The seam for S5's later operations** (seams for deferred scope): S5 also serves later units' data-face
operations (`unit-of-work.md`, *Code Organization*). NFR-TD-01's 64 permits are S5-wide; NFR-TD-02 and 03
are per operation. A later unit adds its own operation's budget beside them, at its own NFR Requirements,
without changing U4's values.

---

## 3. Build-Time Questions Found While Writing (classified before resolving)

Each was classified under `prd-gap-classification.md` Step 1 before it was resolved.

| ID | Question | Class | Resolution |
|---|---|---|---|
| TD-NFR-B1 | Does `readTraces` need a request deadline of its own? | **Technology**: a value OBS leaves to technical design (:1495, :1497) | M1's S4 read pattern carries unchanged under TD-Q7 A: no new deadline or value (NFR-TD-15). A read has no per-request floor, and each statement is bounded at 5 s |
| TD-NFR-B2 | In what order are waiters for the byte budget admitted? | **Technology**: a mechanism inside TD-NFR-Q1 A | In arrival order, so a maximum-size body is not starved by smaller ones; its wait stays bounded at 1 s (NFR-TD-02) |
| TD-NFR-B3 | How is "4 MiB serialized" measured for a page? | **Technology**: the measure of TD-NFR-Q6 A's bound | The UTF-8 length of each item's JSON as written into the response, summed (NFR-TD-10) |
| TD-NFR-B4 | How are the overload outcomes logged? | **Technology**: M1's pattern | M1's `throttle.refused`, with a code per limit (NFR-TD-17) |

None changes a property the PRD states, and none is contract-backed.

---

## 4. Security Compliance (per clause; security-baseline, `local-only`)

Every *(hosted)* clause is **N/A for the milestone, carried**, by reference to `aidlc-state.md`, *Carried
Security Obligations*. The Functional Design's per-rule outcomes (`business-logic-model.md` §7) stand;
this table records what this stage sets.

| Rule | Clause | Outcome | Basis |
|---|---|---|---|
| SECURITY-05 | Request body size limits configured at the framework level | Compliant; value set | The body bound from `bounds.json` into service-kit's `routeBodyLimits` (NFR-SC-03; BR-TD-02), and the byte budget before the body is read (NFR-TD-02) |
| SECURITY-05 | Maximum sizes on arrays and payloads | Compliant; values set | `limit` 1 to 512, `logicalAgents` at most 64, `kinds` at most 16, `cursor` 1 to 512 (NFR-TD-10); the response page bounded at 512 items and 4 MiB (NFR-TD-10) |
| SECURITY-05 | Type, format, string lengths; sanitization; injection | Compliant | Unchanged from Functional Design: span contract v1's schema per item, U1's schemas for the read (`business-logic-model.md` §7) |
| SECURITY-10 | Dependency pinning; scanning; unused; trusted sources; CI/CD integrity | Compliant | No new dependency (NFR-TD-16); M1's lock file, scanning and pinned CI unchanged |
| SECURITY-10 | SBOM *(hosted)* | N/A for the milestone, carried | *Carried Security Obligations* |
| SECURITY-11 | Rate limiting | Compliant; values set | S5's throttle (NFR-TD-01), the byte budget (NFR-TD-02) and the read permits (NFR-TD-03); commercial quotas at the hosted edge, not in core (:1475, CF-23) |
| SECURITY-11 | Misuse cases | Compliant | Added: a flood of maximum-size bodies (one admitted at a time, NFR-TD-02, 04); a slow sender holding the budget (freed at the deadline, NFR-TD-05); racing submissions over the same identities (no deadlock, NFR-TD-07); a read paging oversized items (4 MiB pages, NFR-TD-10) |
| SECURITY-11 | Separation of concerns; defense in depth | Compliant | The limits sit in S5's edge, before the body, the credential and judgement; the store's key still enforces one item per identity (BR-TD-34) |
| SECURITY-13 | Data integrity | Compliant | Nothing is acknowledged before it is committed (NFR-TD-08); a deadline rolls back whole (NFR-TD-05) |
| SECURITY-13 | Deserialization safety; artifact integrity; CDN | Compliant; N/A | Unchanged from Functional Design; no CDN or artifact change |
| SECURITY-14 | Monitoring | Compliant | The overload outcomes logged per limit (NFR-TD-17); the measured figures reported (NFR-TD-04, 06, 11) |
| SECURITY-14 | Alerting, log integrity, retention *(hosted)* | N/A for the milestone, carried | *Carried Security Obligations* |
| SECURITY-15 | Fail closed; resource cleanup | Compliant | Every limit and deadline answers `unavailable`, never a pass (NFR-TD-17); reservations and permits released once, on response or abort; the transaction rolled back at the deadline (NFR-TD-05) |
| SECURITY-15 | Catch and handle; generic errors; global handler | Compliant | Unchanged from Functional Design: M1's handler and Problem bodies |
| SECURITY-01 to 04, 06, 07, 08, 09, 12 | Every clause | Unchanged from Functional Design | This stage sets no encryption, network, header, IAM, authorization, credential or HTML value; Infrastructure Design owns S5's listener, ports and store role; their *(hosted)* clauses N/A for the milestone, carried |

**Security findings**: none.

## 5. Invariant Coverage (what NFR Requirements adds)

| Code | Status | NFR basis |
|---|---|---|
| I1 Isolation | Covered, unchanged | Every limit is per instance and per operation and holds no environment's data; the identity check stays keyed on E (NFR-TD-07) |
| I2 Perimeter enforcement | Covered, strengthened | The bounds are enforced at ingest with memory to do so whatever the client sends (NFR-TD-02, 04, 13) |
| I4 Attribution recoverable | Covered, unchanged | The attribution record commits with the items, and an overload records neither (NFR-TD-08, 17) |
| I7 Contract compatibility | Covered, strengthened | The budget is read from `bounds.json`, so a compatible raise of the body bound raises it (NFR-TD-02); `limit` follows U1's convention (NFR-TD-14) |
| **I8 Packaging rule** | Covered, strengthened | No numeric volume cap in core: the limits bound work in flight, never volume over time (NFR-TD-17; §9 *Volume*, :1472); quotas stay commercial |
| I9 Mechanism, not instance | Covered, unchanged | No limit inspects a value; the page measure is size only (NFR-TD-10) |
| I3, I5, I6, I10 | Covered, unchanged | `invariant-coverage-matrix.md` |
| I11 No technology selection | N/A | Construction selects technology by design |

`invariant-coverage-matrix.md` is not edited at this stage. **Invariant findings**: none.

## 6. L1 Coverage Re-check

The L1 gate's blocking stages are Functional Design, Code Generation and Build and Test; this stage
re-checks the rows its values touch, without editing `l1-coverage-matrix.md` (RV104: covered 23, N/A 2,
missing 0). Rows 1b to 1d (the identity rule: NFR-TD-07 changes no outcome), 9 (refused only on the six
grounds; an availability failure records nothing: NFR-TD-17), 11 (one attribution record, none for a
failed submission: NFR-TD-05, 08) and 15 (the read out of the request path: NFR-TD-10, 11, 15) stay
**Covered**, now with values. No row is added and none becomes missing. Result: covered 23, N/A 2,
missing 0.
