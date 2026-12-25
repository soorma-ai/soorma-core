# Application Design: soorma-core M2 Self-Learning Loop

**Stage**: Application Design (comprehensive)
**Plan**: `inception/working/application-design-plan.md` (AD-Q1 to AD-Q5: A)
**Base**: `inception/reverse-engineering/baseline.md` @ `f6a433d`; `inception/requirements/requirements.md`; `inception/user-stories/stories.md`

**Revised**: 2026-12-21 (run 2, re-opened by PRD re-intake run 2; OBS @ `prd-observability-v1.1`):
scoped per prd-intake.md Step 9.6 to what requirements.md run 2 and stories.md run 2 change; every
revised line is marked *(run 2)*
**Revised**: 2026-12-24 (run 3, re-opened by PRD re-intake run 3; OBS @ `prd-observability-v1.2`; RV101, and
AD-R3-Q1 B, RV102): scoped to what requirements.md run 3 and stories.md run 3 change (the identity rule,
GAP-TD-001), in `contract-design.md`, `component-methods.md`, this document, `components.md`, and the OBS
citations of `unit-of-work.md`; every revised line is marked *(run 3)*, citing OBS `prd.md` lines at the tag

This document consolidates the stage's artifacts:
- `components.md`: what each component is responsible for, check (a) and the *Out*-scope seams
- `component-methods.md`: signatures
- `services.md`: every operation's surface, face and authority path
- `component-dependency.md`: closures, CI checks, data flow
- `contract-design.md`: the wire contract `0.2.0` and span contract v1, for the Inception PR

---

## 1. The Design in Brief

- **Three plane packages**, one per plane (AD-Q5 A): `packages/trace`, `packages/memory`,
  `packages/eval`, with `trace` ← `memory` ← `eval` and no cycle. Memory's ranking interface
  (PostgreSQL full-text by default, RA-Q4 A) and the promotion-approval seam's single-actor default
  live in `packages/memory`; the seam's interface is `seams/promotion-approval`, type-only and
  unpublished (PI-Q1 B)
- **Agents on a new S5, humans on S2** (AD-Q1 A): S5 `plane-gateway` is the Gateway's data face for
  M2's 11 agent operations, span submission included; S2 gains 19 human operations and extends 2.
  S3 and S4 are unchanged; NP-AC-10 holds
- **Registering a human on S2, created at the organization level** (AD-Q2 A), through a fourth,
  writing operation on S1's signed internal listener
- **Internal paths in-process** (AD-Q3 A): pins, the grant-validity and domain queries, Eval's
  reads and the grant-provenance read are package calls on E's store under per-access database
  roles; a failure is *no answer*, which refuses
- **The perimeter extended, two M1 rules replaced** (RE-Q2 A): the accepted set matches family
  members by prefix and asks the declaring plane through P4's `FamilyValidity` interface; the
  human-only class is decided by shape (*check (a)*); migration `0005` widened by a new migration
- **The contracts' design is a document** (AD-Q4 A): `contract-design.md`, carried by the Inception
  PR; schemas in Code Generation; the tag after the last operation-adding unit (WP-Q1 A)

---

## 2. Check (a): Human-Only by Shape

`isHumanOnly(identifier)` (P3, beside `HUMAN_ONLY_PERMISSIONS`) is true for the flat human-only
permissions and for **every** `memory:approve:{D}` and `eval:reference:{D}`, whatever D is, reading
no store and asking no plane (MEM FR-025; EVAL FR-016; PF §8b). It applies on **registration**
(the standing set and the re-broadening declaration, before acceptance or validity), on
**sponsorship** (the same check), and on **the act** (P3's `evaluate`, before containment;
*done when* 6). A **grant** goes to a human only, so the grant asks **validity** instead (P4's
`FamilyValidity`). Full statement: `components.md`, §3.

## 3. S5's Closure

S5 links `contract`, `service-kit`, `config`, `perimeter`, `envelope`, `authority`,
`policy-decision`, `policy-decision-seam`, `registry`, `credentials`, `attribution`, `env-store`,
`jcs`, `trace`, `memory`, `eval` (and `seams/promotion-approval` through `memory`). It **never
links** `@soorma/org-identity`, `@soorma/identity-resolution`, `@soorma/agent-identity` or
`@soorma/abuse-bound`, checked in CI's image job as S2 to S4 are, with a no-migrations check.
`component-dependency.md`, §2.

