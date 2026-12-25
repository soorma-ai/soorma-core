# Units of Work: soorma-core M2

**Stage**: INCEPTION - Units Generation
**Plan**: `inception/working/unit-of-work-plan.md`, approved 2026-12-18T23:58:50Z (UG-Q1 A, UG-Q2 A,
UG-Q3 A, UG-Q4 B)
**Shapes**: from the brief's column for soorma-core, confirmed by PI-Q3 B (the coverage map,
*Slice Scope*, *Unit shapes*). Brief text: *Builds* "everything server-side in *Scope*" (the
Observability, Memory, Eval, Identity and PF parts quoted per unit below); *Owns* "the wire
contract, at a new contract version" and "span contract v1". PF work is cross-cutting inside
each face unit (PI-Q3 B). Harness: none. Ordinary: none.

**PRDs, each at its tag**: PF @ `prd-platform-foundations-v1.4`; ID @ `prd-identity-v1.1`; OBS @
`prd-observability-v1.2` *(run 3; `prd-observability-v1.0` at Units Generation)*; MEM @ `prd-memory-v1.1`; EVAL @ `prd-eval-v1.0`.

**Revised**: 2026-12-24 (run 3, AD-R3-Q1 B, RV102): **a citation update, not a re-opening of Units Generation**:
no unit, boundary or dependency changes. Each OBS section this document cites was diffed between
`prd-observability-v1.0` and `prd-observability-v1.2` (`git show` at each tag). Where it changed, the
citation is re-cited at v1.2 with its `prd.md` lines and marked *(run 3)*. **Identical at both tags, left as
cited**: OBS FR-013, FR-022, FR-025; §7a *Citation Pin*, *Capture Setting*, *Sampling Setting*, *The
Structure/Content Line*, *Attribution References*; §8a; the §9 *Operations* rows *Read traces — an agent*
and *Eval's internal read*; the §10 *Operations* rows U5 cites (*Read traces — a human*, *Set the capture
setting*, *Set the sampling setting*, *Read this plane's settings*, *Internal — pin, release*). Each reads
the same at v1.2.

**Every unit is `core` edition, in `soorma-core`.** Memory's approval-record read is "core
(record); commercial (audit product)": only the record is built (I8).

**Every face unit also carries**, at each of its operations:
- **M2-FR-04**: O1 to O12 and attribution recording
- **M2-FR-29 / M2-FR-38**: environment keying from the presenting credential (O4), and refusal
  of a caller-supplied scope
- **M2-FR-39**: the raw-call proofs of the *done when* items it completes
- **M2-NFR-10 to M2-NFR-14**: budgets set at its NFR Requirements; the local stack; fail closed;
  the security baseline; invariants I1 to I10
- **the contract**: its operations added to its surface's document (`contract-design.md`; Step
  2.5.3)
