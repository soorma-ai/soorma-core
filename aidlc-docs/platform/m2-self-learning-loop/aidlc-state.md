# AI-DLC State Tracking

## Project Information
- **Project**: soorma-core: M2 self-learning loop (server side)
- **Project Type**: Brownfield
- **Start Date**: 2026-12-18T04:54:22Z
- **Current Stage**: CONSTRUCTION - U1 `wire-contract` **COMPLETE** (Code Generation APPROVED 2026-12-20T08:15:15Z, RV34-Q1 A; PR 72 merged as `6f591cc`); U2 `span-contract` **COMPLETE** (Code Generation APPROVED 2026-12-22T17:19:26Z, RV82-Q1 A; code PR 81 merged as `4e98015`); U3 `identity-control` Functional Design **APPROVED** 2026-12-22T20:17:34Z (IC-FD-A2 B, RV84); NFR Requirements **APPROVED** 2026-12-22T20:29:26Z (RV86-Q1 A); NFR Design and Infrastructure Design SKIP (IC-Q10 A); QA enrichment done (20 cases); Construction Design PR gate **APPROVED** 2026-12-22T21:04:04Z (RV87-Q1 A; PR 82 merged as `0404cee`); **Code Generation Part 1** (RV87). The U2 history this line carried is in the stage list below and in audit.md
- **Milestone**: M2, Self-learning loop (from the slice brief; matches `aiprd-docs/build-sequence.md` on soorma-prd `origin/main`)
- **Slice brief**: soorma-prd/backlog/m2-self-learning-loop.md (`soorma-core` column of *Repositories and sessions*)