## 4. Operation Placement (summary)

| Surface | Face | Authority paths | Operations |
|---|---|---|---|
| S5 `plane-gateway` (new) | data | CO (span submission), AE (the rest) | 11 |
| S2 `control-gateway` | control | HC | 21 (19 new, 2 M1 extended) |
| S1 `org-gateway` internal listener | internal | S2's signed call | 1 (`registerHuman`) |
| In-process (no surface) | — | IN | 7 internal paths |

Every operation's surface, face, authority path, required permission, package, requirements and
stories: `services.md`, §2.

---

## 5. Decisions This Stage Made

| Decision | Source |
|---|---|
| S5 `plane-gateway` for every M2 agent operation; S2 for every human one; S3, S4 unchanged | AD-Q1 A |
| Registering a human received on S2; created through S1's internal listener (a fourth, writing operation) | AD-Q2 A |
| Internal paths as in-process package calls on E's store; *no answer* refuses | AD-Q3 A |
| The contracts' design as `contract-design.md`; no `contract/` file in Inception | AD-Q4 A |
| One package per plane; the seam type-only under `seams/`; the default and the ranker in `packages/memory` | AD-Q5 A |
| `isHumanOnly` by shape on registration, sponsorship and the act; grants ask validity | Check (a); MEM FR-025, EVAL FR-016 |
| P4's `FamilyValidity` interface, implemented by the declaring planes | RE-Q2 A; ID FR-015 v1.1 |
| S5's forbid list (S4's four) and no-migrations check | AD-Q1 A; M1's pattern |
| The surface name `plane-gateway`, the path shapes, the five new error codes, the `soorma.` namespace, `0.2.0` required for M2's operations | **Working names**, finalized by the wire contract unit's Functional Design; any change comes back to the human (AD-A1 A) |
| `registerHuman` on S1's internal listener (BR-OL-01 widened to a write); its retry behaviour an **obligation** of the Identity control-face unit's Functional Design, before its Code Generation | AD-A2 A |
| A grant whose plane answers *no* refuses as `unknown_permission`; with no answer, `unavailable`; EVAL FR-019 followed literally (Memory's no answer makes Eval answer *no*) | AD-A3 A |
| S3's forbid list gains `@soorma/trace`, `@soorma/memory`, `@soorma/eval` | AD-A4 A |
| `memory:inspect` in `isHumanOnly`'s flat set now; still outside the accepted set (M2-FR-05) | RV14-Q1 A; MEM FR-025 |

---

## 6. Validation

### Every M2-FR has a home

| Requirement | Home |
|---|---|
| M2-FR-01 | `contract-design.md` §1 to §5; `contract/` in Code Generation |
| M2-FR-02 | `contract-design.md` §6 (with the bounds, continuation spans and the SDK's obligations *(run 2)*) |
| M2-FR-03 | S5 `submitSpans` (CO); P1; P7 (instance actor, when accepted *(run 2)*); `env-store` migration widening `0005` |
| M2-FR-04 | Every operation's authority path (`services.md` §2); P3; P7 |
| M2-FR-05 | P3 `isHumanOnly`; P4 `accept`, `FamilyValidity`; S2 `grantToHuman`, `registerAgent` |
| M2-FR-06 | S2 `registerHuman` → S1 internal; P10 `registerHuman` |
| M2-FR-07 | P10 `registerHuman` (enrollment material); M1's S1 sign-in path |
| M2-FR-08 | S2 `registerHuman` under `human:manage` in E (coverage: some environment) |
| M2-FR-09 | P10's organization-scoped record; P7 in E |
| M2-FR-10 | S2 `grantToHuman`; P4 `checkGrantCeiling` |
| M2-FR-11 | `trace.ingest` (class, stamping, reserved namespace; **the identity rule**: one item per identity, the first recorded wins, no recorded item rewritten, a repeat by the stamped logical agent with matching agent-asserted structure, how a spent identity is kept U4's, BR-TD-20 *(run 3; OBS @ v1.2 FR-001, `prd.md`:314; §7a *Item Identity*, :661 to :704)*) |
| M2-FR-12 | S5 `submitSpans` (the body bound first, M2-TECH-10; an unparseable body refused *(run 2)*); `trace.ingest` (per-item validation; *beyond bound*; one transaction with P7 *(run 2)*; the identity rule per item over the items sampling keeps, in submission order: *already recorded* or *duplicate*, the others spending no identity *(run 3; OBS @ v1.2 FR-008, `prd.md`:377; §7a, :679 to :685)*) |
| M2-FR-13 | `trace.ingest`, `trace.settings`; `SubmissionResult` |
| M2-FR-14 | S2 `setTraceSettings`, `readTraceSettings` |
| M2-FR-15 | S5 and S2 `readTraces`; `trace.readItems` |
| M2-FR-16 | `trace.pin`, `trace.release` |
| M2-FR-17 | `trace.reachesSpan`, `trace.traceFactsForEval`; environment keying |
| M2-FR-18 | `memory.write`; the record model |
| M2-FR-19 | `memory.write` citations; `trace.spanExists`, `trace.reachesSpan` |
| M2-FR-20 | S5 `recall`; `memory.recall`; `Ranker` |
| M2-FR-21 | S2 `registerDomain`, `readDomains`; `memory.registerDomain`, `readDomains` |
| M2-FR-22 | S5 `proposeCandidate`; `memory.propose`; `trace.pin` |
| M2-FR-23 | `memory`'s approval-state machine (propose, approve, reject) |
| M2-FR-24 | S2 `listCandidates`, `reviewCandidate` |
| M2-FR-25 | S2 `approveCandidate`, `rejectCandidate`; `seams/promotion-approval`; `memory.singleActorDefault` |
| M2-FR-26 | P3 `evaluate` / `evaluateHuman` on the approval act (`isHumanOnly`, containment) |
| M2-FR-27 | `memory`'s approval records; P4 `grantProvenance`; S2 `readApprovalHistory` |
| M2-FR-28 | `memory.domainActive`, `FamilyValidity`, `promotedForEval` |
| M2-FR-29 | `memory`'s environment keying; O4 on S5 and S2 |
| M2-FR-30 | S2 `recordEvalDomain`; `eval.recordDomain` |
| M2-FR-31 | S2 `createDataset`, `addItem`, `setReference`, `freezeDataset`; P4 `grantProvenance` |
| M2-FR-32 | S2 `defineEvaluation` |
| M2-FR-33 | S5 `startRun`, `bindTrial`, `closeRun`; `trace.traceFactsForEval` |
| M2-FR-34 | S5 `submitScore` |
| M2-FR-35 | S5 and S2 `requestComparison`; `ComparisonMethod` `default-v1`; `memory.promotedForEval` |
| M2-FR-36 | S5 and S2 `readEval`; `eval.read` |
| M2-FR-37 | `eval`'s `FamilyValidity`, record rules, internal reads, citations, pins |
| M2-FR-38 | `eval`'s environment keying; S2 as the human surface; no score computed |
| M2-FR-39 | Every surface reachable with raw calls (`contract-design.md`); the proofs in `e2e/` at Build and Test |

### Every story has operations

| Stories | Operations |
|---|---|
| US-01 to US-24 | Listed per operation in `services.md` §2 (the *Stories* column) |
| US-25 | Every Observability operation on S5 and S2: O4 and caller-scope refusal; `trace`'s environment keying |
| US-26 | Every Memory operation on S5 and S2, likewise |
| US-27 | Every Eval operation on S5 and S2, likewise |
| US-28 | Every surface in `contract-design.md`, reached with raw calls; the `0.1.0` client against `0.2.0`; span contract v1's bounds enforced at S5 and `trace.ingest` whatever the client does, and the floor (`contract-design.md` §6, §7) *(run 2)* |

---

## 7. Compliance at Application Design

### Security baseline (per rule)

| Rule | Outcome | Reason |
|---|---|---|
| SECURITY-01 | In transit: Compliant (S5 and S2 reach E's store over M1's `hostssl`; S2 → S1 over TLS 1.3). At rest: N/A for the milestone, carried | — |
| SECURITY-02 | N/A at this stage (no load balancer or API gateway product; Infrastructure Design); hosted clauses carried | — |
| SECURITY-03 | Compliant as designed: S5 uses `service-kit`'s structured logging, as S2 to S4; the centralized log service carried | — |
| SECURITY-04 | N/A | No HTML is served |
| SECURITY-05 | Compliant | Every operation validates against the contract's schema (`contract-design.md`); per-item span validation, with every member, the items per submission and the body bounded, an over-size or unparseable body refused (`contract-design.md` §6) *(run 2)*; the record rules (`invalid_request`) |
| SECURITY-06 | Compliant as designed | Per-access database roles for the internal paths (AD-Q3 A); S5's own role |
| SECURITY-07 | N/A at this stage (Infrastructure Design); hosted clauses carried | — |
| SECURITY-08 | Compliant | Deny by default on every operation (authority paths CO, AE, HC); object-level reach (`reachesSpan`, Memory's and Eval's reach); human-only and per-domain checks server-side |
| SECURITY-09 | Compliant as designed | M1's generic Problem responses on S5; no default credentials (S5's keys from configuration) |
| SECURITY-10 | Compliant | S5's dependencies are workspace packages already pinned; no new third-party dependency is designed (the ranker uses PostgreSQL) |
| SECURITY-11 | Compliant | Security logic in dedicated packages (P1, P3, P7, `isHumanOnly`); NP-AC-10 kept; misuse cases are *done when* 6 to 9; rate limiting on S5's edge at NFR Design, as M1's `throttle.ts` |
| SECURITY-12 | Compliant | No new credential type; the second human uses M1's authentication |
| SECURITY-13 | Compliant | Approval and reference provenance captured and immutable; every operation attributed; no recorded trace item rewritten, the first recorded winning, a later item under its identity never written (`contract-design.md` §3; `component-methods.md` `ingest`) *(run 3; OBS @ v1.2 §7a *Item Identity*, `prd.md`:663 to :666)* |
| SECURITY-14 | Monitoring for S5 and the new operations designed into NFR Design; alerting, integrity, retention carried | — |
| SECURITY-15 | Compliant | *No answer* refuses on every internal path; the seam fails closed; attribution fails closed |

**Security findings**: none blocking.

### Platform invariants (per invariant)

| Code | Outcome | Where |
|---|---|---|
| I1 Isolation | Compliant | Every package method takes E; internal paths take E from the record or request; S2 and S5 never call each other; the identity rule checked within E only, the same identifiers in another environment another identity *(run 3; OBS @ v1.2 FR-023, `prd.md`:512; §7a, :703)* |
| I2 Perimeter enforcement | Compliant | Every operation enforced on S5 or S2, independent of the SDK; span submission validated per item at ingest, its bounds enforced at S5 and ingest *(run 2)* |
| I3 Portable credential | Compliant | S5 identifies by the presented agent credential only (CO, AE) |
| I4 Attribution recoverable | Compliant | P7 on every operation with the right actor shape; one record per accepted span submission, none for a refused or failed one *(run 2)*, a submission of only repeats included; a repeat keeps the first submitter's stamps, so the recorded item's actor never changes *(run 3; OBS @ v1.2 FR-008, `prd.md`:377; §7a, :702; §9 *Failure Modes*, :1424)*; the organization-scoped record for registration |
| I5 Monotonic authority | Compliant | `isHumanOnly` by shape on every path; containment through P11; the seam never grants |
| I6 Two faces | Compliant | S5 data only, S2 control only; the two dual operations split into two |
| I7 Contract compatibility | Compliant | `0.1.0` stays accepted; span contract versioned with a window; its bounds published with the version, raising compatible while the floor holds, lowering breaking *(run 2)*; the span submission response's rejection reasons an open set, so *duplicate* and the *already recorded* count are compatible additions (`contract-design.md` §7) *(run 3; OBS @ v1.2 §7b *Compatibility Policy*, `prd.md`:1041)*; compatibility proof designed |
| I8 Packaging rule | Compliant | Only core assignments built; the seam's single-actor default only; *Out* absent with its attachment point named |
| I9 Mechanism, not instance | Compliant | Content opaque; ranking over content only for a presenter who reads every ranked record (MEM FR-032); no score computed; a repeat compares agent-asserted structure by name and role, never content or the platform's stamps *(run 3; OBS @ v1.2 §7a *Item Identity*, `prd.md`:667 to :674)* |
| I10 Runtime-later | Compliant | No managed-runtime dependency; trial binding by platform-stamped identifiers |
| I11 No technology selection | N/A in Construction by design | Technology is selected here and in the units |

**Invariant findings**: none blocking.

**PR checkpoint, QA test cases, tickets**: N/A at Application Design; they fire at the end of
Inception, in the order the execution plan records.
