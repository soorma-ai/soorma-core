# Services and Orchestration: soorma-core M2

**Stage**: Application Design (comprehensive). Placement by AD-Q1 A (S5 for agent operations; S2
for human operations), AD-Q2 A (registering a human received on S2), AD-Q3 A (internal paths
in-process).

---

## 1. Deployables

| Service | Level, face | NFR profile source | M2 role |
|---|---|---|---|
| S1 `org-gateway` | Organization, control | ID §10 (M1) | Unchanged at its edge; a fourth **internal** operation, `registerHuman`, called only by S2 |
| S2 `control-gateway` | Environment, control | PF §10, ID §10 (M1); **OBS §10, MEM §10, EVAL §10** for M2's operations | Every M2 **human** operation; M1's `grantToHuman` and `registerAgent` extended |
| S3 `data-gateway` | Environment, data | PF §9, startup and periodic (M1) | **Unchanged** (NP-AC-10 kept) |
| S4 `event-ingest` | Environment, data | PF §9, per request (M1) | **Unchanged** |
| **S5 `plane-gateway`** (new) | Environment, data | **OBS §9, MEM §9, EVAL §9** | Every M2 **agent** operation: span submission (credential-only) and the envelope-bearing ones |

One S5 per environment, as S2 to S4 (`e-plane-gateway`, `e2-plane-gateway` on the local stack).
S5's NFR configuration is per operation class: *per export* (span submission), *per reflection
run* (the agent's trace read, proposals), *per recall* and *per memory write* (in the agent's
request path), *per run, trial, score, comparison* (Eval, never in a request path).

---

## 2. Operation Placement

**Authority paths**:
- **CO** (credential-only, PF §25): P1's presenter checks O1 to O4, with O3 through P5's
  revocation read; no envelope; no origin; P7 records the instance as actor, **when accepted**,
  in ingest's transaction: a refusal (the body bound, an unparseable body, the credential, the
  version, the environment, a delegation credential) or an availability failure records nothing
  (OBS @ v1.1 FR-008) *(run 2)*
- **AE** (agent, envelope): P1's presenter checks; P2's draft validation; P3's admission (O5 to
  O12, origin stamped, chain appended) and `evaluate` (`isHumanOnly` first, then containment
  through P11); the package's record rules; P7 records the agent with chain and origin
- **HC** (human, control): P1's human-credential checks; P3's `evaluateHuman` over the human's
  grants in E; the package's record rules; P7 records the human; no envelope (PF FR-001 v1.3)