- **attribution**: carried gaps M1 GAP-ET-001 (#31, C-1) on every operation, and M1 GAP-INT-009
  (#28, C-2) on every internal path it holds

No override of Step 2.5.2: every plane-face unit holds exactly one face and one NFR profile.

---

## U1 `wire-contract`

| Field | Value |
|---|---|
| Capability | The wire contract's cross-surface parts at `0.2.0` |
| Shape | **contract** (brief, *Owns*: "the wire contract, at a new contract version") |
| Face | none |
| NFR profile source | None of its own: PF §7 *Compatibility Policy* @ `prd-platform-foundations-v1.4`; I7 |
| Edition / repository | core / soorma-core |
| Consumers | `soorma-sdk`, which pins `contract-v0.2.0` (the brief's *Consumes* in its column) |
| Builds | The contract version `0.2.0` and the accepted set `{0.1.0, 0.2.0}`; the five new error codes; `CHANGELOG.md`'s `0.2.0` entry, each change classified; `plane-gateway.openapi.yaml` created with its `agentCredential` security scheme and no operation; the conventions M2 adds, including a memory write naming a session (M2-TECH-08) and span submission's wire format (M2-TECH-06) |
| Operations (from PRD) | None. The face units add operations |
| M2-FRs | 01 |
| Other requirements | M2-NFR-09 (the wire contract's half); M2-TECH-02, 06, 08 |
| Stories | US-28 (the `0.1.0` client against `0.2.0`), completed with every surface unit |
| Design obligations | **DO-2**: finalize the working names (surface `plane-gateway`, path shapes, the five error codes, the `soorma.` namespace, `0.2.0` required for M2's operations); any change comes back to the human before Code Generation |
| L1 sources | PF §6, §7a, §7b |
| Inherited gaps | None that bear on the contract's text beyond M1's statements, which stand |
| Depends on | — |
| Proves | Nothing alone. M1's `0.1.0` operations unchanged under `0.2.0` (contract checks) |
| Tag | `contract-v0.2.0` after **U9**'s Code Generation (WP-Q1 A) |

## U2 `span-contract`

| Field | Value |
|---|---|
| Capability | Span contract v1 |
| Shape | **contract** (brief, *Owns*: "span contract v1") |
| Face | none |
| NFR profile source | None of its own: OBS §7b @ `prd-observability-v1.2` (`prd.md`:975 to :1126; changed since v1.0: the bounds, the identifier obligation, the response's open reasons) *(run 3)*; I7 |
| Edition / repository | core / soorma-core |
| Consumers | `soorma-sdk`'s instrumentation; U4's ingest validates against it (OBS FR-008; @ v1.2 `prd.md`:373 to :381, changed since v1.0: the bounds and the identity rule *(run 3)*) |
| Builds | Span contract v1 in `contract/` under the same tag (M2-TECH-03): fields, the reserved namespace, class, `spanContractVersion: 1` and its transition window, the pinned OpenTelemetry conventions version (M2-TECH-07); conformance fixtures |
| Operations (from PRD) | None |
| M2-FRs | 02 |
| Other requirements | M2-NFR-09 (the span contract's half); M2-TECH-03, 07 |
| Stories | None directly; proved through US-06 and US-07 (U4) |
| Design obligations | None (the `soorma.` namespace is DO-2's, U1) |
| L1 sources | OBS §7a (*Span Semantics* §1 to §5), OBS §7b; both changed since v1.0 (§1, §3 and §5: continuation spans and the bounds; §7b: the bounds and the identifier obligation), read at v1.2 (`prd.md`:866 to :974; :975 to :1126) *(run 3)* |
| Inherited gaps | None |
| Depends on | — |
| Proves | Nothing alone. Conformance fixtures accepted and rejected as v1 states |

## U3 `identity-control`

| Field | Value |
|---|---|
| Capability | A second human's registration; the grant's ceiling check asking the declaring plane; M2's permission vocabulary |
| Shape | **plane face** (brief, *Builds*: **Identity** "a second human's registration; the ceiling check asking the declaring plane"; **PF** "O1 to O12 and attribution recording at every new operation") |
| Face | **control** |
| NFR profile source | ID §10 *NFR Profile* @ `prd-identity-v1.1` (M2-NFR-07) |
| Face note | One face of a two-face capability: ID §10's *Single-Face Statement* says both faces are present; M1 built the data face; M2's work is §10's *Register* and *Grant* rows |
| Edition / repository | core / soorma-core |
| Builds | **P3**: `isHumanOnly(identifier)` and its use on registration and sponsorship (the change to `evaluate` is U4's, UG-Q2 A). **P4**: `accept` with family members by prefix; the `FamilyValidity` interface; `checkGrantCeiling`; `grantProvenance`. **M2's whole permission vocabulary** (UG-Q3 A): every flat identifier M2's PRDs declare, the human-only set including `memory:inspect` (RV14-Q1 A, still unaccepted), the two family prefixes. **S2**: `registerHuman`; `grantToHuman` and `registerAgent` extended. **S1**: `registerHuman` on the signed internal listener (BR-OL-01 widened to a write). **P10**: `registerHuman` with enrollment material and the organization-scoped record |
| Operations (from PRD) | ID §10 *Register*; *Grant, revoke grants* (grant side). `services.md` §2: 12 `registerHuman`, 13 `grantToHuman`, 14 `registerAgent` |
| Internal paths | The grant-provenance read (`grantProvenance`) |
| M2-FRs | 05, 06, 07, 08, 09, 10 |
| Other requirements | M2-NFR-07 |
| Stories | US-01, US-03, US-05; contributes to US-28 (its raw calls) |
| Design obligations | **DO-1**: state how a retried `registerHuman` behaves, consistent with enrollment material returned once (ID FR-002, FR-007), before this unit's Code Generation |
| L1 sources | ID §7a (Human Principal, Human Authentication Material, Human Environment Credential); ID FR-002, FR-007; ID FR-015 with §18; ID §8a (*Register a human*, the grant row); ID §22; PF §8a, §8b (the human-only class); PF FR-025 |
| Inherited gaps | M1 GAP-INT-006 (#24, C-3): plane-declared identifiers only, widened for the two families; M1 GAP-INT-009 (#28, C-2); M1 GAP-ET-001 (#31, C-1) |
| Depends on | U1 |
| Tests with only earlier units | `isHumanOnly`'s table; registration and sponsorship refusals; grants of flat M2 permissions; a family member grant against a **test implementation** of `FamilyValidity` (*yes*, *no*, no answer); `registerHuman` through S1's listener |
| Later-unit dependency | **U6, U8**: real `memory:approve:{D}` and `eval:reference:{D}` grants, proved there through this unit's path |
| Proves | US-01 and US-05 in full; US-03 against the test implementation |

## U4 `trace-data`

| Field | Value |
|---|---|
| Capability | Span ingest and the agent's trace read; Eval's trace read; S5 |
| Shape | **plane face** (brief, *Builds*: **Observability** "span ingest at the Gateway, the trace record with its class and stamped identifiers … the agent's read … Eval's internal read"; **PF** "the credential-only class") |
| Face | **data** |
| NFR profile source | OBS §9 *NFR Profile* @ `prd-observability-v1.2` (`prd.md`:1489 to :1501; changed since v1.0: durability covers an item acknowledged *already recorded*, :1500) *(run 3)* (M2-NFR-01) |
| Edition / repository | core / soorma-core |
| Builds | **S5 `plane-gateway`**: the service, its image, the local stack's `e-plane-gateway` and `e2-plane-gateway`, its CI image leg (`--forbid @soorma/org-identity,@soorma/identity-resolution,@soorma/agent-identity,@soorma/abuse-bound`; no migrations) and the image job's parallel legs (the ci-image-job follow-up). **`packages/trace`**: the trace store and migrations; `ingest` under span contract v1; settings **read** with the platform defaults; `readItems` for the agent; `traceFactsForEval`. **P1/P7**: the credential-only class at span submission (PF §25); `0005`'s constraint widened by a new migration (instance actor). **P3**: `evaluate` refuses by `isHumanOnly` before containment (UG-Q2 A) |
| Operations (from PRD) | OBS §9 *Submit spans* (@ v1.2 `prd.md`:1401, changed since v1.0: the bounds, *duplicate*, the *already recorded* count *(run 3)*); *Read traces — an agent*; *Eval's internal read*. `services.md` §2: 1 `submitSpans` (CO), 2 `readTraces` (agent, AE) |
| Internal paths | Eval's trace read (`traceFactsForEval`, OBS FR-025, data) |
| M2-FRs | 03, 11, 12, 13 (ingest), 15 (agent), 17 (Eval's read; environment keying) |
| Other requirements | M2-NFR-01, M2-NFR-08 (S5 a separate surface) |
| Stories | US-06, US-07 (at the defaults), US-09, US-17, US-25 (its share); contributes to US-28 |
| Design obligations | **DO-3**: S3's `--forbid` list gains `@soorma/trace,@soorma/memory,@soorma/eval` (the first unit adding a plane package) |
| L1 sources | OBS §6; OBS §7a (Trace Item, **Item Identity** *(run 3)*, the Structure/Content Line, Capture Setting and Sampling Setting as read, Attribution References, Span Semantics); OBS §7b; OBS §8a; OBS §17; PF §25; PF §8b; PF FR-025. Changed since v1.0 and read at v1.2 *(run 3)*: §6 (`prd.md`:553 to :606; spent identities, :562), §7a *Trace Item* (:613 to :718) with *Item Identity* (:661 to :704), *Span Semantics* (:866 to :974), §7b (:975 to :1126), §17 (:2070 to :2192, with *Item Identity (v1.2)*, :2139 to :2163) |
| Inherited gaps | M1 GAP-INT-003 (#13, C-5; OBS FR-012, @ v1.2 `prd.md`:413: a derived item's span identifier platform-assigned; derivation stays *Out*, C-5 unchanged *(run 3)*); M1 GAP-INT-007 (#25) and GAP-AE-001 (#30), C-4, on the agent's read; M1 GAP-INT-009 (#28); M1 GAP-ET-001 (#31) |
| Depends on | U1, U2, U3 |
| Tests with only earlier units | Span submission (CO) under v1; per-item rejection; sampling and capture at their defaults; the agent's read (AE); `traceFactsForEval`; the act's refusal by `isHumanOnly` on S5 and S4 |
| Later-unit dependency | **U5**: non-default settings (US-07's rest), proved there |
| Proves | Part of *done when* 1 (capture); *done when* 8, 9 for Observability's data face |

## U5 `trace-control`

| Field | Value |
|---|---|
| Capability | Settings and their configuration; the human's trace read; pins; no laundering through citations |
| Shape | **plane face** (brief, *Builds*: **Observability** "the sampling and capture settings with their configuration, pins, the human's … read") |
| Face | **control** |
| NFR profile source | OBS §10 *NFR Profile* @ `prd-observability-v1.2` (`prd.md`:1535 to :1544; changed since v1.0: durability adds spent identities, :1540, which arise only from removal and expiry, *Out* in M2) *(run 3)* (M2-NFR-02) |
| Edition / repository | core / soorma-core |
| Builds | **S2**: `setTraceSettings`, `readTraceSettings`, `readTraces` (human). **`packages/trace`**: `setSettings` (never retroactive); `readItems` for the human; `pin`, `release`; `reachesSpan`, `spanExists` |
| Operations (from PRD) | OBS §10 *Read traces — a human*; *Set the capture setting*; *Set the sampling setting*; *Read this plane's settings*; *Internal — pin, release*. `services.md` §2: 15, 16, 17 |
| Internal paths | Pin and release (OBS FR-013, control); the *reaches* answer (OBS FR-022, control) |
| M2-FRs | 13 (settings), 14, 15 (human), 16, 17 (reach) |
| Other requirements | M2-NFR-02 |
| Stories | US-04, US-07 (completed), US-08, US-25 (its share); contributes to US-28 |
| Design obligations | None |
| L1 sources | OBS §7a (Capture Setting, Sampling Setting, Citation Pin, Trace Item); OBS §8a; OBS §17; PF §8b; PF FR-025. Changed since v1.0 and read at v1.2 *(run 3)*: §7a *Trace Item* (`prd.md`:613 to :718) and §17 (:2070 to :2192) |
| Inherited gaps | M1 GAP-INT-009 (#28) on pins; M1 GAP-ET-001 (#31) |
| Depends on | U4 |
| Tests with only earlier units | Setting and reading settings and their effect on ingest; the human's read; pin and release against a generic citing reference; `reachesSpan` |
| Later-unit dependency | None |
| Proves | *Done when* 1 complete; *done when* 8, 9 for Observability's control face |

## U6 `memory-control`

| Field | Value |
|---|---|
| Capability | Knowledge domains; review, approve and reject through the seam; approval records; the grant-validity query |
| Shape | **plane face** (brief, *Builds*: **Memory** "knowledge domains, review, approve and reject through the seam's single-actor default, approval records with grant provenance … the grant-validity … quer[y]") |
| Face | **control** |
| NFR profile source | MEM §10 *NFR Profile* @ `prd-memory-v1.1` (M2-NFR-04) |
| Edition / repository | core / soorma-core |
| Builds | **`seams/promotion-approval`** (type-only, unpublished). **`packages/memory`**: the record and candidate model and the approval-state machine; domains (`registerDomain`, `readDomains`, `domainActive`); `listCandidates`, `review`, `approve`, `reject` (through `settle`); `singleActorDefault`; approval records with `grantProvenance`; `approvalHistory`; `FamilyValidity` for `memory:approve`, wired into S2. **S2**: operations 18 to 24 |
| Operations (from PRD) | MEM §10 *Register a domain*; *Read domains*; *List candidates*; *Review*; *Approve*; *Reject*; *Read approval records* (the record); *Internal — answer the grant-validity query*. `services.md` §2: 18 to 24 |
| Internal paths | The grant-validity query (MEM FR-026, control) |
| M2-FRs | 21, 23 (approve, reject), 24, 25, 26, 27, 28 (validity) |
| Other requirements | M2-NFR-04; M2-TECH-09 |
| Stories | US-02, US-12, US-13, US-14, US-15, US-26 (its share); contributes to US-03 (the `memory:approve:{D}` grant) and US-28 |
| Design obligations | None |
| L1 sources | MEM §6; MEM §7a (Memory Record, State transitions, Approval Record, Knowledge Domain, Pin); MEM §8a; MEM §12 *Seam: Promotion Approval* and its containment table; MEM §17; ID FR-015 with §18; PF §8b |
| Inherited gaps | M1 GAP-INT-006 (#24) for its family; M1 GAP-INT-009 (#28); M1 GAP-ET-001 (#31) |
| Depends on | U3, U4, U5 |
| Tests with only earlier units | Domains; the validity query with a real grant through U3; review, approve, reject and history on **fixture candidates** (below); *done when* 6 and 7 |
| Later-unit dependency | **U7**: candidates created by `propose`. Covered by the fixture rule |
| Proves | *Done when* 6 and 7; *done when* 8, 9 for Memory's control face |

**Fixture rule (UG-Q1 A; the review's condition, RV15)**: the candidates this unit's tests need
are written **through this unit's own data-access functions in `packages/memory`, into the
record shape this unit's own design defines, never by raw SQL around them**. Their cited spans
are real spans, submitted through U4 and pinned through U5's `pin`. **U7 proves the same
operations end to end**: propose, then review, approve and reject. **If U7 needs that record
shape changed, that is a change to this unit's approved work, so it is a stop**: raised to the
human, not made within U7.

## U7 `memory-data`

| Field | Value |
|---|---|
| Capability | Agent writes with citations; recall; propose with pins; Eval's internal read and domain query |
| Shape | **plane face** (brief, *Builds*: **Memory** "the record and both write paths, agent writes with citations, propose with pins … recall, the … domain quer[y]") |
| Face | **data** |
| NFR profile source | MEM §9 *NFR Profile* @ `prd-memory-v1.1` (M2-NFR-03) |
| Edition / repository | core / soorma-core |
| Builds | **`packages/memory`**: `write` (Rule 1; citations checked through U5's `spanExists` and `reachesSpan`); `recall` with the `Ranker` interface and its PostgreSQL full-text default (M2-TECH-04); `propose` (pins through U5, in the proposal's transaction; D active through U6); `promotedForEval`; Eval's domain query. **S5**: operations 3 to 5 |
| Operations (from PRD) | MEM §9 *Recall*; *Write* a working or episodic record; *Propose*; *Eval's internal read*. `services.md` §2: 3 `writeMemoryRecord`, 4 `recall`, 5 `proposeCandidate` |
| Internal paths | Eval's read of promoted and approval records, and its domain query (MEM FR-028, data) |
| M2-FRs | 18, 19, 20, 22, 23 (propose), 28 (Eval's read, domain query), 29 |
| Other requirements | M2-NFR-03; M2-TECH-04 |
| Stories | US-10, US-11, US-16; contributes to US-12, US-13, US-14, US-15 (end to end), US-17 (citations from recall), US-26 and US-28 |
| Design obligations | None |
| L1 sources | MEM §6 (with *What a Record's Scope Bounds*); MEM §7a (Memory Record, State transitions, Citation, Pin); MEM §7b; MEM §8a; MEM §17; PF §8b; PF FR-025 |
| Inherited gaps | M1 GAP-INT-007 (#25) and GAP-AE-001 (#30), C-4; M1 GAP-INT-009 (#28); M1 GAP-ET-001 (#31) |
| Depends on | U5, U6 (and through them U3, U4) |
| Tests with only earlier units | Writes with citations; recall, approved records included; propose, then approve through U6, end to end; Eval's read and domain query |
| Later-unit dependency | None |
| Proves | *Done when* 2, 3 and 4; U6's operations end to end; *done when* 8, 9 for Memory's data face |

## U8 `eval-control`

| Field | Value |
|---|---|
| Capability | Domain records; ground truth (datasets, items, references, freeze); evaluations; the human's comparison and read; the ceiling answer |
| Shape | **plane face** (brief, *Builds*: **Eval** "domain records, datasets, items and references, evaluations … comparisons under method v1, reads … the answer to ID's ceiling check") |
| Face | **control** |
| NFR profile source | EVAL §10 *NFR Profile* @ `prd-eval-v1.0` (M2-NFR-06) |
| Edition / repository | core / soorma-core |
| Builds | **`packages/eval`**: `recordDomain` (Memory's domain query, U7); datasets, items (citations and pins through U5), references with `grantProvenance` (U3), `freeze`; `defineEvaluation`; `compare` with the `ComparisonMethod` interface and `default-v1` (EVAL §9 *The Comparison's Method*; *what differed* through U7's `promotedForEval`); `read` for the human; `FamilyValidity` for `eval:reference`, wired into S2 (EVAL FR-019 literally, AD-A3 A). **S2**: operations 25 to 32 |
| Operations (from PRD) | EVAL §10 *Record a domain*; *Create a dataset; add items; set or change references; draw an item from a run*; *Freeze a dataset*; *Define an evaluation*; *Review results*; *Request a comparison*; *Read domain records*; *Internal — answer ID's ceiling check*; *Internal — pin, release* (as a caller). `services.md` §2: 25 to 32 |
| Internal paths | The ceiling answer (EVAL FR-019, control) |
| M2-FRs | 30, 31, 32, 35 (human), 36 (human), 37 |
| Other requirements | M2-NFR-06 |
| Stories | US-18, US-19, US-20, US-23 (the human's), US-24, US-27 (its share); contributes to US-03 (the `eval:reference:{D}` grant, completed here) and US-28 |
| Design obligations | None |
| L1 sources | EVAL §6; EVAL §7a (Domain Record, Dataset, Item, Evaluation, Comparison, Pin); EVAL §7b; EVAL §8a; EVAL §17; ID FR-015 with §18; PF §8b |
| Inherited gaps | M1 GAP-INT-006 (#24) for its family; M1 GAP-INT-009 (#28); M1 GAP-ET-001 (#31) |
| Depends on | U3, U5, U7 (and through them U4, U6) |
| Tests with only earlier units | Domain records; the ceiling answer with a real grant through U3; datasets, items, references, freeze; evaluations; the human's comparison and read on **fixture runs and scores** (below) |
| Later-unit dependency | **U9**: runs, trials and scores. Covered by the fixture rule |
| Proves | *Done when* 8, 9 for Eval's control face; the comparison method on fixtures |

**Fixture rule (UG-Q1 A; the review's condition, RV15)**: the runs, trials and scores this
unit's tests need are written **through this unit's own data-access functions in
`packages/eval`, into the record shape this unit's own design defines, never by raw SQL around
them**. Their bound traces are real traces, submitted through U4. **U9 proves the same
operations end to end**: the human's comparison and read on real runs and scores. **If U9 needs
that record shape changed, that is a change to this unit's approved work, so it is a stop**:
raised to the human, not made within U9.

## U9 `eval-data`

| Field | Value |
|---|---|
| Capability | Offline runs and trials; scores; the agent's comparison and read |
| Shape | **plane face** (brief, *Builds*: **Eval** "offline runs and trials, scores, comparisons under method v1, reads") |
| Face | **data** |
| NFR profile source | EVAL §9 *NFR Profile* @ `prd-eval-v1.0` (M2-NFR-05) |
| Edition / repository | core / soorma-core |
| Builds | **`packages/eval`**: `startRun`, `bindTrial` (through U4's `traceFactsForEval`), `closeRun`; `submitScore` (named evaluators, once per trial; citations and pins through U5); the agent's `read`; the agent's comparison over U8's `compare`. **S5**: operations 6 to 11. The tag `contract-v0.2.0` follows this unit's Code Generation (WP-Q1 A) |
| Operations (from PRD) | EVAL §9 *Start a run*; *Read a run's tasks*; *Bind a trial*; *Read what to score*; *Submit a score*; *Close a run*; *Request a comparison*; *Read results*; *Internal — bind's trace check* (as a caller). `services.md` §2: 6 to 11 |
| Internal paths | None owned (calls U4's `traceFactsForEval`, U5's pins) |
| M2-FRs | 33, 34, 35 (agent), 36 (agent), 38 |
| Other requirements | M2-NFR-05 |
| Stories | US-21, US-22; contributes to US-23 (the agent's; the human's end to end), US-24 (real runs), US-27 and US-28 (completed here) |
| Design obligations | None |
| L1 sources | EVAL §7a (Run, Trial, Score, Comparison, Pin); EVAL §7b; EVAL §8a; EVAL §17; PF §8b; PF FR-025 |
| Inherited gaps | M1 GAP-INT-007 (#25) and GAP-AE-001 (#30), C-4; M1 GAP-ET-001 (#31) |
| Depends on | U4, U8 (and through it U3, U5, U7) |
| Tests with only earlier units | Runs, binding, scores, close; the agent's comparison and read; the human's comparison on real runs, end to end |
| Later-unit dependency | None |
| Proves | *Done when* 5; *done when* 8 and 9 complete; U8's comparison and read end to end; M2-FR-39 complete |

---

## Requirement Coverage

| M2-FR | Units |
|---|---|
| 01 | U1 (each face unit adds its operations) |
| 02 | U2 |
| 03 | U4 |
| 04 | U3 to U9 |
| 05 | U3 (U4: the act, UG-Q2 A) |
| 06, 07, 08, 09, 10 | U3 |
| 11, 12 | U4 |
| 13 | U4 (ingest, defaults), U5 (settings) |
| 14 | U5 |
| 15 | U4 (agent), U5 (human) |
| 16 | U5 |
| 17 | U4 (Eval's read; keying), U5 (reach) |
| 18, 19, 20, 22 | U7 |
| 21 | U6 |
| 23 | U6 (approve, reject), U7 (propose) |
| 24, 25, 26, 27 | U6 |
| 28 | U6 (validity), U7 (Eval's read, domain query) |
| 29 | U6, U7 |
| 30, 31, 32, 37 | U8 |
| 33, 34 | U9 |
| 35, 36 | U8 (human), U9 (agent) |
| 38 | U8, U9 |
| 39 | U3 to U9 (each its *done when* items); complete at U9; all together at Build and Test |

| *Done when* | Completed in |
|---|---|
| 1 | U5 (capture in U4) |
| 2, 3, 4 | U7 |
| 5 | U9 |
| 6, 7 | U6 |
| 8, 9 | per plane in U4 to U9; complete at U9 |

## Code Organization

Brownfield: M1's layout stands (`services/`, `packages/`, `seams/`, `contract/`, `e2e/`). M2 adds
`services/plane-gateway/` (U4), `packages/trace/` (U4), `packages/memory/` and
`seams/promotion-approval/` (U6), and `packages/eval/` (U8). Every migration joins
`packages/env-store`'s single sequence in unit order (`unit-of-work-dependency.md`).

---

## Compliance at Units Generation

### Platform invariants (per invariant)

| Code | Outcome | Rationale |
|---|---|---|
| I1 Isolation | N/A at this stage | Checked at Functional Design and Code Generation; every face unit carries M2-FR-29/38 and US-25 to US-27 |
| I2 Perimeter enforcement | N/A at this stage | Every face unit carries O1 to O12 at its operations (PI-Q3 B); checked per unit |
| I3 Portable credential | N/A at this stage | S5 (U4) identifies by the agent credential only; checked per unit |
| I4 Attribution recoverable | N/A at this stage | Every face unit carries M2-FR-04; checked per unit |
| I5 Monotonic authority | N/A at this stage | `isHumanOnly` split over U3 (registration) and U4 (the act), UG-Q2 A; checked per unit |
| **I6 Two faces** | **Compliant** | Checked here, through the unit shapes: each plane-face unit has exactly one face and one NFR profile (U3, U5, U6, U8 control on S2; U4, U7, U9 data on S5); the contract units have no face; no override; each two-face capability's shared contract is recorded (`unit-of-work-dependency.md` §3) |
| I7 Contract compatibility | Compliant | U1 and U2 are governed by I7 and PF §7 / OBS §7b (@ v1.2 `prd.md`:975 to :1126 *(run 3)*); the `0.1.0` compatibility proof is U1's and US-28's |
| I8 Packaging rule | Compliant | Every unit is one edition, `core`; the commercial audit product and every *Out* item are absent |
| I9 Mechanism, not instance | N/A at this stage | Checked per unit |
| I10 Runtime-later | N/A at this stage | Checked per unit |
| I11 No technology selection | N/A in Construction by design | — |

### Security baseline (per rule)

| Rule | Outcome | Rationale |
|---|---|---|
| SECURITY-01 to SECURITY-15 | N/A at this stage | Units Generation decomposes work; it designs no control. Each rule applies at the unit's NFR, Infrastructure and Code Generation stages. The carried security obligations stay in `aidlc-state.md`, and each unit's NFR Requirements takes them up. No unit drops a control the approved design states (`application-design.md` §7) |

**Findings**: none blocking.

**PR checkpoint, QA test cases, tickets**: N/A at this stage. They run after this stage's
approval, in the order the execution plan records: tickets, then QA inception specs, then the
Inception PR gate.