## Workspace State
- **Existing Code**: Yes
- **Programming Languages**: TypeScript (Node, ESM)
- **Build System**: pnpm workspace, tsc
- **Project Structure**: Monorepo (services/, packages/, seams/, contract/, tools/, deploy/, e2e/)
- **Reverse Engineering Needed**: Yes: mode chosen at Reverse Engineering Step 0. Proposed at Workspace Detection: **Baseline and delta**, anchored at `aidlc-docs/platform/m1-walking-skeleton/` @ `0b19457` (see audit.md, *Workspace Detection: Findings*). Not *scope read in full*: M2's scope spans services, packages, seams and the contract
- **Base commit**: `a311d12a96d2a93c37a0b4a1b1a9d19fa4822a63` (`origin/dev` after fetch, 2026-12-18; `origin/main` is the same commit)
- **Base commit moves (2026-12-18)**: Reverse Engineering's base moves from `a311d12` to the `origin/dev` head after the dependency fix `921feae28aa5246c9daeff72de69ada0a88f13c4` and this record commit are pushed. Why: CI's required *Build, check, and test* job failed on dev at `pnpm audit` (run 50230299076, eight advisories published after `a311d12`), and the human chose to clear the audit on dev before Reverse Engineering (RV3-Q1 A, RV4-Q1 A, RV5-Q1 B). The as-built context must describe the code this initiative builds on, so the delta includes `921feae`. The exact base is recorded in `inception/reverse-engineering/baseline.md`
- **Earlier initiatives**: `aidlc-docs/platform/m1-walking-skeleton/` (complete @ `0b19457`, #28; greenfield, whole repository), `aidlc-docs/tooling/ci-image-job/` (complete @ `596376c`, #27; CI tooling). Both from each `aidlc-state.md` at the base commit
- **Workspace Root**: . (repo root: soorma-core)
- **Context-only repositories**: soorma-prd (PRDs and the brief), soorma-aidlc (the workflow)

## Code Location Rules
- **Application Code**: . (repo root; NEVER in aidlc-docs/)
- **Documentation**: aidlc-docs/platform/m2-self-learning-loop/ only
- **Structure patterns**: See code-generation.md Critical Rules
- **Path Convention**: All paths are relative to repo root; never use absolute or machine-specific paths

## Reverse Engineering Status
- **Mode**: Baseline and delta (confirmed, RE-Q1 A)
- **Analyzed at**: `f6a433d742186664efd2886fb110fadc9b78bfe2`
- **Sources**: `aidlc-docs/platform/m1-walking-skeleton/` @ `0b19457` (whole repository); `aidlc-docs/tooling/ci-image-job/` @ `596376c` (CI tooling)
- **Artifacts Location**: aidlc-docs/platform/m2-self-learning-loop/inception/reverse-engineering/ (`baseline.md`); divergence assessment in `inception/prd-intake/divergence-assessment.md`
- **Completed**: 2026-12-18T07:40:49Z (approved, RE-Q4 B; artifacts written 2026-12-18T07:32:42Z)
- **Carried into Requirements Analysis** (RE-Q2 A): literal-only permission matching replaced for plane-declared families, asked of the declaring plane (tenant-defined permissions still refused, #24 open); migration `0005`'s constraint widened for span submission by a new migration, never edited
- **Deferred to Application Design** (RE-Q3 A): where M2's agent operations land, under the constraints in the divergence assessment (S3 never links `@soorma/authority`; S1 holds the organization's records)

## PRD Intake

- **Entry point**: slice brief
- **Slice brief**: soorma-prd/backlog/m2-self-learning-loop.md @ `64b1065a1c0127e0d6b1224c64cefde80d624a8c` (Status: Ready; re-cited to OBS v1.1, revision note 2026-12-21). Run 1 read it at `57b1cf607c6c96589b6cc3d0b5de38053948dd4c`
- **Scope**: `soorma-core` column of *Repositories and sessions*
- **Coverage map**: inception/prd-intake/prd-coverage-map.md
- **Specification gaps**: none raised at intake (no `specification-gaps.md`)
- **Stages satisfied**: None. Requirements Analysis, User Stories, Application Design and Units Generation are Partial, across all five PRDs
- **Intake approval**: run 1 approved, PI-Q6 B (audit, *PRD Intake: Answers Recorded*, 2026-12-18T05:07:17Z); run 2 (re-intake at `prd-observability-v1.1`, RV48) approved, RV49-Q1 B, with RI2-Q1 A (audit, *PRD Intake: Re-Intake Run 2, Answers Recorded*, 2026-12-21T05:18:48Z)
- **Unit shapes**: confirmed, PI-Q3 B: plane faces for Observability (data, control), Memory (data, control), Eval (data, control) and Identity (control); the PF part is cross-cutting work inside each face unit (O1 to O12 and attribution at each new operation; the credential-only class with span ingest); contracts: the wire contract at a new version, and span contract v1
- **Gap classification**: `inception/prd-gap-classification.md` loaded and active for every later stage (spine, PRD Intake step 15; audit 2026-12-18)
- **Classifications**: confirmed, PI-Q2 A

### PRD: PF — platform-foundations

- **PRD**: soorma-prd/aiprd-docs/platform-foundations/requirements/prd.md
- **Version**: 1.4
- **Built against**: `prd-platform-foundations-v1.4` (commit `3bba87f5e7b390fe8795ca1909fb7e8e6b56e704`)
- **Kind**: plane (declared)
- **Status verified**: Approved (2026-09-10, via soorma-prd PR #4; amendments v1.1 PR #5, v1.2 PR #19, v1.3 PR #21, v1.4 PR #46)
- **Upstream check**: none declared
- **L1 sources**: PF §6, PF §7a, PF §7b, PF §8a, PF §8b, PF FR-025, PF §25

### PRD: ID — identity

- **PRD**: soorma-prd/aiprd-docs/identity/requirements/prd.md
- **Version**: 1.1
- **Built against**: `prd-identity-v1.1` (commit `f16e179e54cc81cccd57cefec3ac10928f96fa7f`)
- **Kind**: plane (declared)
- **Status verified**: Approved (2026-10-26, via soorma-prd PR #21; amendment v1.1 PR #49)
- **Upstream check**: declares PF @ `prd-platform-foundations-v1.3`, brief draws on `prd-platform-foundations-v1.4`: accepted, PI-Q4 A (audit 2026-12-18T05:07:17Z). Correction note on O9 and ID FR-011 in the coverage map's *Cross-PRD Checks*
- **L1 sources**: ID §7a, ID FR-002, ID FR-007, ID FR-015, ID §18, ID §8a, ID §22

### PRD: OBS — observability

- **PRD**: soorma-prd/aiprd-docs/observability/requirements/prd.md
- **Version**: 1.1
- **Built against**: `prd-observability-v1.1` (annotated tag, peels to commit `f3bc2db7a8254ecefe2151bfef78a0cd69fe84d3`, PR #55's merge commit). Run 1: `prd-observability-v1.0` (`3bba87f5e7b390fe8795ca1909fb7e8e6b56e704`)
- **Kind**: plane (declared; unchanged at v1.1)
- **Status verified**: Approved (2026-11-22, via soorma-prd PR #46; amendment v1.1 via PR #55, merged 2026-12-21T03:47:31Z; §21 sign-off row "Amendment to v1.1 (§22)", packaging sign-off re-taken and acknowledged 2026-12-21T02:51:34Z)
- **Upstream check**: declares PF @ `prd-platform-foundations-v1.4`: consistent; declares ID @ `prd-identity-v1.0`, brief draws on `prd-identity-v1.1`: accepted, PI-Q5 A (audit 2026-12-18T05:07:17Z); unchanged at v1.1
- **L1 sources**: OBS §6, OBS §7a (with *Span Semantics* §1's continuation row, v1.1), OBS §7b (with *Submission Bounds*, v1.1), OBS §8a, OBS §17, OBS §22

### PRD: MEM — memory

- **PRD**: soorma-prd/aiprd-docs/memory/requirements/prd.md
- **Version**: 1.1
- **Built against**: `prd-memory-v1.1` (commit `1758908ad5b45bd814d01162b8dd85efeea2eb7e`)
- **Kind**: plane (declared)
- **Status verified**: Approved (2026-11-24, via soorma-prd PR #49; amendment v1.1 PR #51)
- **Upstream check**: declares PF @ v1.4, ID @ v1.1: consistent; declares OBS @ `prd-observability-v1.0`, brief draws on `prd-observability-v1.1` (run 2): accepted, RI2-Q1 A (audit 2026-12-21T05:18:48Z; OBS @ v1.1 §22: MEM relies on nothing the amendment changes)
- **L1 sources**: MEM §6, MEM §7a, MEM §7b, MEM §8a, MEM §12 (*Seam: Promotion Approval*), MEM §17

### PRD: EVAL — eval

- **PRD**: soorma-prd/aiprd-docs/eval/requirements/prd.md
- **Version**: 1.0
- **Built against**: `prd-eval-v1.0` (commit `1758908ad5b45bd814d01162b8dd85efeea2eb7e`)
- **Kind**: plane (declared)
- **Status verified**: Approved (2026-11-24, via soorma-prd PR #51)
- **Upstream check**: declares PF @ v1.4, ID @ v1.1, MEM @ v1.1: consistent; declares OBS @ `prd-observability-v1.0`, brief draws on `prd-observability-v1.1` (run 2): accepted, RI2-Q1 A (audit 2026-12-21T05:18:48Z; OBS @ v1.1 §22: EVAL relies on nothing the amendment changes)
- **L1 sources**: EVAL §6, EVAL §7a, EVAL §7b, EVAL §8a, EVAL §17

### Intake History

| Run | Date | Trigger | PRDs @ tags | Brief @ |
|---|---|---|---|---|
| 1 | 2026-12-18 | Initiative start | PF @ `prd-platform-foundations-v1.4`, ID @ `prd-identity-v1.1`, OBS @ `prd-observability-v1.0`, MEM @ `prd-memory-v1.1`, EVAL @ `prd-eval-v1.0` | `57b1cf6` |
| 2 | 2026-12-21 | GAP-SC-001 answered: soorma-prd#54 closed by PR #55, OBS tagged `prd-observability-v1.1` (RV48; RV38-Q1 A) | PF @ `prd-platform-foundations-v1.4`, ID @ `prd-identity-v1.1`, OBS @ `prd-observability-v1.1`, MEM @ `prd-memory-v1.1`, EVAL @ `prd-eval-v1.0` | `64b1065` |

## Decide at Intake

| Item | Status |
|---|---|
| MEM FR-030: how far the promotion-approval seam is published | **Decided, PI-Q1 B** (audit 2026-12-18T05:07:17Z): code shaped at the seam line as M1 did for PF FR-026; a type-only, unpublished interface package beside `seams/policy-decision`; every approve and reject act through it after authorization; only the built-in single-actor default; no configuration selection; *Decided by* names the default with a stable identifier. Carried into requirements.md at Requirements Analysis |

## PRD Specification Gaps

One gap recorded by this initiative: GAP-SC-001 (U2, 2026-12-20T09:01:56Z; route A with D, RV37; DO-6 folded in, RV37-Q1 A; raised as https://github.com/soorma-ai/soorma-prd/issues/54). Units assigned at Units Generation (2026-12-18, Step 2.4; in this register only, since M2 has no intake gap file). The gaps below were raised by `aidlc-docs/platform/m1-walking-skeleton/` and are carried, under M1's IDs, because M2 builds around their work-arounds (coverage map, *Carried from M1* and C-1 to C-5).

| ID | Unit | Summary | Status | Raised Against | Resolved By | Issue |
|---|---|---|---|---|---|---|
| M1 GAP-INT-003 | U4 | Event delivery guarantees | Awaiting PRD: Event. Worked around (live subscribers only), extended to M2 (C-5) | PF @ `prd-platform-foundations-v1.1` | — | soorma-prd#13 |
| M1 GAP-INT-006 | U3; U6, U8 (their families) | Which permissions are valid in E | Open. Worked around (plane-declared identifiers only), widened for `memory:approve:{D}` and `eval:reference:{D}` under ID FR-015 v1.1 (C-3) | ID @ `prd-identity-v1.0` | Partly: ID @ `prd-identity-v1.1` FR-015 (§22), for plane-declared families | soorma-prd#24 |
| M1 GAP-INT-007 | U4, U7, U9 | Origin at an autonomous first hop | Open. Worked around (reject and stamp), extended to M2 (C-4) | PF @ `prd-platform-foundations-v1.3` | — | soorma-prd#25 |
| M1 GAP-INT-009 | U3, U4, U5, U6, U7, U8 | Attribution of internal paths | Open. Worked around (no record), extended to M2's internal paths (C-2) | PF @ `prd-platform-foundations-v1.3` | — | soorma-prd#28 |
| M1 GAP-AE-001 | U4, U7, U9 | Origin for a forwarded autonomous envelope when the presenter has not declared autonomy | Open. Worked around (deny under O12), extended to M2 (C-4) | PF @ `prd-platform-foundations-v1.3` | — | soorma-prd#30 |
| M1 GAP-ET-001 | U3 to U9 | The attribution store as the data face's availability floor | Open. Worked around (synchronous record, fail closed), extended to M2's operations (C-1) | PF @ `prd-platform-foundations-v1.3` | — | soorma-prd#31 |
| GAP-SC-001 | U2; U4 | May span contract v1 bound how many spans one submission carries, and may span submission cap its body size (DO-6, folded in) (OBS §7a §5 "any number of them", §9 and §12 "No numeric cap in core", FR-008's closed refusal list) | **Resolved — PRD amended** (re-intake run 2, 2026-12-21; Step 9.4 read at the tag: answers *What the build needs*). The option D work-around comes out (Step 9.4 item 5): carried into the re-opened stages, `## Stage Progress` | OBS @ `prd-observability-v1.0` | OBS @ `prd-observability-v1.1` §22 (GAP-SC-001-Q1 to Q14, RV3-Q1, RV4-Q1); §7b *Submission Bounds*; FR-008 (*beyond bound*; the body bound and an unparseable body as refusal grounds); §7a *Span Semantics* §1 (continuation) and §5; §9 *Failure Modes*; §12 *Enforcement Position* | [soorma-prd#54](https://github.com/soorma-ai/soorma-prd/issues/54) (closed 2026-12-21T03:47:32Z, COMPLETED, by PR #55) |
| M1 GAP-INT-008 | — | Do bootstrap and renewal carry an envelope | Resolved — PRD amended (M1's register still reads Open) | PF @ `prd-platform-foundations-v1.3` | PF @ `prd-platform-foundations-v1.4` FR-001, §8b O9, O12 (§25) | soorma-prd#27 (closed 2026-11-22) |

**Counts**: Open 5 (all worked around) · Awaiting PRD 1 (worked around) · Open — contract 0 · Resolved 2 (GAP-SC-001 at re-intake run 2).

**Re-assessed at re-intake run 2 (2026-12-21, Step 9.4)**: every gap not resolved was re-read against the tags run 2 draws on. Only OBS's tag moved. M1 GAP-INT-003, GAP-INT-006, GAP-INT-007, GAP-INT-009 and GAP-AE-001 are unchanged: their PRDs' tags (PF, ID) did not move, and OBS v1.1 touches none of them. M1 GAP-ET-001 (#31) is unchanged: OBS v1.1 FR-008 and §9 *#31, as it reaches ingest* classify an unavailable attribution store under PF's reading 1 as an **availability failure** (nothing recorded, no settings returned; GAP-SC-001-Q10 A) but leave #31 to PF (OBS R-2, "Open — PF's question"); C-1's fail-closed work-around reads as that availability failure. OBS v1.1 adds OBS R-10 (refusal attribution), owed by PF, as an open risk, not a gap (coverage map, *Open Risks*). No issue comment is owed: no gap is *Not answered* at a new tag (Step 9.4 item 4).

## Deferred Questions

| ID | Question | Deferred To | Reason | Source | Status |
|---|---|---|---|---|---|

*None. No PRD question is deferred to engineering AI-DLC (each PRD's open-questions files, read at its tag, are all Answered).*

## Design Obligations Carried to Units

| ID | Obligation | Carried to | Discharged when | Source | Status |
|---|---|---|---|---|---|
| DO-1 | State how a retried `registerHuman` (S2 → S1's internal listener) behaves, consistent with enrollment material returned once (ID FR-002, FR-007) | The Identity control-face unit's Functional Design | That unit's Functional Design is approved with the retry behaviour stated, before its Code Generation | AD-A2 A; `services.md` §4 | **Discharged by IC-Q1 A** (RV83, audit 2026-12-22T20:01:20Z): a second `registerHuman` naming an existing principal is refused with `condition_not_met`, reason `principal_exists`, after authority; no material is re-issued or replayed. Stated in U3 `business-rules.md` (BR-IC-24); **effective** 2026-12-22T20:17:34Z, U3's Functional Design approved (IC-FD-A2 B, RV84) |
| DO-2 | Finalize the working names: surface `plane-gateway`, path shapes, five new error codes, the `soorma.` namespace, `0.2.0` required for M2's operations; any change returns to the human | The wire contract unit's Functional Design | That unit's Functional Design is approved | AD-A1 A; `contract-design.md` | **Discharged** 2026-12-19T07:27:11Z: U1 Functional Design; the final names are in `construction/wire-contract/functional-design/business-rules.md`, *Final Names (DO-2)*, with the departures from `contract-design.md` listed there |
| DO-3 | Add `@soorma/trace,@soorma/memory,@soorma/eval` to S3's image `--forbid` list | The Code Generation of the first unit that adds a plane package | The CI check runs with the list | AD-A4 A; `component-dependency.md` §2 | Open |
| DO-4 | Build the per-operation contract version gate: refuse a client declaring a version earlier than the operation's `x-soorma-since` with `unsupported_contract_version`, `supportedVersions` the operation's accepted versions (BR-WC2-03), generic, reading `x-soorma-since` from the contract, in M1's version check (`packages/envelope/src/version.ts` and the services' edge handlers); **and the server's version constants** in `packages/service-kit/src/http/problems.ts` (`CONTRACT_VERSION` to `0.2.0`, `SUPPORTED_VERSIONS` to `{0.1.0, 0.2.0}`), which stay `0.1.0` until U3 (CG-WC-A4 A) | U3 `identity-control` (its first M2 operation, `registerHuman`); every later unit inherits it | U3's Code Generation, with tests on an M1 operation (both versions accepted) and an M2 operation (`0.1.0` refused); QA TC-WC-007's runtime half | WC-NFR-Q4 A; CG-WC-A4 A; U1 `nfr-requirements.md` NFR-WC2-08 | Open |
| DO-5 | Add span submission's `operationId` to `checkS5Draft`'s exemption list in `contract/scripts/checks/rules.ts` (empty in U1), so the draft rule does not apply to the one credential-only S5 operation; a foreseen change to U1's code | U4 `trace-data` (with span submission) | U4's Code Generation, with a test that the listed operation passes without a draft and an unlisted one still fails | RV28-Q1 A; U1 NFR-WC2-10 | Open |
| DO-6 | Bound span submission's body size, and classify its refusal (an over-size or unparseable body cannot be judged per item) under OBS FR-008's closed list of submission refusals; whether it folds into GAP-SC-001 is the human's | U4 `trace-data` (with span submission) | U4's Functional Design, with the classification recorded, before its Code Generation | SC-Q13 A; RV36 step 3; U2 `business-rules.md` SC-NFR-Q1 | Folded into GAP-SC-001 (RV37-Q1 A; https://github.com/soorma-ai/soorma-prd/issues/54). **Classification answered** by OBS @ `prd-observability-v1.1` (re-intake run 2): an over-size body and an unparseable body are refusal grounds FR-008 names, refused whole, nothing recorded, the attribution record included (§9 *Failure Modes*). The body bound is part of span contract v1 and its value is published with the span contract version (§7b *Submission Bounds*, *Versioning*), so U2 states it and sets its value at NFR Requirements; U4 enforces it. Open until U4's Functional Design records it |
| DO-7 | Add `SamplingThreshold` (`^[0-9a-f]{1,14}$`, span contract v1 §Sampling) to `components.openapi.yaml`, so the sampling setting's record (U5) and the submission response's settings (U4) share one definition | Whichever of U4 and U5 first carries the setting | That unit's Code Generation | U2 `business-rules.md` BR-SC-22; SC-FD-A3 item 8 | Accepted as proposed (SC-FD-A3 A, RV37) |
| DO-8 | **TD-FD-R1** (drafted in RV48's audit entry, 2026-12-21T05:01:12Z, *PRD Intake: Re-Intake Run 2, Steps 9.1 to 9.6 (RV48)*): raise at U4's Functional Design where an unparseable body ends and a malformed item begins. **Carried by the review (RV56, audit 2026-12-21T07:54:29Z)**: the question must also say what a request whose `spans` value is not an array is, so that the item count (SC-FD-A17 A: U4 counts the entries of each `spans` array in submission order, so a non-array `spans` contributes no item) and the parse boundary agree | U4 `trace-data` (with span submission) | U4's Functional Design approved with TD-FD-R1 answered, a non-array `spans` included, before its Code Generation | RV48 audit entry (TD-FD-R1 draft); RV56 (review carry); U2 `business-rules.md` BR-SC-18 | Open |
| DO-9 | **The content budget at ingest** (SC-NFR-Q3 G): after the schema judges an item, measure each content key's `value` on a span's attributes (the nine keys at the GenAI pin, BR-SC-05) as JCS bytes (SC-NFR-Q7 A) and reject the item as `member-over-bound` when it exceeds Bc, read from `contract/span-contract/v1/bounds.json` (98,304 in v1; SC-NFR-Q10 A, as the body bound is read); state where the measure runs among ingest's checks, its memory within U4's permits, and what a value with no RFC 8785 form (a lone surrogate) is, with TD-FD-R1 (DO-8). The depth bound is in the schema U4 applies | U4 `trace-data` (with span submission) | U4's Functional Design states it, and U4's Code Generation has tests over U2's fixtures: a value at Bc accepted, at Bc + 1 rejected `member-over-bound` (U4 names the wire value, SC-FD-A3 A item 6) | SC-NFR-Q3 G, SC-NFR-Q1 G (RV60, audit 2026-12-21T21:36:43Z); U2 `nfr-requirements.md` NFR-SC-08, 13; U2 `business-rules.md` BR-SC-17 | Open |
| DO-10 | **Which grant a provenance record captures** (IC-Q8 A): U3's `grantProvenance(E, principal, permission)` returns every grant in E whose set holds the permission, ordered by granted-at then identifier. MEM FR-021 ("the grant of `memory:approve:{D}` the approver acted under") and EVAL FR-003 do not say which grant when a human holds the permission through several. Classify it under `prd-gap-classification.md` (likely specification, against MEM and EVAL) before choosing | U6 `memory-control` (MEM FR-021) and U8 `eval-control` (EVAL FR-003) | Each unit's Functional Design approved with the selection classified and stated, before its Code Generation | IC-Q8 A (RV83, audit 2026-12-22T20:01:20Z); U3 `business-rules.md` BR-IC-14 | Open |

## Delivery Limits

Recorded limits of what M2 delivers, each reported at Build and Test. A limit is not a specification gap: the PRD's behaviour is met, and the limit follows from scope that is *Out* in M2.

| ID | Limit | Cause | Recovered by | Source |
|---|---|---|---|---|
| DL-1 | A `registerHuman` whose answer is lost after S1 committed (S2's one call times out, or E's attribution write fails after S1, IC-Q2 A) leaves the principal `pending`, with enrollment material nobody holds. A retry is refused `condition_not_met`, `principal_exists`, which tells the registrar the first call succeeded | IC-Q1 A: material is never re-issued or replayed (ID FR-006, FR-012); reset (ID FR-012) is *Out* in M2, as in M1 | Reset, when a later milestone builds ID FR-012 | IC-Q1 A, IC-Q2 A (RV83, audit 2026-12-22T20:01:20Z); U3 `business-rules.md` BR-IC-24, BR-IC-27 |

## Extension Configuration

| Extension | Enabled | Decided At | Notes |
|---|---|---|---|
| security-baseline | Yes | Requirements Analysis (RA-Q9 A, A2) | Opted in — deployment: local-only. *(hosted)* clauses N/A for the milestone, carried: see `## Carried Security Obligations` |
| soorma-platform-invariants | Yes | Requirements Analysis (RA-Q10 A) | Scope inherited from PF §15, ID §15, OBS §15, MEM §15, EVAL §15: I1 to I11 all Addressed in each, none N/A. Invariants read at `prd-platform-foundations-v1.4`, `prd-identity-v1.1`, `prd-observability-v1.1`, `prd-memory-v1.1`, `prd-eval-v1.0` (re-intake run 2, 2026-12-21; run 1 read OBS at `prd-observability-v1.0`): `references/platform/invariants.md` identical at all six tags read, `prd-observability-v1.0` included (sha256 `c66c017052310db1…`, 205 lines). OBS v1.1 §15: I1 to I11 still all Addressed, none N/A; I4, I7, I8 and I11's evidence amended (§22) |
| pr-checkpoint | Yes | Requirements Analysis (RA-Q11 A; RV8-Q1 A) | The generator opens the Inception and Construction Design PRs with `gh pr create`, a departure from §4.3 decided by the human (see `## PR Checkpoint State`); the human approves and merges |
| qa-test-cases | Yes | Requirements Analysis (RA-Q12 A, A2) | Opted in — scope: happy-path-negative |
| tickets | Yes | Requirements Analysis (RA-Q13 B) | Opted in — target: GitHub issues: soorma-ai/soorma-core; initiative ticket → tracking issue; unit ticket → sub-issue of it |

## Carried Security Obligations

Written at opt-in under `local-only` (security-baseline.md, *Deployment Context and Hosted-Only Clauses*). Each is N/A for the milestone, reported at Build and Test, and owed by the first hosted deployment.

| Rule | Clause | Owed by |
|---|---|---|
| SECURITY-01 | Encryption at rest using a managed key service or customer-managed keys (storage resources, object storage, database instances) | The first hosted deployment |
| SECURITY-02 | Load balancers' access logs to a persistent store | The first hosted deployment |
| SECURITY-02 | API gateways' execution and access logging to a centralized log service | The first hosted deployment |
| SECURITY-03 | Log output directed to a centralized log service | The first hosted deployment |
| SECURITY-07 | Private subnets have no direct internet gateway routes | The first hosted deployment |
| SECURITY-07 | Private endpoints for cloud service access | The first hosted deployment |
| SECURITY-10 | A Software Bill of Materials for production deployments | The first hosted deployment |
| SECURITY-14 | Security event alerting (authentication failures, privilege escalation, unusual locations, authorization failures) | The first hosted deployment |
| SECURITY-14 | Log integrity: append-only or tamper-evident storage; application code cannot delete or modify its own audit logs | The first hosted deployment |
| SECURITY-14 | Log retention: at least 90 days | The first hosted deployment |

## Tickets
- **Status**: Complete
- **Target**: GitHub issues: soorma-ai/soorma-core
- **Kinds**: initiative ticket → tracking issue; unit ticket → sub-issue of the tracking issue
- **Initiative ticket**: soorma-core#60, "platform — m2-self-learning-loop" (created 2026-12-19; sub-issues linked through the sub-issues API)

| Unit | Ticket | Dependencies |
|---|---|---|
| wire-contract (U1) | soorma-core#61 | None |
| span-contract (U2) | soorma-core#62 | None |
| identity-control (U3) | soorma-core#63 | #61 |
| trace-data (U4) | soorma-core#64 | #61, #62, #63 |
| trace-control (U5) | soorma-core#65 | #64 |
| memory-control (U6) | soorma-core#66 | #63, #64, #65 |
| memory-data (U7) | soorma-core#67 | #65, #66 |
| eval-control (U8) | soorma-core#68 | #63, #65, #67 |
| eval-data (U9) | soorma-core#69 | #64, #68 |

## PR Checkpoint State

**Departure from pr-checkpoint §4.3, decided by the human (RV8-Q1 A, audit 2026-12-18T07:54:03Z)**: §4.3 (line 130) has the Inception and Construction Design gates' instruction files avoid `gh` or any platform tooling, so the developer opens those PRs. By the human's decision, the generator opens both kinds of PR itself with `gh pr create --body-file`, after checking the description and every commit message under `common/content-validation.md`, *Closing Keywords in Text Posted to GitHub*, as §5A does for the code PR; it shows `closingIssuesReferences` before each gate. The human approves and merges. Every other part of the extension applies as written (branch confirmation, §3; the description's content, §4.2 and §5.3; state, §4.5 and §5.6; confirmation, §4.7 and §5.8).

### Inception PR Gate
- **Status**: APPROVED
- **Branch**: `dev` → `main` (WP-Q2 A)
- **Instructions**: aidlc-docs/platform/m2-self-learning-loop/inception/working/pr-checkpoint-instructions.md
- **PR**: soorma-ai/soorma-core PR 70, opened by the generator (RV8-Q1 A); head `2d358867f8b0ecb55a3ee7baa1293f09b34587bc`; `closingIssuesReferences` `[]`; checks green
- **Created**: 2026-12-19T00:41:01Z
- **Approved**: 2026-12-19T07:00:04Z (merged by the review on the human's confirmation: merge commit `5437660a36755b3419120fff271ff6acfcd790fb`, 2026-12-19T00:48:53Z; `closingIssuesReferences` `[]` after the merge; the review reports #60 to #69 open)
- **First unit (§4.7)**: U1 `wire-contract`, the human's answer RV17-Q1 U1

**Departure from pr-checkpoint §1, decided by the human (QA-Q2 A, RV53, audit 2026-12-21T06:19:15Z)**: §1 (line 29) fires the Inception PR gate only when it has not already been approved, so it is silent on Inception stages re-run after the gate (here by PRD re-intake run 2). §5.4 would carry the updated artifacts in U2's Construction Design PR. By the human's decision, the run-2 Inception artifacts reach `main` through their own PR now, before U2's L1 gate, because M2-FR-01 (`requirements.md`:69-72) ties the contracts' design reaching `main` to `soorma-sdk`'s Inception. The PR is opened by the generator under RV8-Q1 A, with its description built as §4.2 builds it, scoped to run 2. The human approves and merges.

### Inception PR Gate — run 2
- **Status**: APPROVED
- **Branch**: `dev` → `main` (WP-Q2 A)
- **Instructions**: none written; the generator opens the PR (RV8-Q1 A); description at `/tmp/gen-69e9931b/` (scratch, not durable)
- **PR**: https://github.com/soorma-ai/soorma-core/pull/79, opened by the generator (RV8-Q1 A; QA-Q2 A); head `3b1f351f51ca3786a4cb2f0e0a29c61f29efe0bb`; `closingIssuesReferences` `[]`; checks green: push CI run 50742000892, PR CI run 50742570035, cla-assistant run 50742570074
- **Scope**: PRD re-intake run 2 at `prd-observability-v1.1` and the stages it re-opened (Requirements Analysis, User Stories, Application Design, QA inception specs). `construction/span-contract/` holds U2's Functional Design draft, unapproved and parked at its gate, not for review in this PR
- **Created**: 2026-12-21 (RV53)
- **Approved**: 2026-12-21T06:34:21Z (RV54; merged on the human's confirmation: merge commit `75cf1c887b9cce40045d991ed5720c0c04d0069a`, 2026-12-21T06:29:19Z, parents `08dba2e` and `3b1f351`, its tree `181d49c2000fca70369cac7613a264555c878929` equal to `3b1f351`'s; `closingIssuesReferences` stayed `[]`; dev fast-forwarded to `75cf1c8`)

### Construction Design PR Gate — wire-contract
- **Status**: APPROVED
- **Branch**: `dev` → `main` (WP-Q2 A)
- **Instructions**: aidlc-docs/platform/m2-self-learning-loop/construction/working/wire-contract-design-pr-checkpoint-instructions.md
- **PR**: soorma-ai/soorma-core PR 71, opened by the generator (RV8-Q1 A); head `2416d29495453f04cbe2fc4c64310dab142bbb64`; `closingIssuesReferences` `[]`; checks green; `mergeStateStatus` CLEAN
- **Created**: 2026-12-19T08:25:42Z
- **Approved**: 2026-12-19T08:29:47Z (merged by the review on the human's confirmation: merge commit `17f2c1935a46dd316d7c87109827e9d919a63adc`, 2026-12-19T08:27:04Z; `closingIssuesReferences` `[]` after the merge)
- **Code Generation cadence (RV22-Q1 A)**: stop for review after each group of U1's Code Generation plan

### Code PR — wire-contract
- **Status**: MERGED
- **Branch**: `dev` → `main` (WP-Q2 A; `origin/main` `17f2c19` an ancestor of `dev`, confirmed 2026-12-19)
- **PR**: https://github.com/soorma-ai/soorma-core/pull/72, opened by the generator with `gh pr create --body-file` (RV8-Q1 A; pr-checkpoint §5A)
- **Created**: 2026-12-19T20:02:44Z
- **Head**: `488eeaa258d298349b0276d94fa1b88815784463` at opening; `closingIssuesReferences` `[]`; `baseRefName` `main`
- **Checks**: green on `488eeaa` (2026-12-19T20:09:05Z): CI run 50533319592 (Build, check, and test; Changed files; Dependency review; Images, image secret scans, stack smoke test, and the S1-stopped demonstration: pass; SBOM for main's commit: skipped), CLA run 50533319831 (cla-assistant: pass); `mergeStateStatus` CLEAN. The records commit that adds this entry moves the head; its checks are waited for again and reported in the completion message (RV33 step 6)
- **Merged**: `6f591cc3f261e4f4fad30d48b968144724d09133` at 2026-12-19T20:20:39Z (`gh pr view 72 --json state,mergeCommit,mergedAt`: MERGED), by the human; the review reports its tree equal to the reviewed head `8338e10`. Recorded 2026-12-20 (RV34)
- **dev after the merge (2026-12-20, RV34)**: dev carries the separate dependency-maintenance initiative (`aidlc-docs/tooling/dependency-maintenance-2026-12/`): PR 73 merged to main as `08dba2ea0925d7aceea97ab7d4bc854d82d81ca0` (first parent `6f591cc`), and its close-out record on dev, `259593b7a3f9e0808d334cefdf033bac6d1f919a` = `origin/dev`. `git diff --stat 6f591cc 259593b -- contract aidlc-docs/platform` is empty: no change to `contract/` or this initiative; the `contract-v*` tags unchanged

### Construction Design PR Gate — span-contract
- **Status**: APPROVED
- **Branch**: `dev` → `main` (WP-Q2 A; `origin/main` `75cf1c8` an ancestor of `dev` `a9f5cc1`, confirmed 2026-12-22, RV65)
- **Instructions**: aidlc-docs/platform/m2-self-learning-loop/construction/working/span-contract-design-pr-checkpoint-instructions.md
- **PR**: https://github.com/soorma-ai/soorma-core/pull/80, opened by the generator with `gh pr create --body-file` (RV8-Q1 A); head at opening `a11c24be34923c8a0ee4eefcb5c30ad7fa7b49d2`; `closingIssuesReferences` `[]` at opening; `baseRefName` `main`. The records commit that adds this line moves the head; its checks are waited for and reported at the gate (RV65 step 6)
- **Inception edit riding this PR (§5.4)**: `inception/application-design/contract-design.md` §6 rows *Beyond a bound* and *Continuation spans*, a pointer to SC-FD-A17 A, SC-FD-A20 A and SC-FD-A19 A, as recorded under U2's Functional Design (RV55)
- **Created**: 2026-12-22T02:53:01Z
- **Approved**: 2026-12-22T03:04:45Z (RV66; merged by the review on the human's confirmation: merge commit `080bb4993c032887aecae982001e66c9e0ea0621`, 2026-12-22T03:00:53Z, parents `75cf1c8` and `3a625cb`; `closingIssuesReferences` `[]` after the merge (`gh pr view 80`); #62 stays open; dev fast-forwarded to `080bb49`)
- **Code Generation cadence (RV66-Q1 A)**: stop for review after each group of U2's Code Generation plan

### Code PR — span-contract
- **Status**: MERGED
- **Branch**: `dev` → `main` (WP-Q2 A; `origin/main` `080bb49` an ancestor of `dev`, confirmed 2026-12-22, RV81)
- **PR**: https://github.com/soorma-ai/soorma-core/pull/81, opened by the generator with `gh pr create --body-file` (RV8-Q1 A; pr-checkpoint §5A); the body and the 7 commit messages in `origin/main..origin/dev` checked with `closing_keywords.py`, exit 0 each
- **Created**: 2026-12-22T16:31:04Z
- **Head**: `386ad0c0e69a164d7c9be226b61b47449ec08256`; `closingIssuesReferences` `[]`; `baseRefName` `main`
- **Checks**: green on `386ad0c`: PR CI run 51110382136 (Build, check, and test; Changed files; Dependency review; Images, image secret scans, stack smoke test, and the S1-stopped demonstration: pass; SBOM for main's commit: skipping), push CI run 51109510302 (Build, check, and test; Changed files: pass; Images, Dependency review, SBOM: skipping), cla-assistant run 51110382264 (pass); `mergeStateStatus` CLEAN
- **Merged**: `4e9801533857a9a02dd30ff6b85d48193e94b910` at 2026-12-22T17:17:48Z (parents `080bb49` and `386ad0c`; its tree `965671b` equal to `386ad0c`'s; `closingIssuesReferences` `[]`; #62 open), merged by the review on the human's confirmation; Code Generation APPROVED RV82-Q1 A (audit 2026-12-22T17:19:26Z). dev fast-forwarded to `4e98015` (RV82)

### Construction Design PR Gate — identity-control
- **Status**: APPROVED
- **Branch**: `dev` → `main` (WP-Q2 A; `origin/main` `4e98015` an ancestor of `dev` `6ca6145`, confirmed 2026-12-22, RV86)
- **Instructions**: aidlc-docs/platform/m2-self-learning-loop/construction/working/identity-control-design-pr-checkpoint-instructions.md
- **PR**: https://github.com/soorma-ai/soorma-core/pull/82, opened by the generator with `gh pr create --body-file` (RV8-Q1 A); the body and the 2 commit messages in `origin/main..origin/dev` (`57dd928`, `6ca6145`) checked with `closing_keywords.py`, exit 0 each; head `57dd928357ab34ee7be3626e6df6f4b1c22a8f2d`; `baseRefName` `main`; `closingIssuesReferences` `[]`; `mergeStateStatus` CLEAN
- **Checks**: green on `57dd928`: PR CI run 51163606152 (Build, check, and test; Changed files; Dependency review: pass; Images, image secret scans, stack smoke test, and the S1-stopped demonstration; SBOM for main's commit: skipping), push CI run 51162985808 (Build, check, and test; Changed files: pass; Images, Dependency review, SBOM: skipping), cla-assistant run 51163606117 (pass)
- **Created**: 2026-12-22T20:32:56Z
- **Approved**: 2026-12-22T21:04:04Z (RV87-Q1 A; merged by the review on the human's confirmation: merge commit `0404ceeb79bbe8fd204f90d559cceba6172c54b3`, 2026-12-22T20:49:47Z, parents `4e98015` and `57dd928`, its tree `9e05ccf` equal to `57dd928`'s; `closingIssuesReferences` `[]`; #62 and #63 open; dev fast-forwarded to `0404cee`)

## Execution Plan Summary
*Approved at Workflow Planning (2026-12-18T08:39:17Z; WP-Q1 A, WP-Q2 A, WP-Q3 C). Full plan: `inception/working/execution-plan.md` (git-ignored).*
- **Risk**: High (irreversible core assignments across three planes; the security perimeter at every new entry point; two contracts `soorma-sdk` consumes)
- **Stages to execute**: Application Design (comprehensive; includes the contracts' design); Units Generation (plane-face units for OBS, MEM, EVAL data and control and ID control; contract-shaped work for the wire contract `0.2.0` and span contract v1; PI-Q3 B); tickets as GitHub issues; QA inception specs (happy-path-negative); the Inception PR gate (opened by the generator, RV8-Q1 A); Construction Initialization; per unit, Functional Design (every unit), NFR Requirements and NFR Design (each plane-face unit; the contract unit decided at its start), Infrastructure Design (where a unit changes stores, roles, migrations, services or images), QA enrichment, the Construction Design PR gate, Code Generation with its code PR; Build and Test
- **Stages skipped**: none
- **Package change sequence**: the contracts; the perimeter and Identity; Observability; Memory; Eval; the end-to-end proofs
- **soorma-sdk coordination**, in two steps (RA-Q1 A): (a) the contracts' design reaches `main` with the Inception PR; (b) the schemas are tagged `contract-v0.2.0` after the **last unit that adds an operation finishes Code Generation**, before Build and Test (WP-Q1 A, as M1); the contract unit produces the cross-surface parts and each face unit adds its own operations' schemas; `soorma-sdk`'s Construction pins that tag
- **Gate PR branch**: `dev` → `main` (WP-Q2 A, as M1); each gate's PR opened from `dev` after `dev` contains `origin/main`; the branch still confirmed at each gate (pr-checkpoint §3)

## Stage Progress
### 🔵 INCEPTION PHASE
- [x] Workspace Detection (2026-12-18; brownfield; Reverse Engineering mode proposed: Baseline and delta)
- [x] PRD Intake, run 1: **APPROVED** 2026-12-18T05:07:17Z (PI-Q1 B, PI-Q2 A, PI-Q3 B, PI-Q4 A, PI-Q5 A, PI-Q6 B)
- [x] PRD Intake, run 2 (re-intake at `prd-observability-v1.1`, Step 9; RV48, 2026-12-21): **APPROVED** 2026-12-21T05:18:48Z (RV49-Q1 B; RI2-Q1 A); 9.1 not needed (multi-PRD state already); 9.2 brief re-pinned at `64b1065`, soorma-core's column and *Decide at intake* unchanged, three OBS *In* rows re-cited; 9.3 OBS delta intake, the other four tags unchanged; 9.4 GAP-SC-001 Resolved — PRD amended, the rest unchanged; 9.5 N/A (no intake gaps anywhere); 9.6 invariants row re-read at the new tags, stages below re-opened
- [x] Reverse Engineering (Baseline and delta, base `f6a433d`): **APPROVED** 2026-12-18T07:40:49Z (RE-Q1 A, RE-Q2 A, RE-Q3 A, RE-Q4 B); `baseline.md`, divergence assessment
- [x] Requirements Analysis (Comprehensive): **APPROVED** 2026-12-18T08:03:24Z (RA-A2 C); `inception/requirements/requirements.md`; extensions configured (RA-Q9 to RA-Q13; RV8-Q1). **Re-opened by re-intake (run 2)**: reaches M2-FR-02 (span contract v1: its bounds, the floor, continuation spans; OBS FR-004 to FR-006, §7a §1, §7b *Submission Bounds*), M2-FR-12 (OBS FR-007, FR-008: the item and body bounds, *beyond bound*, two new refusal grounds, no attribution record for a refused submission, the availability failure) and M2-FR-13 (OBS FR-011: no settings on an availability failure); the server's half of OBS FR-024 (an over-size body is never retried as it was: the SDK's; nothing server-side added). Every other requirement unchanged. **Run 2 re-run** (RV49, 2026-12-21): `requirements.md` revised in place, scoped (M2-FR-02, 03, 04, 12, 13, 17; M2-NFR-09, 12; M2-TECH-10 added; Sections 1, 7, 8, 9), each line marked *(run 2)*; no clarifying question; nothing archived or reset (M1's run 2 precedent); **Run 2 APPROVED** 2026-12-21T05:30:37Z (RA-A3 B, RV50); commit `c75be3d`
- [x] User Stories (minimal, RA-A1 A): **APPROVED** 2026-12-18T08:21:07Z (US-A1 B); `inception/user-stories/personas.md` (8 personas), `stories.md` (28 stories). **Re-opened by re-intake (run 2)**, re-check only: US-06's acceptance criteria (the refusal list, *beyond bound*, the body bound) against the re-run requirements; no persona and no other story reached (RV48). **Scope widened by RV50-Q1 A**: re-check every story tracing a requirement revised in run 2 (M2-FR-02, 03, 04, 12, 13, 17; M2-NFR-09, 12): US-04, US-06, US-07, US-08, US-09, US-17, US-25, US-28, changing each only where a revision reaches it (prd-intake.md Step 9.6). **Run 2 re-run** (RV50, 2026-12-21): `stories.md` revised in place, each criterion marked *(run 2)*: changed US-06 (3 revised, 3 added: continuation spans, *beyond bound*, the availability failure), US-07 (1 revised), US-25 (1 revised), US-28 (1 revised, 2 added: bounds enforced without the SDK, the floor), and both trace tables; unchanged US-04, US-08, US-09, US-17; no persona changed; no question raised; **Run 2 APPROVED** 2026-12-21T05:42:55Z (US-A2 B, RV51); commit `9f85ef0`, CI run 50736377421 success
- [x] Workflow Planning: **APPROVED** 2026-12-18T08:39:17Z (WP-Q1 A, WP-Q2 A, WP-Q3 C). Re-checked at run 2: no stage, unit or sequence changes; not re-opened
- [x] Application Design (comprehensive; the contracts' design): **APPROVED** 2026-12-18T23:43:30Z (AD-A1 A, AD-A2 A, AD-A3 A, AD-A4 A, AD-A5 B; RV14-Q1 A); six artifacts under `inception/application-design/`. **Re-opened by re-intake (run 2)**: reaches `contract-design.md` §6 (span contract v1's parts: the bounds and their publication, continuation spans) and `component-methods.md`'s `ingest` row (*beyond bound* among the reasons; the body and parse refusals; no attribution record on a refusal). No component, service or dependency added (RV48). **Run 2 re-run** (RV51, 2026-12-21): revised in place, each line marked *(run 2)*: `contract-design.md` (§3 `submitSpans`; §5 the availability failure as U1's `unavailable`, the body and parse refusals as U1's `payload_too_large` and `malformed_request`; §6 Bounds, Beyond a bound, Continuation spans, What the SDK owes, and the Spans, Parenting and Span events rows; §7), `component-methods.md` (`trace.ingest`: one transaction with P7, nothing recorded on a refusal or an availability failure), `components.md` (P7 when accepted; `packages/trace`; S5 enforces the body bound first through `service-kit`'s per-route body limit), `services.md` (CO path; operation 1 adds M2-FR-02), `application-design.md` (§6 homes; SECURITY-05, I2, I4, I7); unchanged `component-dependency.md` and the unit files; no unit boundary reached; no bound value stated; seams named (bound values at U2's NFR Requirements; SC-FD-A17, A19, A20; TD-FD-R1); no question raised; **Run 2 APPROVED** 2026-12-21T05:54:43Z (AD-A6 B, RV52); commit `f2316fe`, CI run 50737852485 success
- [x] Units Generation: **APPROVED** 2026-12-19T00:07:24Z (UG-A1 B); plan approved 2026-12-18T23:58:50Z (UG-Q1 A, UG-Q2 A, UG-Q3 A, UG-Q4 B); 9 units (`inception/application-design/unit-of-work.md`, `unit-of-work-dependency.md`, `unit-of-work-story-map.md`). Re-checked at run 2: no unit added, split or re-sequenced; the bounds stay with U2 (the contract) and U4 (ingest); not re-opened
- [x] End of Inception: Tickets **COMPLETE** 2026-12-19 (tracking soorma-core#60; sub-issues #61 to #69; `## Tickets`); QA inception specs **COMPLETE** 2026-12-19 (`inception/test-cases/`, 9 units, 108 cases, happy-path-negative); Inception PR gate **APPROVED** 2026-12-19T07:00:04Z (PR 70, merge `5437660`). **QA inception specs re-opened by re-intake (run 2)** for `span-contract` (TC-SC-001 to 007: no bound case yet) and `trace-data` (TC-TD-005 to 008, 012: the refusal list, *beyond bound*, the body and parse refusals, the availability failure). Tickets unchanged. How the re-run Inception artifacts reach `main` is pr-checkpoint's, settled when the stages re-run. **Run 2 re-check** (RV52, 2026-12-21), derived from `requirements.md` run 2 and `unit-of-work.md` only (qa-test-cases 1.4), each change marked *(run 2)*, no bound value stated, no ID changed: `span-contract` TC-SC-001 to 007 unchanged, TC-SC-008 to 014 added (14 cases: 10 happy path, 4 negative); `trace-data` TC-TD-005 to 008 and 012 revised, TC-TD-013 to 018 added, the rest unchanged (18 cases: 6 happy path, 12 negative); no other unit's specs touched. Questions awaiting answer: QA-Q1 (how far the specs carry sources 1.4 excludes: stories, the design, the error codes), QA-Q2 (how the run-2 Inception artifacts reach `main`: pr-checkpoint §1 does not re-fire an approved gate; §5.4 stages them with U2's design PR), QA-A1 (approval). Seams kept: the bound values (U2's NFR Requirements), recognising a continuation (SC-FD-A19), the parse boundary (TD-FD-R1), the error codes (U4's construction enrichment). Commit `5573518`, CI run 50739934930 success. **Run 2 APPROVED** 2026-12-21T06:19:15Z (QA-A1 B; QA-Q1 A: no spec change; RV53). **QA-Q2 A**: the run-2 Inception artifacts reach `main` through a run-2 Inception PR, before U2's L1 gate (*PR Checkpoint State*, *Inception PR Gate — run 2*). **Run-2 Inception PR gate APPROVED** 2026-12-21T06:34:21Z (PR 79, merge `75cf1c8`, RV54)

### 🟢 CONSTRUCTION PHASE
- [x] Construction Phase Initialization (2026-12-19T07:03:27Z): extension rules loaded; `prd-gap-classification.md` loaded
- U1 `wire-contract` (first, RV17-Q1):
  - [x] Unit Initialization (2026-12-19T07:03:27Z)
  - [x] L1 Domain Coverage Gate (2026-12-19T07:05:21Z): covered 8, non-applicable 1, missing 0
  - [x] Functional Design: **APPROVED** 2026-12-19T07:56:49Z (FD-WC-A1 A, FD-WC-A2 B, FD-WC-A3 A; Continue to Next Stage); plan WC-Q1 A, WC-Q2 A, WC-Q3 B, WC-Q4 A to WC-Q11 A; `construction/wire-contract/functional-design/` (five artifacts); DO-2 discharged
  - [x] NFR Requirements: **APPROVED** 2026-12-19T08:12:37Z (Continue to Next Stage); plan WC-NFR-Q1 A to WC-NFR-Q5 A; `construction/wire-contract/nfr-requirements/` (nfr-requirements, tech-stack-decisions); DO-4 carried to U3
  - [ ] NFR Design: SKIP (WC-Q11 A: U1 deploys nothing)
  - [ ] Infrastructure Design: SKIP (WC-Q11 A)
  - [x] QA enrichment (2026-12-19T08:18:50Z): TC-WC-001 to 007 refined in place, TC-WC-008 to 023 added (23 cases: 10 happy path, 13 negative)
  - [x] Construction Design PR gate: **APPROVED** 2026-12-19T08:29:47Z (PR 71, merge `17f2c19`)
  - [x] Code Generation: **APPROVED** 2026-12-20T08:15:15Z (RV34-Q1 A, Continue to Next Stage); code PR 72 MERGED `6f591cc` 2026-12-19T20:20:39Z. Part 1 **APPROVED** 2026-12-19T08:42:17Z (CG-WC-A1 to A4 A; RV23-Q1 A); CG-WC-A5 A, CG-WC-A6 A (RV24); RV25-Q1 A, RV25-Q2 A; RV26-Q1 A; Part 2: **G1 complete** 2026-12-19T09:36:40Z (records `cff9184`, code `8bd4dc3`, CI run 50470943545 green, TC-AR-059 passed in CI); CG-WC-A7 A, CG-WC-A8 A, RV28-Q1 A (RV28); CG-WC-A9 A, RV29-Q1 A (RV29); G2 built (G2.0 to G2.4); gate stopped at `pnpm test` (CG-WC-A10); CG-WC-A10 A (RV30): five codes added to M1's `PROBLEM_TABLE`, data only; G2 gate rerun green 2026-12-19T18:13:25Z (TC-AR-059 timeout locally, gated by CI, RV26-Q1 A); **G2 complete** (records `dea2ab7`, code `7cb245d`, CI run 50522178289 green); G3-1 to G3-8 as recommended (RV31); G3 stopped before code, awaiting CG-WC-A11 to A15; CG-WC-A11 to A15 A (RV32); G3 built test-first (G3.1 to G3.4); G3 gate green 2026-12-19T19:05:27Z, image and stack steps included; the diff against `contract-v0.1.0+core.2`: 29 differences, none breaking, each recorded compatible; **G3 complete** (records `4c0fcc1`, code `0ac0d18`, CI run 50527592711 green); RV33-Q1 A, RV33-Q2 A (RV33); G4.1 records: `construction/wire-contract/code/code-summary.md`; L1 rows Verified 3 (4, 5, 8), Implemented 5 (1, 2, 3, 6, 7), N/A 1; invariant rows I1, I2, I3, I6, I7, I8, I9 Implemented, NFR-WC2-01 to 09 added as I6 and I7 targets; QA automation map added to the TC index, no TC renumbered; G4.2 records gate green, records `488eeaa`, CI run 50532927256 green; G4.3 **code PR 72** (dev → main) opened 2026-12-19T20:02:44Z, `closingIssuesReferences` `[]`, every required check green on `488eeaa` (runs 50533319592, 50533319831), `mergeStateStatus` CLEAN; not merged (the human's)
  - [x] **U1 complete** (2026-12-20)
- U2 `span-contract` (next, RV34-Q1 A):
  - [x] Unit Initialization (2026-12-20T08:16:58Z): extension rules loaded for security-baseline, soorma-platform-invariants, pr-checkpoint, qa-test-cases, tickets; prd-gap-classification.md active. Re-run on resuming (RV54, 2026-12-21T06:34:21Z): same five extensions; prd-gap-classification.md active
  - [x] L1 Domain Coverage Gate (2026-12-20T08:23:12Z): OBS 7a Span Semantics 1 to 5 and 7b @ prd-observability-v1.0; covered 13, N/A 3, missing 0. **Re-opened by re-intake (run 2)**: re-run at `prd-observability-v1.1` for row 10 (§7a §5 now "any number of them across submissions, each submission within the span contract's bounds") and the rows v1.1 adds (§7b *Submission Bounds*: item, member and body bounds, the floor; §7a §1's continuation span). **Re-run (RV54, 2026-12-21T06:41:38Z)** at `prd-observability-v1.1`: row 10, the amended rows 1, 2, 3, 5, 7, 8, 11a, 13, 14, and new rows 16 to 27; covered 24, N/A 4, missing 0; no specification gap; five build-time choices raised as SC-FD-A17 to A21
  - [x] Functional Design: **APPROVED** 2026-12-21T07:54:29Z (RV56-Q1 A, Continue to Next Stage; commit `afb0c09`, CI run 50751100715 success). Part 1 (plan and questions): plan `construction/working/span-contract-functional-design-plan.md` written; RV35 answered SC-Q1, Q2, Q4 to Q10 A; SC-Q3 re-presented after a verified read, and SC-Q11 (U1's contract rules on the span schema), SC-Q12 (identifier references) and SC-Q13 (exceeding a bound) added; RV36 answered SC-Q3 D, SC-Q11 A, SC-Q12 B, SC-Q13 A. Part 2 (RV36, 2026-12-20): `construction/span-contract/functional-design/` business-logic-model.md, business-rules.md (BR-SC-01 to 31; foreseen changes F1 `sides.ts`, F2 `REUSE.toml`, F3 `validator.ts:106`, none made; SC-NFR-Q1 to Q6 carried to NFR Requirements), domain-entities.md, l1-coverage-matrix.md (covered 13, N/A 3, missing 0; row 10 unresolved on GAP-SC-001), invariant-coverage-matrix.md (I2, I4, I7, I9 Covered; I8 Covered except BR-SC-18; 6 N/A), span-contract-functional-design-approval-questions.md (SC-FD-A1 to A4 answered RV37: A, B, A, A; SC-FD-A5, `intValue`'s sign, added RV37, answered A in RV38; SC-FD-A6, where a 64-bit value outside its range is rejected, added RV38, held and re-presented RV39 after a verified read, answered C in RV40; SC-FD-A7, whether the 64-bit string form is canonical digits only, added RV39, answered A in RV40; SC-FD-A8, the 32-bit members' form, added RV40, answered A in RV41; SC-FD-A9, what the contract does with the Profiling-only `int32` members, added RV41, answered A in RV42; SC-FD-A10 (an empty attribute key), SC-FD-A11 (a repeated attribute key), SC-FD-A12 (`type` in the judging order), SC-FD-A13 (`status.code`'s range) and SC-FD-A14 (an event's and a link's required members), added RV42, answered in RV43: A10 B, A11 B, A12 A, A13 A, A14 A; SC-FD-A15 (a required name sent as `""` or a required time sent as `0`), added RV43, answered B in RV44; SC-FD-A16 (whether SC-FD-A15 B reaches `kind` and the identifiers), added RV44, answered A in RV45; U2 parked from RV45: no further U2 work until a block reports #54's answer tagged; U1's checks accepting `minContains` and `maxContains` (BR-SC-11b) is proved test-first at Code Generation, a stop if they do not). RV38-Q1 A: U2 waits for soorma-ai/soorma-prd#54's answer as a new OBS tag, then re-runs PRD intake at that tag and finishes GAP-SC-001. **Specification gap GAP-SC-001** (`construction/span-contract/prd-gaps/specification-gaps.md`): may v1 bound the spans per submission, against OBS §7a §5, §9, §12, FR-008; route A with D (RV37): BR-SC-18, its fixture, L1 row 10 and the SECURITY-05 array clause left unbuilt; DO-6 folded in (RV37-Q1 A). FD completion message **held**. **Re-intake run 2 (RV48)**: GAP-SC-001 Resolved — PRD amended at `prd-observability-v1.1`; the option D work-around comes out. Functional Design stays open and resumes after the 9.7 approval and the re-opened Inception stages, re-checking only what they change: BR-SC-18 written as v1.1's item bound, the bounds v1.1 adds, continuation spans, L1 row 10, the SECURITY-05 array clause; the questions drafted in RV48 raised in this unit's questions file then. U2's design files unedited in RV48. **Resumed (RV54)**: Part 2 revised for OBS v1.1, every change marked *(run 2)* with its line: business-rules.md (BR-SC-02 continuation row; BR-SC-07; BR-SC-16, 17 incl. the `AnyValue` depth the floor requires; BR-SC-18 rewritten as the item bound with the group clause; new BR-SC-32 body bound, BR-SC-33 continuation spans, BR-SC-34 what the SDK owes, BR-SC-35 bounds per version under the floor, one-of-each and grouping; BR-SC-28 nine rows; SC-NFR-Q1 to Q3 annotated; SECURITY-05 submission-level arrays and payload clauses Compliant (design)), business-logic-model.md (§1 item bound counted first; §5), domain-entities.md, invariant-coverage-matrix.md (I8 Covered), l1-coverage-matrix.md (run 2). No bound value stated. **SC-FD-A17 to SC-FD-A21 Awaiting Answer** (where the item count is made; group bounds; recognising a continuation; reason names and the wire-name owner, a conflict between SC-FD-A3 A item 6 and contract-design §6 run 2; a continuation's name bound). FD completion message not presented (RV54 stops at the questions). **Answered and applied (RV55, audit 2026-12-21T07:21:41Z)**: SC-FD-A17 A (U4 counts the item bound at ingest; U2 ships value-free `fixtures/submission-order/`, checked by BR-SC-29), SC-FD-A18 A (group arrays' `maxItems` at least the body bound divided by 2), SC-FD-A19 A (continuation recognised by kind INTERNAL and the name prefix `continue `, reserved; parent, no attributes, only the named events judged; cross-item points advisory; new fixture reason `continuation-member`), SC-FD-A20 A (U2 names the wire value `beyond_bound`; fixture reasons `beyond-bound`, `over-bound` renamed `member-over-bound`), SC-FD-A21 A (a continuation's name bound is the span name bound plus 9). **Human's decision (SC-FD-A20 A, RV55, audit 2026-12-21T07:21:41Z): SC-FD-A3 A item 6 ("U4 names its wire reasons") yields for the beyond-bound reason only**; every other wire reason stays U4's. **Inception edit to ride U2's Construction Design PR (pr-checkpoint §5.4)**: `contract-design.md` §6 rows *Beyond a bound* and *Continuation spans* get a pointer to the answers (A17 A: U4 counts, U2 ships order fixtures; A20 A: wire value `beyond_bound`; A19 A: recognised by kind and name). §6 is not wrong as it stands (it assigns these to U2's Functional Design), so it is unchanged in RV55. SECURITY-05 bound clauses and L1 rows 10, 13, 16, 17, 20, 21, 22 re-confirmed; L1 still covered 24, N/A 4, missing 0. Completion message presented (RV55); **approved** (RV56-Q1 A, audit 2026-12-21T07:54:29Z)
  - [x] NFR Requirements: **APPROVED** 2026-12-22T02:26:27Z (RV64, Continue to Next Stage; commit `442cbda`, CI run 50951886013 success). Started RV56 (shape contract, `nfr-requirements.md` Step 1.5). Plan `construction/working/span-contract-nfr-requirements-plan.md` (git-ignored): Part A analysis done; **SC-NFR-Q1 to SC-NFR-Q11 Awaiting Answer** (the bound values with the floor arithmetic; bounds below OpenTelemetry's defaults; `AnyValue` depth; the conventions pin; the window's length; the OTLP version; how the floor is measured; one value member per `AnyValue`; the item bound; how the bounds are published; the floor check). Every question classified technology under `prd-gap-classification.md` (OBS 965-967: each value is set in technical design); no specification gap. Three answers would amend approved Functional Design files (SC-NFR-Q8, Q10, Q11), each recorded as a *(run 2)* change only after the human's answer. *(RV58, audit 2026-12-21T15:05:06Z)* **SC-NFR-Q2 and Q4 to Q11 answered A**, recorded in the plan; SC-NFR-Q1 and Q3 held (RV58-Q1 A) and **redrafted for reasoning content**, Awaiting Answer; **SC-NFR-Q12 new** (the GenAI conventions moved out of semantic-conventions after v1.41.0; where they are pinned), Awaiting Answer, classified technology (OBS 318, 952, 1606-1609). SC-NFR-Q3 E or F and SC-NFR-Q12 would also amend approved Functional Design files, only after the answers. *(RV59, audit 2026-12-21T16:41:30Z)* SC-NFR-Q12, Q3 and Q1 held (RV59-Q1 A) and **redrafted against semantic-conventions-genai `v0.1.0`** (tag commit `d0e74ba`; Development; content attributes MUST be structured, no JSON-string fallback; nine content keys): SC-NFR-Q3 G (structured within a byte budget) and SC-NFR-Q1 F, G, H new; under SC-NFR-Q12 A, a Q3 option refusing the structured form would be a specification gap (OBS 318), so only Q3 F or G are technology there. All three Awaiting Answer. No NFR artifact written; no bound value decided *(RV60, audit 2026-12-21T21:36:43Z)* **SC-NFR-Q12 A, SC-NFR-Q3 G, SC-NFR-Q1 G answered**, recorded in the plan; **artifacts written**: `construction/span-contract/nfr-requirements/nfr-requirements.md` (NFR-SC-01 to 21; values: item bound 512, body bound 16,777,216, group arrays 8,388,608, S 1024, content budget Bc 98,304 bytes at depth 8 on the nine content keys; floor 16,273,706, headroom 503,510) and `tech-stack-decisions.md` (no new dependency); approved Functional Design amended *(run 2)*, each citing its answer: the files table (`bounds.json`, SC-NFR-Q10 A), BR-SC-05 (two pins, nine content keys; SC-NFR-Q12 A, SC-NFR-Q3 G), BR-SC-11b (content keys capped; Q3 G), BR-SC-17 (depth, content budget; Q3 G, Q1 G), BR-SC-19 (one value member; SC-NFR-Q8 A), BR-SC-27 (named breaks; Q12 A, SC-NFR-Q4 A), BR-SC-31 (content `$defs`; Q3 G), BR-SC-34 (content truncation; Q3 G), BR-SC-35 (publication, values, floor check; SC-NFR-Q10 A, Q1 G, SC-NFR-Q11 A); DO-9 carried to U4; no U1 tooling change beyond F1 and F3; L1 re-check covered 24, N/A 4, missing 0; security and invariant findings none. **Completion message presented; awaiting approval** *(RV61)* RV61-Q1 A (Request Changes, audit 2026-12-21T22:52:25Z): **SC-NFR-Q13 raised, Awaiting Answer** (does a content key's value admit a top-level primitive; generator recommends D, marked as mine); NFR-SC-08 notes it open; *(run 2)* pointer notes added to the FD where it said "at NFR" (business-rules.md carried section and SECURITY-05 length/size rows; domain-entities.md:8; business-logic-model.md:77; l1-coverage-matrix.md rows 4, 7, 19, 21, 22). **In progress; awaiting SC-NFR-Q13** *(RV62)* **SC-NFR-Q13 answered D** (audit 2026-12-22T01:57:48Z): the top level of a content key's value is the container its schema names (`arrayValue` for six keys, `kvlistValue` for three), reason `type`. RV62-Q1 A: **SC-NFR-Q14 raised, Awaiting Answer** (does an empty `AnyValue` as a content key's value stay accepted; generator recommends B, refuse with `type`, marked as mine); Q13 is applied to the NFR artifacts and FD together with Q14's answer; *(run 2; RV62)* pointer notes at business-rules.md's six remaining "at NFR" places. ~~In progress; awaiting SC-NFR-Q14~~ *(RV63)* SC-NFR-Q14 **answered B** (audit 2026-12-22T02:07:54Z); SC-NFR-Q13 D and Q14 B applied together: NFR-SC-07, 08 (the top-level form: `arrayValue` for six keys, `kvlistValue` for three; a primitive, the other container or an empty `AnyValue` refused, `type`), 14 (content shaping, soorma-sdk's seam), §4 (two top-level entries, three invalid fixtures, §Departures), §6 to §8; FD *(run 2)* BR-SC-05, 17, 19, 31, 34 and the security table; DO-8 and DO-9 unchanged. Completion message presented (RV63); **approved** (RV64, audit 2026-12-22T02:26:27Z)
  - [ ] NFR Design: SKIP (SC-Q10 A: U2 deploys nothing)
  - [ ] Infrastructure Design: SKIP (SC-Q10 A)
  - [x] QA enrichment (2026-12-22T02:35:01Z, RV64): TC-SC-001 to 014 refined in place, TC-SC-015 to 030 added (30 cases: 17 happy path, 13 negative); sources `construction/span-contract/functional-design/` and `nfr-requirements/`; test cases owed by U4 or soorma-sdk named as theirs; L1 verification-target check covered 24, N/A 4, missing 0. Next: Construction Design PR gate (pr-checkpoint §5), not started
  - [x] Construction Design PR gate: **APPROVED** 2026-12-22T03:04:45Z (RV66; PR 80, merge `080bb49`)
  - [x] Code Generation: **APPROVED** 2026-12-22T17:19:26Z (RV82-Q1 A, Continue to Next Stage); code PR 81 MERGED as `4e9801533857a9a02dd30ff6b85d48193e94b910` 2026-12-22T17:17:48Z. Part 1 (plan) started RV66; cadence RV66-Q1 A (stop after each group); plan written 2026-12-22T03:18:24Z (`construction/working/span-contract-code-generation-plan.md`, G1 to G5); **Code Planning complete: plan APPROVED 2026-12-22T03:31:36Z** (RV67: CG-SC-A1 A, A2 A, A3 B, A4 A, A5 A, A6 A, A7 A); CG-SC-A3 B applied to the plan. RV67 step 3's pin-page check found a reading difference (`client-inference.md`:1380, `text_completion` named in prose as a client inference operation), reported; resolved by the review in RV68 (the review's statement corrected; the difference supports CG-SC-A3 B; the plan unchanged). **Part 2 started at G1 (RV68)**; G1.1 done (no newer release); **G1.2 stopped**: strict Ajv needs `type: "array"` on span-level `contains` branches; CG-SC-A8 answered D (RV70) and applied to G1.2, G2, G3.3 and CG-SC-A5; **G1.2 stopped again (RV70)**: Ajv's `const` errors on a repeated capped key depend on item order, unlike the RV69 probe's list; CG-SC-A9 answered A (RV71) and applied; **G1 done (RV71)**: the BR-SC-11b proof (TC-SC-021, 025) and F3 (TC-SC-023), gate green (format fix G1.5a); CG-SC-A10 answered A (RV74) and applied as F4; **G2 done (RV74)**: G2.1a (F4) red then green; G2.2 BR by BR, red then green by TC-SC ID (49 valid, 82 invalid); G2.5 wiring red then green, its fixture removed; gate green after G2.6a (format fix); committed for #62 (`dcfd7143e4a15c49cec85415f200f8bc86f0dd17`, CI run 50998077840 success); RV75: CG-SC-A11 to A14 raised; RV76: answered A11 B, A12 B, A13 A, A14 A; **G2.7 done (RV76)**: G2.7a to G2.7c red then green by TC-SC ID, gate green; committed for #62; **G3 done (RV78)**: CG-SC-A15 A, A16 C, A17 A answered and applied; G3.4, G3.4a, G3.4b red then green; gate green; committed for #62; CG-SC-A18 answered A (RV79) and applied (TC-SC-013's figure); **G4 done (RV79, RV80)**: G4.1 to G4.3 red then green (RV79); CG-SC-A19 A and CG-SC-A20 A answered (RV80) and applied; G4.4 and G4.5 red then green (fix G4.5a); gate green after G4.6a (the test database's variables exported); committed for #62 (`75ba3b2`, CI run 51104080795 success); **G5.1 done (RV81)**: `construction/span-contract/code/code-summary.md`; L1 Verified 13, Implemented 11, N/A 4, Missing 0; invariant rows I2, I4, I7, I8, I9 Implemented (NFR-SC-11, 12 into I7); records committed for #62 (`386ad0c`, CI run 51109510302 success); **G5.2 done (RV81)**: code PR 81 opened, checks green, `closingIssuesReferences` `[]`, not merged; completion message presented, awaiting the human (Request Changes or Continue to Next Stage)
  - [x] **U2 complete** (2026-12-22)
- U3 `identity-control` (next, RV82; ticket for #63):
  - [x] Unit Initialization (2026-12-22T17:24:39Z): extension rules loaded for security-baseline, soorma-platform-invariants, pr-checkpoint, qa-test-cases, tickets; prd-gap-classification.md active
  - [x] L1 Domain Coverage Gate (2026-12-22T17:29:39Z): ID §7a, FR-002, FR-007, FR-014 at registration, FR-015 with §18, §8a, §22 @ `prd-identity-v1.1`; PF §7a (Permission Grant), §8a, §8b, FR-025 @ `prd-platform-foundations-v1.4`; covered 16, N/A 3, missing 0; no specification gap; the Organization-Level Attribution row (ID §7a, via FR-018 and M2-FR-09) added to the unit's listed sources
  - [x] Functional Design: **APPROVED** 2026-12-22T20:17:34Z (IC-FD-A2 B, Continue to Next Stage; IC-FD-A1 B: `registerHuman` answers 200, BR-IC-19; RV84). Part 1 (RV82, 2026-12-22T17:31:36Z): plan `construction/working/identity-control-functional-design-plan.md` (git-ignored); IC-Q1 to IC-Q10 **answered A** (RV83, audit 2026-12-22T20:01:20Z); DO-1 discharged by IC-Q1 A; DO-10 registered (IC-Q8 A); DL-1 recorded (IC-Q1 A, IC-Q2 A). Part 2 (RV83): `construction/identity-control/functional-design/` business-logic-model.md (flows; security compliance per clause), business-rules.md (BR-IC-01 to 34), domain-entities.md, l1-coverage-matrix.md (covered 16, N/A 3, missing 0), invariant-coverage-matrix.md (I1 to I10 Covered, I11 N/A), identity-control-functional-design-approval-questions.md (IC-FD-A1, the success status, answered B: 200; IC-FD-A2, approval, answered B; RV84). No specification gap; no contract-backed question
  - [x] NFR Requirements: **APPROVED** 2026-12-22T20:29:26Z (RV86-Q1 A, Continue to Next Stage). EXECUTE (IC-Q10 A): the internal write's deadline and pool, the plane query's deadline and concurrency, S1's internal body bound, the organization-level record's retention, `registerHuman` under S2's throttle, DO-4's constants. Part 1 (RV84): plan `construction/working/identity-control-nfr-requirements-plan.md` (git-ignored), seeded from ID §10 *NFR Profile* @ `prd-identity-v1.1`; every question technology. IC-NFR-Q1 B, IC-NFR-Q2 to Q7 A (RV85, audit 2026-12-22T20:22:58Z). Part 2 (RV85): `construction/identity-control/nfr-requirements/` nfr-requirements.md (NFR-IC-01 to 18: the S1 write 5 s on M1's 8 shared permits; the family check 1 s for all, one at a time; the organization-level record kept; S1's internal body 4 KiB; no replay store, M1's comment amended at Code Generation; alert rules on the two refusals; Argon2id), tech-stack-decisions.md (no new dependency); FD pointer notes at BR-IC-12, 25, 28, 31; L1 16/3/0 and invariants unchanged; no specification gap. Completion message presented (RV85); approved (RV86)
  - [ ] NFR Design: **SKIP** (IC-Q10 A; confirmed at NFR approval, RV86: M1's patterns, one attempt, a deadline, failure is `unavailable`)
  - [ ] Infrastructure Design: **SKIP** (IC-Q10 A; confirmed at NFR approval, RV86: U3 deploys nothing new)
  - [x] QA enrichment (RV86): TC-IC-001 to 012 refined in place, TC-IC-013 to 020 added (20 cases: 7 happy path, 13 negative); sources `construction/identity-control/functional-design/` and `nfr-requirements/` only; no ID renumbered; timing, deadline and failure-injection checks left in the design artifacts' verification columns (outside happy-path-negative); `enrichment-delta.md` git-ignored; no question
  - [x] Construction Design PR gate: **APPROVED** 2026-12-22T21:04:04Z (RV87-Q1 A; PR 82, merge `0404cee`)
  - [ ] Code Generation: Part 1 (plan) started RV87

### 🟡 OPERATIONS PHASE
- [ ] Operations: placeholder