- **IN** (internal): no principal, no surface, no attribution record (#28's work-around); in E
  only; a failure is *no answer*, which refuses

| # | Operation | Surface | Face | Authority path | Requires | Package | Requirements | Stories |
|---|---|---|---|---|---|---|---|---|
| 1 | `submitSpans` | S5 | data | **CO** | a valid agent credential | `trace` | M2-FR-02 *(run 2)*, 03, 11 to 13 | US-06, 07 |
| 2 | `readTraces` (agent) | S5 | data | AE | `trace:read` | `trace` | M2-FR-15 | US-09, 17 |
| 3 | `writeMemoryRecord` | S5 | data | AE | `memory:write` | `memory` | M2-FR-18, 19 | US-10 |
| 4 | `recall` | S5 | data | AE | `memory:read` | `memory` | M2-FR-20 | US-16 |
| 5 | `proposeCandidate` | S5 | data | AE | `memory:propose` (+ a reaching trace read, per citation) | `memory` | M2-FR-22, 23 | US-11 |
| 6 | `startRun` | S5 | data | AE | `eval:run` | `eval` | M2-FR-33 | US-21 |
| 7 | `bindTrial` | S5 | data | AE | `eval:run` | `eval` | M2-FR-33 | US-21 |
| 8 | `closeRun` | S5 | data | AE | `eval:run` | `eval` | M2-FR-33 | US-21 |
| 9 | `readEval` (agent) | S5 | data | AE | `eval:read`; `eval:reference-read` for references | `eval` | M2-FR-36 | US-22 |
| 10 | `submitScore` | S5 | data | AE | `eval:score`, and named by the evaluation | `eval` | M2-FR-34 | US-22 |
| 11 | `requestComparison` (agent) | S5 | data | AE | `eval:compare` | `eval` | M2-FR-35 | US-23 |
| 12 | `registerHuman` | S2 → S1 | control | HC, then S1's signed internal call | `human:manage` in E | `org-identity` (via S1) | M2-FR-06 to 09 | US-01 |
| 13 | `grantToHuman` *(M1, extended)* | S2 | control | HC + P4's `checkGrantCeiling` (family validity, IN) | `grant:human` | `registry` | M2-FR-05, 10 | US-03 |
| 14 | `registerAgent` *(M1, extended)* | S2 | control | HC + P3's `checkRegistration` (`isHumanOnly`) | `agent:register` | `registry`, `authority` | M2-FR-05 | US-05 |
| 15 | `setTraceSettings` | S2 | control | HC | `trace:configure` (human-only) | `trace` | M2-FR-14 | US-04 |
| 16 | `readTraceSettings` | S2 | control | HC | `trace:configure` *(U5 Functional Design, TC-Q1 A, RV135: `trace:configure` **or** `trace:read`, as OBS §8a `prd.md`:1211 and §10 :1517; `construction/trace-control/functional-design/business-rules.md` BR-TC-10)* | `trace` | M2-FR-13, 14 | US-04 |
| 17 | `readTraces` (human) | S2 | control | HC | `trace:read` | `trace` | M2-FR-15 | US-08 |
| 18 | `registerDomain` | S2 | control | HC | `memory:domain-manage` | `memory` | M2-FR-21 | US-02 |
| 19 | `readDomains` | S2 | control | HC | `memory:domain-manage` (all), or `memory:approve:{D}` (D only) | `memory` | M2-FR-21 | US-02 |
| 20 | `listCandidates` | S2 | control | HC | `memory:approve:{D}` | `memory` | M2-FR-24 | US-12 |
| 21 | `reviewCandidate` | S2 | control | HC | `memory:approve:{D}`; a trace read to see spans | `memory`, `trace` | M2-FR-24 | US-12 |
| 22 | `approveCandidate` | S2 | control | HC, then the seam | `memory:approve:{D}` | `memory`, seam | M2-FR-25, 26, 27 | US-13 |
| 23 | `rejectCandidate` | S2 | control | HC, then the seam | `memory:approve:{D}` | `memory`, seam | M2-FR-25, 27 | US-14 |
| 24 | `readApprovalHistory` | S2 | control | HC | `memory:approve:{D}` | `memory` | M2-FR-27 | US-15 |
| 25 | `recordEvalDomain` | S2 | control | HC (+ Memory's domain query, IN) | `eval:domain-manage` | `eval` | M2-FR-30 | US-18 |
| 26 | `createDataset` | S2 | control | HC | `eval:reference:{D}` | `eval` | M2-FR-31 | US-19 |
| 27 | `addItem` | S2 | control | HC (+ a reaching trace read per citation) | `eval:reference:{D}` | `eval`, `trace` | M2-FR-31 | US-19 |
| 28 | `setReference` | S2 | control | HC | `eval:reference:{D}` | `eval` | M2-FR-31 | US-19 |
| 29 | `freezeDataset` | S2 | control | HC | `eval:reference:{D}` | `eval` | M2-FR-31 | US-19 |
| 30 | `defineEvaluation` | S2 | control | HC | `eval:define` (human-only) | `eval` | M2-FR-32 | US-20 |
| 31 | `requestComparison` (human) | S2 | control | HC | `eval:compare` | `eval` | M2-FR-35 | US-23 |
| 32 | `readEval` (human) | S2 | control | HC | `eval:read`; `eval:reference-read` for references and rationales | `eval` | M2-FR-36 | US-24 |

**Counts**: S5, 11 operations (data); S2, 21 operations (control), 19 new and 2 M1 operations
extended; S1, 1 internal operation. Every operation is on exactly one face (I6). The two that
occur on both faces, the trace read and the comparison, are two operations: an agent's on S5 and
a human's on S2, each with its own authority path, as OBS FR-016 and FR-017 and EVAL FR-009 state.

**Internal paths** (IN; AD-Q3 A: in-process package calls on E's store, under a database role
granted exactly that access):

| Internal path | Caller (service) | Owner | Requirements |
|---|---|---|---|
| Pin and release spans | `memory` (S5 propose; S2 reject), `eval` (S2 addItem; S5 submitScore) | `trace` | M2-FR-16; OBS FR-013 |
| The grant-validity query, `memory:approve:{D}` | `registry` (S2 `grantToHuman`) | `memory` | M2-FR-28; MEM FR-026 |
| The ceiling answer, `eval:reference:{D}` | `registry` (S2 `grantToHuman`) | `eval` (asking `memory`) | M2-FR-37; EVAL FR-019 |
| Eval's domain query | `eval` (S2 `recordEvalDomain`) | `memory` | M2-FR-28; MEM FR-028 |
| Eval's trace read | `eval` (S5 `bindTrial`) | `trace` | M2-FR-17, 33; OBS FR-025 |
| Eval's read of promoted and approval records | `eval` (S2, S5 `requestComparison`) | `memory` | M2-FR-28, 35; MEM FR-028 |
| The grant-provenance read | `memory` (S2 approve, reject), `eval` (S2 addItem, setReference) | `registry` | M2-FR-27, 31; MEM FR-021; EVAL FR-003 |

---

## 3. Orchestration by Journey

| Journey (stories) | Flow |
|---|---|
| **G1 Set up** (US-01 to 05) | Admin → S2 `registerHuman` → S1 internal `registerHuman` (principal, enrollment material, organization-scoped record) → S2 records E's attribution; the human enrolls and signs in through S1 as in M1. Admin → S2 `registerDomain`; `grantToHuman` (P4 asks Memory or Eval, IN); `setTraceSettings`. Developer → S2 `registerAgent` (`isHumanOnly` first) |
| **G2 Capture** (US-06 to 08) | Working agent → S5 `submitSpans` (CO) → `trace.ingest` → P7 (instance). Developer → S2 `readTraces` |
| **G3 Reflect and propose** (US-09 to 11) | Reflecting agent → S5 `readTraces` (AE); `writeMemoryRecord` (citations: `trace.spanExists` and `reachesSpan`); `proposeCandidate` (`trace.pin` in the proposal's transaction) |
| **G4 Review and approve** (US-12 to 15) | SME → S2 `listCandidates`, `reviewCandidate` (spans under the SME's reach); `approveCandidate` → seam `settle` → `memory` transition, approval record (P4 `grantProvenance`), pins kept; `rejectCandidate` → pins released; `readApprovalHistory` |
| **G5 Recall** (US-16, 17) | Memory-using agent → S5 `recall` (reach, then `Ranker`) → approval records attached; S5 `readTraces` to resolve citations under its own read |
| **G6 Measure** (US-18 to 24) | Admin → S2 `recordEvalDomain` (Memory's domain query). SME → S2 `createDataset`, `addItem`, `setReference`, `freezeDataset`. Developer → S2 `defineEvaluation`. Runner → S5 `startRun`, `bindTrial` (`traceFactsForEval`), `closeRun`. Evaluator → S5 `readEval`, `submitScore`. Developer → S2 `requestComparison` (`promotedForEval`); `readEval` |
| **G7 Boundary** (US-25 to 28) | Every operation above keys on the presenting credential's E (O4) and refuses a caller-supplied scope; the internal paths take E from the record or request they serve |

---

## 4. Cross-Service Interactions

| From | To | What | Mechanism | Fails |
|---|---|---|---|---|
| S2 | S1 (organization level) | `registerHuman` (**new**); `principalExists`, `signInStatus`, verify keys (M1) | M1's signed internal listener (BR-OL-01, which M2 widens from three operations to four, the first that writes) | Unavailable (503), never a pass, as M1's calls |
| S5 | E's store | Every agent operation's records; P5's revocation read; P7 | Per-environment PostgreSQL (`hostssl`), S5's role | Fail closed (M2-NFR-12) |
| S2 | E's store | Every human operation's records; the internal paths | As M1, with the plane grants added to S2's role | Fail closed |
| S5, S2 | each other | **Nothing**: they share E's store, never call each other | — | — |

**S1's write on the internal listener** is new: M1's three internal operations read. A timed-out
`registerHuman` leaves the registrar not knowing whether the principal was created.

**Obligation, the Identity control-face unit (AD-A2 A)**: that unit's Functional Design states
how a retried `registerHuman` behaves (for example, an idempotency key on the internal call, or a
refusal naming the existing principal), consistent with enrollment material being returned once
(ID FR-002, FR-007), **before its Code Generation**. The obligation is registered in
`aidlc-state.md` and carried into the unit's definition at Units Generation.
