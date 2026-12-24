# PRD Coverage Map

**Entry point**: slice brief
**Slice brief**: soorma-prd/backlog/m2-self-learning-loop.md @ `34fbc16325efb354800e2977ff214a82227521f2` (Status: Ready; re-intake run 3, 2026-12-24: the brief's revision note of 2026-12-24, commit `218779d`, PR #59, re-cites OBS to `prd-observability-v1.2`). Run 2 read it @ `64b1065a1c0127e0d6b1224c64cefde80d624a8c`; run 1 @ `57b1cf607c6c96589b6cc3d0b5de38053948dd4c` (Status: Ready, 2026-11-24, via soorma-prd PR #53). The pin is the last commit on soorma-prd `origin/main`
**Milestone**: M2, Self-learning loop (matches `aiprd-docs/build-sequence.md` on soorma-prd `origin/main`)
**Scope**: `soorma-core` column of *Repositories and sessions*
**Intake run**: 1 (2026-12-18T04:55:42Z). **Approved** by the user, PI-Q6 B (audit, 2026-12-18T05:07:17Z). **Run 2** (re-intake at `prd-observability-v1.1`, 2026-12-21, RV48): see *Re-Intake Run 2* at the end; **Approved** by the user, RV49-Q1 B, with RI2-Q1 A (audit, 2026-12-21T05:18:48Z) **Run 3** (re-intake at `prd-observability-v1.2`, 2026-12-24, RV99): see *Re-Intake Run 3* at the end; **Approved** by the user, RI3-Q3 B, with RI3-Q1 A (reason corrected RV100) and RI3-Q2 A (audit, 2026-12-24T23:00:35Z)

> The PRDs state the **target**. The slice brief decides only **delivery scope**.
> Where they appear to conflict, the PRD wins.

Every PRD-scoped ID below is qualified by its key (`MEM FR-030`). Issue and PR numbers are
soorma-prd's unless written otherwise.

## PRDs

| Key | PRD | Version | Built against | Commit | Kind | Status verified | Review PR |
|---|---|---|---|---|---|---|---|
| PF | `platform-foundations` | 1.4 | `prd-platform-foundations-v1.4` | `3bba87f5e7b390fe8795ca1909fb7e8e6b56e704` | plane (declared; matches the brief) | Approved, 2026-09-10, via soorma-prd PR #4 (header at the tag) | soorma-prd #4 (v1.0), #5 (v1.1), #19 (v1.2), #21 (v1.3), #46 (v1.4) |
| ID | `identity` | 1.1 | `prd-identity-v1.1` | `f16e179e54cc81cccd57cefec3ac10928f96fa7f` | plane (declared; matches) | Approved, 2026-10-26, via soorma-prd PR #21 | soorma-prd #21 (v1.0), #49 (v1.1) |
| OBS | `observability` | 1.2 (run 3; run 2: 1.1 @ `prd-observability-v1.1`, `f3bc2db7a8254ecefe2151bfef78a0cd69fe84d3`; run 1: 1.0 @ `prd-observability-v1.0`, `3bba87f5e7b390fe8795ca1909fb7e8e6b56e704`) | `prd-observability-v1.2` | `fbf7be3dd7936c62da9bd43a499807bdd5908607` (annotated tag, peeled) | plane (declared; matches) | Approved, 2026-11-22, via soorma-prd PR #46; amendment v1.1 via PR #55 (merged 2026-12-21T03:47:31Z); amendment v1.2 via PR #58 (merged 2026-12-24T21:22:55Z; sign-off row "Amendment to v1.2 (§23)", approved 2026-12-24T19:56:07Z) | soorma-prd #46 (v1.0), #55 (v1.1), #58 (v1.2) |
| MEM | `memory` | 1.1 | `prd-memory-v1.1` | `1758908ad5b45bd814d01162b8dd85efeea2eb7e` | plane (declared; matches) | Approved, 2026-11-24, via soorma-prd PR #49 | soorma-prd #49 (v1.0), #51 (v1.1) |
| EVAL | `eval` | 1.0 | `prd-eval-v1.0` | `1758908ad5b45bd814d01162b8dd85efeea2eb7e` | plane (declared; matches) | Approved, 2026-11-24, via soorma-prd PR #51 | soorma-prd #51 |

Each tag exists (`git tag -l`), the `**Version**:` at each tag matches the tag name, and the
`**Kind**:` at each tag matches the brief's *Draws on* Kind column. No kind is inferred.

## Cross-PRD Checks

| Check | Result | Decision |
|---|---|---|
| Upstream consistency: ID | **Differs**: ID v1.1's header declares PF @ `prd-platform-foundations-v1.3`; the brief draws on PF @ `prd-platform-foundations-v1.4` | PI-Q4 **A**: proceed against the brief's tags; the difference is accepted (audit, 2026-12-18T05:07:17Z). See the correction note below |
| Upstream consistency: OBS | PF @ v1.4: consistent. **Differs**: ID @ `prd-identity-v1.0` declared; the brief draws on ID @ `prd-identity-v1.1` | PI-Q5 **A**: proceed against the brief's tags; the difference is accepted (audit, 2026-12-18T05:07:17Z) |
| Upstream consistency: MEM | PF @ v1.4, ID @ v1.1: consistent. **Differs (run 2)**: OBS @ `prd-observability-v1.0` declared; the brief draws on OBS @ `prd-observability-v1.1` | **RI2-Q1 A**: proceed against the brief's tags; the difference is accepted (audit 2026-12-21T05:18:48Z). OBS v1.1 §22 *Unchanged*: MEM v1.1 and EVAL v1.0 "rely on nothing this amendment changes"; checked at the tags: MEM cites none of OBS FR-004 to FR-008, FR-011, FR-024, §7a *Span Semantics* or §7b. It cites OBS §9 once (MEM @ `prd-memory-v1.1` prd.md, #31 reading 1: "Observability's ingest was off the request path"); v1.1 §9 keeps ingest off the request path and calls a reading-1 outage an availability failure, which is consistent **Run 3**: OBS @ `prd-observability-v1.0` declared, the brief draws on `prd-observability-v1.2`: **RI3-Q1 A** (RV100): accepted. **(corrected RV100)**: of OBS's 27 FR blocks, v1.2 changes nine (FR-001, 004, 008, 011, 012, 014, 015, 023, 024). MEM v1.1 cites three of them: FR-014 (MEM `prd.md`:153, pins kept past the window; :393, an unproposed record's spans follow the window), FR-015 (:788, structure kept after content removal) and FR-023 (:128, isolation). Each changed only by an inserted sentence about identities, with its traceability line: FR-014 (OBS v1.2 `prd.md`:431) an expired item's identity stays spent; FR-015 (:440) a whole-removed identity stays bound to its removal record; FR-023 (:512) spent identities key on environment. No sentence MEM relies on changed; the rest it cites (FR-013, 016, 017, 022) is unchanged. Run 3 had said every cited FR was byte-identical, having compared only FR-003, 005, 013, 016, 017, 022 and 025. v1.2's spent identities make an expired or removed span resolve to nothing, as MEM's "exists in E" check already reads it; OBS §23 *Unchanged*: MEM "is not edited" |
| Upstream consistency: EVAL | PF @ v1.4, ID @ v1.1, MEM @ v1.1: consistent. **Differs (run 2)**: OBS @ `prd-observability-v1.0` declared; the brief draws on OBS @ `prd-observability-v1.1` | **RI2-Q1 A**: proceed against the brief's tags; the difference is accepted (audit 2026-12-21T05:18:48Z). EVAL cites OBS FR-005 for a trial's parenting on the runner's context (EVAL @ `prd-eval-v1.0` prd.md, *PF — the trace-context field* row); v1.1 changes FR-005 only for a batch's links beyond the bound, which a trial's binding is not. EVAL also cites OBS FR-007, for the runner's and B's spans being ingested "under its own rules" (§1 Trace 1 step 6; §8a *Present a task, with trace context*): v1.1 adds the bounds to those rules, which EVAL defers to. Its other OBS citations (FR-003, FR-013, FR-022, FR-025) are unchanged at v1.1 **Run 3**: as MEM, **RI3-Q1 A** (RV100). **(corrected RV100)**: EVAL v1.0 cites one of v1.2's nine changed FRs, FR-015 (EVAL `prd.md`:211, :514, :754, :941: content removal keeps structure and never reaches an item's input or reference), changed only by the inserted sentence that a whole-removed identity stays bound to its removal record (OBS v1.2 `prd.md`:440). No sentence EVAL relies on changed; the rest it cites (FR-002, 003, 005, 007, 013, 016, 017, 022, 025) is unchanged. Run 3 had said every cited FR was byte-identical; OBS §23 *Q6's check*: a discarded run's citations are "immaterial to this plane" under spent identities; EVAL "is not edited" |
| Upstream consistency: PF | None declared | — |
| Newer approved tag than the brief cites | None (run 3, after `git fetch --tags`). Newest per PRD: PF v1.4, ID v1.1, OBS v1.2, MEM v1.1, EVAL v1.0 | — |
| Milestone against `build-sequence.md` | Matches: *M2 — Self-learning loop (Ready)*, its *Draws on* names the same five tags (run 3: OBS at `prd-observability-v1.2`, soorma-prd `origin/main` `34fbc16325efb354800e2977ff214a82227521f2`, `build-sequence.md`:79 to :81) | — |

**Correction note (2026-12-18), to PI-Q4's rationale.** PI-Q4's recommendation said "nothing
ID specifies rests on" PF v1.4's changes. That is too broad: v1.4 rewords O9, and ID's
grant-less self-service bears on O9. Read at the tags:
- PF @ `prd-platform-foundations-v1.3` §8b O9: "an operation with no matching grant is refused,
  not permitted"
- PF @ `prd-platform-foundations-v1.4` §8b O9: "an operation whose required authority is a
  grant, with no matching grant, is refused, not permitted. A credential-only operation's
  required authority is the credential it presents, met by O1–O4" (PF §25: "Read literally,
  v1.3's O9 refused this PRD's own renewal, whose required authority names no grant")
- ID @ `prd-identity-v1.1` §8b *Human credentials at the perimeter*: O9 and O10 apply to an
  environment credential and an organization sign-in. ID FR-011: "Without a grant, a human may
  authenticate, renew, end their own sign-in or environment credential, and change their own
  material". ID §8a gives those operations the required authority **Self** (the *Renew or end
  one's own sign-in* and *Renew or end one's own environment credential* rows)

How v1.4's O9 bears on it: a *Self* operation's required authority is not a grant, so v1.4's
deny-by-default grant requirement does not apply to it, and O8 ("deny unless sufficient")
still refuses it unless the presenter is the credential's or material's own human. Read
literally, v1.3's O9 refused ID FR-011's self-service, as PF §25 notes for PF's own renewal;
v1.4's wording admits it. **Nothing ID specifies depends on v1.3's O9 wording**: ID FR-011 is
consistent with v1.4 and in tension with v1.3's literal text. ID's other human operations
require a grant (`grant:human`, `human:manage`, coverage), and O9 applies to them unchanged. The
answer to PI-Q4 (A) stands. M2 adds no self-service operation; the second human's enrollment and
sign-in use M1's path (ID FR-007, FR-011).

## Slice Scope for This Repository

| | |
|---|---|
| **Builds** | Everything server-side in *Scope*. **Observability**: span ingest at the Gateway, the trace record with its class and stamped identifiers, the sampling and capture settings with their configuration, pins, the human's and the agent's reads, Eval's internal read. **Memory**: the record and both write paths, agent writes with citations, propose with pins, knowledge domains, review, approve and reject through the seam's single-actor default, approval records with grant provenance, recall, the grant-validity and domain queries. **Eval**: domain records, datasets, items and references, evaluations, offline runs and trials, scores, comparisons under method v1, reads, internal reads, the answer to ID's ceiling check. **Identity**: a second human's registration; the ceiling check asking the declaring plane. **PF**: the credential-only class, and O1 to O12 and attribution recording at every new operation (quoted from the brief) |
| **Requirements** | Every In row of the brief's *Scope*, except the client halves `soorma-sdk` builds. PF FR-001 and §8b O9, O12 (PF §25); PF FR-020, FR-021, FR-025 (recording); PF FR-016, FR-018. ID FR-002, FR-007 at registration, FR-014 and FR-018 as they reach registration (ID §8a *Register a human*); ID FR-015 as amended (ID §22). OBS FR-001 to FR-011, FR-013, FR-016 and FR-017 under `trace:read`, FR-018 for capture and sampling, FR-022, FR-023, FR-025; OBS FR-024 and FR-026 on the server's side only (they are the SDK's). MEM FR-001 to FR-003 (agent and environment scope), FR-005, FR-006, FR-008, FR-010 to FR-012, FR-014, FR-015 (register and read), FR-016 (propose, approve, reject), FR-017, FR-018, FR-021, FR-022, FR-024 to FR-028, FR-030, FR-032; MEM FR-029 is the SDK's. EVAL FR-001 (record), FR-002 to FR-005, FR-006 and FR-007 (offline), FR-008 to FR-010, FR-013, FR-014, FR-016 to FR-023, FR-025, FR-027; EVAL FR-011 adds nothing; EVAL FR-024 is the SDK's |
| **Owns** | The wire contract, at a new contract version adding M2's operations (a `+core.N` revision may change only text, `contract/conventions/versioning.md`); span contract v1 (OBS FR-004, §7b), because ingest validates against it (OBS FR-008) |
| **Consumes** | Nothing (the brief's cell is "—"). No consumed contract waits on another session |
| **Proves** | *Done when* 1 to 9, **with raw calls and no SDK** (PF FR-023: identical enforcement for a tenant who never links the SDK) |
| **Unit shapes** | **Confirmed by the user, PI-Q3 B** (audit, 2026-12-18T05:07:17Z): the reading below, **except that the PF part is cross-cutting work inside each face unit**, not a plane face of its own: O1 to O12 and attribution recording are applied at each new operation, and the credential-only class goes with span ingest (the Observability data face). The reading as first written: **Plane face**, from *Builds*: Observability data face (span ingest; the agent's read; Eval's internal read), Observability control face (settings and their configuration; the human's read; pins); Memory data face (writes with citations; recall; propose with pins; Eval's internal read and domain query); Memory control face (domains; list and review; approve and reject through the seam; approval records; the grant-validity query); Eval data face (offline runs, trials, scores, comparisons); Eval control face (domain records; datasets, items and references; evaluations; the answer to ID's ceiling check); Identity control face ("a second human's registration; the ceiling check asking the declaring plane"); PF ("the credential-only class, and O1 to O12 and attribution recording at every new operation"). **Contract**, from *Owns*: "the wire contract, at a new contract version"; "span contract v1". **Harness**: none (the SDK is `soorma-sdk`'s). **Ordinary**: none |

**In scope for this repository** (the brief's *In* tables; each requirement built as its PRD
states it) and **Out of scope** (absent, not simplified):

| In scope for this repository | Out of scope (absent, not simplified) |
|---|---|
| PF FR-001; §8b O9, O12 (PF §25): the credential-only class, span submission in it | PF FR-004 transition machinery; FR-008 rotation and retirement; FR-011; FR-013; FR-019; FR-024 (Portal); FR-025 read surface; everything commercial (PF §12) |
| PF FR-020, FR-021, FR-025 (recording) at every operation M2 adds | |
| PF FR-016, FR-018: standing sets and grants holding the new planes' permissions | |
| ID FR-002; FR-007 at registration; FR-014, FR-018 as they reach registration | ID FR-003, FR-005, FR-012, FR-016, FR-017; FR-019 to FR-021, FR-028 (delegation); FR-024 to FR-027 (external types), FR-029 |
| ID FR-015 as amended (ID §22): the ceiling asks the declaring plane, Memory for `memory:approve:{D}`, Eval for `eval:reference:{D}` | |
| OBS FR-001 to FR-011; FR-013; FR-016, FR-017 under `trace:read`; FR-018 for capture and sampling; FR-022, FR-023, FR-025; FR-024, FR-026 | OBS FR-012 (derived traces); FR-014 and FR-018 for the window; FR-015; `trace:read-sponsored`; FR-020; FR-021; FR-027 |
| MEM FR-001 to FR-003 (agent and environment scope), FR-005, FR-006, FR-008, FR-010 to FR-012, FR-014, FR-015 (register and read), FR-016 (propose, approve, reject), FR-017, FR-018, FR-021, FR-022, FR-024 to FR-030, FR-032 | MEM FR-004 (sessions); FR-007, FR-013; FR-009; FR-015 retirement; FR-019, FR-020; FR-023; FR-031 |
| EVAL FR-001 (record), FR-002 to FR-005, FR-006 and FR-007 offline, FR-008 to FR-010, FR-013, FR-014, FR-016 to FR-025, FR-027 | EVAL FR-001 retirement; FR-012 and the online halves of FR-006, FR-007; FR-015; FR-026 |

A plane's permission declarations are In only for the operations M2 builds (brief, *How the
cut is drawn*). So `trace:read-sponsored`, `trace:remove`, `credential-health:read`,
`memory:remove`, `memory:inspect` and `eval:remove` are absent from M2's accepted set;
declaring one later widens it, which `contract/conventions/pre-release.md` statement 4 allows.

| Decide at intake | Decided in |
|---|---|
| MEM FR-030: publish the promotion-approval seam's interface and its configuration selection now, or shape the code at the seam line with only the built-in single-actor default, as M1 did for PF FR-026 (M1-FR-13)? Either way each approval record carries *Decided by* (MEM FR-021) | **PI-Q1 B** (the user, audit 2026-12-18T05:07:17Z): shape the code at the seam line, as M1 did for PF FR-026 (M1-FR-13). The seam's interface is defined in this repository as a type-only package beside `seams/policy-decision` and `seams/identity-resolution`, marked not published; every approve and reject act goes through it after authorization; only the built-in single-actor default ships; no configuration selection; *Decided by* names the default with a stable identifier. MEM §12's containment stays in core. Carried into `requirements.md` at Requirements Analysis |

**Order**: `soorma-core` runs first, at least through the design of both contracts;
`soorma-sdk`'s Inception can run once the contracts' design is published, and its Construction
pins the tag published once Code Generation produces the schemas (brief, *Order and the shared
contract*). A contract insufficiency the SDK finds is raised against this initiative (precedent:
soorma-core #34, GAP-CAC-001).

**Rules for this slice** (brief): out of scope means absent, not simplified; no stand-ins that
look like product: the demonstration's agents (Agent A, the reflecting agent, Agent B, the
runner and the evaluator) are tenant code in this repository's tests, never shipped.

## Stage Coverage

| Inception Stage | Coverage | Source | Still Needed |
|---|---|---|---|
| Requirements Analysis | **Partial** | The brief's *In* and *Out* tables; OBS §5, MEM §5, EVAL §5, ID FR-002, FR-015, PF §25; each PRD's §9 and §10 NFR profiles | The M2 requirements document, tracing each In requirement; the technology decisions below (*Handed to AI-DLC*, *Build-Time Questions*); FR-030's record; extension opt-ins (soorma platform invariants are offered: every PRD is kind `plane`); the delta from M1's requirements that M2 extends (M1-FR-01, -13, -15 and others); M2's NFR numbers are left to NFR Requirements per unit |
| User Stories | **Partial** | OBS §1 Trace 1, MEM §1 Trace 1, EVAL §1 Trace 1 (step-by-step scenarios for *done when* 1 to 9); principals in OBS §3, MEM §3, EVAL §3 | Whether to run, and at what depth (M1 ran minimal). Personas are fixed by the PRDs (H, S, Agent A, R, B, the runner and evaluator); no persona is to be invented |
| Application Design | **Partial** | Operations per face: OBS §8a, §9, §10; MEM §8a, §9, §10; EVAL §8a, §9, §10. Records: each §7a. The seam: MEM §12 *Seam: Promotion Approval*, with its containment table | Where each plane's operations live in `soorma-core` (services, packages, seams), the components and their methods, the wire contract's and span contract v1's design. Built on the as-built context from Reverse Engineering |
| Units Generation | **Partial** | The brief's *Builds* and *Owns* (unit shapes, PI-Q3); each PRD's face statements and §9, §10 NFR profiles | Unit boundaries, dependencies and sequencing; the divergence assessment's migration sequence (Step 6, after Reverse Engineering) |

No stage is **Satisfied**: the PRDs fix behaviour, never where it lives in this codebase or how
it is built. Workflow Planning always runs and is not a PRD stage.

## L1 Domain Sources

Read each at its PRD's *Built against* tag. Registered only where they bear on this
repository's scope.

| Source | Content | Applies To |
|---|---|---|
| PF §7a; PF §7b; PF §8a; PF §8b (O1 to O12, the human-only class); PF §6; PF FR-025; PF §25 | M1's records (envelope, registration, credentials, grants, attribution records) as M2 extends them; the credential-only class | Every new operation's perimeter and attribution; span submission |
| ID §7a (Human Principal, Human Authentication Material, Human Environment Credential); ID FR-002, FR-007; ID FR-015 with §18 (*Plane-declared parameterised family*); ID §8a *Register a human*, grant row; ID §22 | The second human's registration; family-member validity; the ceiling check asking the declaring plane | Identity control face |
| OBS §6; OBS §7a (Trace Item, Citation Pin, Capture Setting, the Structure/Content Line, Sampling Setting, Attribution References, Span Semantics §1 to §5, §1's continuation row at v1.1); OBS §7b (with *Submission Bounds*, v1.1); OBS §8a; OBS §17; OBS §22 (run 2); OBS §7a *Item Identity* and OBS §23 (run 3, v1.2) | The trace record and its identity; asserted/observed class; stamped identifiers; settings; pins; span contract v1 | Observability faces; span contract v1 |
| MEM §6 (with *What a Record's Scope Bounds*); MEM §7a (Memory Record, State transitions, Citation, Approval Record, Knowledge Domain, Pin); MEM §7b; MEM §8a; MEM §12 *Seam: Promotion Approval* and its containment table; MEM §17 | Records, scope, the approval-state machine, citations, approval records, domains, pins, the seam | Memory faces |
| EVAL §6; EVAL §7a (Domain Record, Dataset, Item, Evaluation, Run, Trial, Score, Comparison, Pin); EVAL §7b; EVAL §8a; EVAL §17 | Ground truth, runs, trials, scores, comparisons, Eval's pins | Eval faces |

Records absent from M2 are not registered as applicable: OBS Retention Window, Removal, Derived
Health; MEM sessions (FR-004). Each applies when its operations come into scope.

## Decisions Inherited (DO NOT re-derive)

| Decision | Source | Why it must not be re-derived |
|---|---|---|
| Traces are the record of experience; the episodic tier stays as a store and the promotion source | MEM FR-001, FR-012; MEM OQ-2 A; OBS FR-001 | The human's direction, settled by MEM; the loop's shape |
| Span submission is credential-only: no envelope, no origin, O9's grant requirement and O12 not applied, attributed with the instance as actor | PF FR-001, §8b O9, O12 (PF §25); OBS FR-007 | PF v1.4; M1's work-around for soorma-prd #27 is now the specification |
| Class `asserted`/`observed` and the stamped identifiers are set by the platform in a reserved namespace; an item setting a reserved attribute is rejected; validation per item | OBS FR-002, FR-003, FR-008 | The trust boundary: the harness is not enforcement (I2) |
| Sampling: a deterministic rule over the trace identifier, default every trace, enforced at ingest; capture: keep content (default) or drop content, enforced at ingest; settings returned only on accepted submissions | OBS FR-009 to FR-011 | Contract-visible (I7); a refusal discloses nothing |
| Provenance from the credential's principal type; Rule 1 | MEM FR-002 | A record rule after O8; PF needs no agent-only class |
| A promoted record becomes environment-scoped, at the tier the approver states | MEM FR-018; MEM P2-OQ-1 A | Isolation and scope decided by MEM |
| Approval is human-only and per domain, `memory:approve:{D}`; a member is valid while D is registered and active, asked of Memory by ID's ceiling | MEM FR-025, FR-026; ID FR-015 (ID §22) | Done when 6 and 7 |
| The approval is the review: no redaction or second review step | MEM FR-017; NT-2 | MEM P3-OQ-3 A |
| One citation rule for Memory and Eval: accepted only under a trace read reaching each span, one answer for absent and unreadable; Memory and Eval grant no second path | OBS FR-022; MEM FR-010, FR-011; EVAL FR-014, FR-020 | Anti-laundering (I4) |
| No candidate without its pins; approval atomic with tier, scope, record and pins | MEM FR-012, FR-014, FR-016 | Provenance must not dangle |
| Grant provenance captured at the act, never resolved later; self-grant shown | MEM FR-021; EVAL FR-003 | OB-17 |
| What the promotion-approval seam may never decide | MEM §12, *Seam containment* | Containment is core, behind no seam, whatever PI-Q1 decides |
| The platform judges nothing; scores only from named evaluators, once per trial, immutable; comparison method default v1 (paired t-interval at a tenant-set confidence) computed server-side, deterministic | EVAL FR-008 to FR-010, FR-027 | What *improved* means is set in core (soorma-prd PR #51) |
| An offline trial is rooted in a span the binding instance submitted | EVAL FR-007 | The human's decision at Eval P4 |
| Every record keys on the presenting credential's environment; a caller-supplied scope beside the envelope or credential is refused | OBS FR-023; MEM FR-027; EVAL FR-022 | Done when 8 and 9 |
| Core expires no memory record | MEM FR-024 | A guarantee in every contract version, pre-release included |
| Recall ranking order is outside the compatibility guarantee; governance filters precede ranking | MEM FR-008 | Contract-visible |

## Handed to AI-DLC

| Item | Source | Constraint the answer must satisfy | Decided in |
|---|---|---|---|
| Technology selection: stores, index, embedding model, retrieval technique, collector, statistics library | I11; OBS §2 *What This Is Not*; MEM §2; EVAL §2 | Excluded from PRDs by design | Per unit |
| The OpenTelemetry GenAI and messaging conventions version span contract v1 pins | OBS FR-004; §11 *From M1 to v1*; §14 | M1's names, kinds, attributes and parenting kept unless the pinned conventions rename them, each rename listed as breaking (OBS FR-026); moving the pin is breaking if it renames or removes a role's attribute (OBS §7b) | Span contract v1's unit |
| **Span contract v1's bound values (run 2)**: the item bound, every member bound (each value, each repeated member's count) and the body bound | OBS @ v1.1 §7b *Submission Bounds*, *Versioning*; §22 Q4 A, Q13 A | Published with the span contract version; **the floor**: the body bound admits any single maximum-size well-formed item (every member at its bound, defined members only); each member bound admits one of each member a kind requires or names; group bounds admit any submission within the item bound; raising compatible while the floor holds, lowering breaking | Span contract v1's unit (U2), NFR Requirements (SC-NFR-Q1, redrafted) |
| **The body check's order against the credential check (run 2)** | OBS @ v1.1 FR-008; §9 *Failure Modes*; §22 Q3 A | Either order records nothing; the wire contract's check order already puts body size first (`contract/conventions/errors.md`, *Check order*, step 1) | Recorded at Requirements Analysis run 2 as M2-TECH-10 (body size first, as the wire contract's check order); built at the Observability data face (U4) |
| Span contract v1's transition window | OBS §14; §11 (CF-32) | Ingest accepts the current and the previous version through a **published** window | Span contract v1's unit, NFR Requirements |
| The sampling rule's mapping from a setting to a keep/drop decision | OBS FR-009; §14 | Deterministic over the trace identifier; the same rule in the SDK and at ingest; a change to the mapping is breaking | Span contract v1's unit |
| Span ingest's acknowledgement time | OBS §9 *NFR Profile*, per export | Within the SDK's export cycle; never in a request path | Observability data face, NFR Requirements |
| The interval within which ingest picks up a settings change | OBS §10 *NFR Profile* | Bounded; read-your-writes for the human setting it | Observability control face, NFR Requirements |
| Interactive budgets for human reads and review (traces, candidates, ground truth, results) | OBS §10; MEM §10; EVAL §10 | Interactive: a person waits | Each control face, NFR Requirements |
| Recall's per-call budget; the write budget | MEM §9 *NFR Profile* | Recall interactive and in the request path, the platform's share budgeted apart from ranking; the write budget below recall's | Memory data face, NFR Requirements |
| The intervals in which other readers see a write, and approval, rejection and deprecation reach recall | MEM FR-006, FR-016; §9, §10 | Bounded; read-your-writes for the writing instance and the acting human | Memory faces, NFR Requirements |
| The recall ranking technique and record representation | MEM FR-001, FR-008, FR-032 | Ranked by relevance; governance filters first; content processed only to rank for a presenter who may read every record ranked | Memory data face |
| Eval's budgets: per run, trial and score; per comparison; a trial becomes *present* within a bounded interval of ingest | EVAL §9 *NFR Profile* | Not request-path; comparison bounded by the runs' size | Eval data face, NFR Requirements |
| Paging | OBS §10; MEM §10; EVAL §10 | Shape only: a selection larger than one response is paged | Each control face |
| The wire contract's version for M2 | Brief, *Repositories and sessions*, *Owns*; `contract/conventions/versioning.md` | A new contract version, not a `+core.N` revision; pre-release `0.y.z` rules | Requirements Analysis; the wire contract's unit |

The SDK-side bounds (OBS FR-024 buffer; MEM FR-029 recall repeat; EVAL §11 score repeat) are
`soorma-sdk`'s, recorded here as context.

## Deferred Questions Imported

| ID | Question | Deferred To |
|---|---|---|
| — | None. Every question in each PRD's `framing/open-questions.md` and `plane-analysis/open-questions.md`, read at its tag, is `Answered`; none is `Deferred` to engineering AI-DLC and none is `Awaiting Answer`. Their *Deferred to* fields name later layers of the same PRD run or other PRDs, all since resolved in those PRDs | — |

## Open Risks (owned elsewhere — context, not AI-DLC's to resolve)

| ID | Risk | Class | Owner | If the build touches it |
|---|---|---|---|---|
| PF R-1 | Access Policy's model may not satisfy L1 for hierarchical or wildcard permissions | Substantive | Access Policy PRD | M2's permissions are flat and opaque; untouched |
| PF R-3 | Registry & Schema may not express the envelope's compatibility policy | Substantive | Registry & Schema PRD | M2 adds operations; the envelope is unchanged |
| OBS R-2; MEM R-2; EVAL R-2 (soorma-prd #31) | Whether the attribution store is the data face's availability floor | Substantive | PF | Carried (C-1): M1's fail-closed work-around extends; every PRD holds under either reading |
| OBS R-10 (run 2; OBS @ v1.1) | Refusal attribution: OBS FR-008 v1.1 reads PF FR-025's *operation* as one performed, so a refused submission produces no attribution record; PF is silent | Substantive | PF | Built as OBS v1.1 states (U4): no attribution record for a refused span submission; if PF reads FR-025 the other way, OBS follows by amendment and re-intake picks it up |
| OBS R-11 (run 3; OBS @ v1.2, `prd.md`:2279) | Pre-emption of a span identifier: under first-recorded-wins, an instance handed another's span identifier (from a trace context or a link) can record first; the owner's item is rejected *duplicate*, and the platform records no collision | Substantive | This PRD (OBS); accepted in OBS, a collision record held out of core (§12) | Built as OBS v1.2 states (U4): first recorded wins, the pre-empting instance's stamp kept; no collision record. Memory decides what a candidate may rest on (NT-1), unchanged at MEM v1.1 |
| OBS R-3; MEM R-3; EVAL R-1 (soorma-prd #28) | Whether internal paths are attributed | Substantive | PF | Carried (C-2): M1's no-record work-around extends |
| OBS R-6 | Event's OB-21 (derived traces) | Execution | Event PRD | Not touched: OBS FR-012 is Out; M2 relies on emitted spans |
| MEM R-6; ID R-9, R-11 | Access Policy's obligations (OB-35, OB-16) | Execution; Substantive | Access Policy PRD | Not touched: no richer permission model in M2 |
| EVAL R-5 | Governed ground truth organised, not enforced (OB-40) | Substantive | A future `soorma-cloud` PRD | Out (EVAL FR-026); one human per domain |
| EVAL R-10 | Eval's *inert, never revives* rests on MEM M-8 | Execution | `memory` | The build keeps M-8: a domain name is registered only if never registered before in E (MEM FR-015) |
| MEM R-4; EVAL R-3 | Build notes: accept `memory:approve:{D}` and `eval:reference:{D}`; ID's ceiling asks the declaring plane | Execution | **`soorma-core` builds: this initiative** | In scope (ID FR-015 row); not a risk owned elsewhere |

**Discharged by a PRD this slice draws on**: PF R-2 (ID v1.0 FR-004); ID R-8 (MEM FR-021, EVAL
FR-003); ID R-10 (PF v1.3 tagged); OBS R-1 (PF v1.4 §25 tagged); OBS R-4 (MEM §1 Trace 2); OBS
R-5 (EVAL §1 Trace 2); MEM R-1 (ID v1.1 §22 tagged); MEM R-5 (EVAL §1 Trace 2); EVAL R-4 (MEM
v1.1 §22 tagged). **Accepted or mitigated in their PRDs** (context): PF R-4, R-5, R-7
accepted and R-6 mitigated (PF FR-027 bounds bootstrap attempts); ID R-1 to R-4, R-6,
R-7 accepted and R-5 mitigated; MEM R-9, R-10 accepted; EVAL R-6 to R-8 accepted; OBS R-7, MEM
R-7 and EVAL R-9 mitigated (single ownership); OBS R-8, R-9 recorded as tooling notes; MEM R-8
made (the brief's re-citation).

## From PR Review (not in the PRD body)

Read with `gh pr view {n} --json body,comments,reviews` and `gh api .../pulls/{n}/comments`.
No PR has an inline review comment; only #4 has a review (gnulib, COMMENTED: "looks good").
Conversation comments: none on any of the eight (run 2 adds #55).

| PR | PRDs | Point | Effect |
|---|---|---|---|
| soorma-prd #4 | PF v1.0 | §12's core assignments are irreversible; technology selection and fresh-build versus retrofit belong to AI-DLC | None beyond the PRD |
| soorma-prd #5 | PF v1.1 | Licence statements only. "The seams are where the licence protects you least": a seam interface is by design a stable contract | Context for PI-Q1 (FR-030): publishing the promotion-approval seam makes a stable contract |
| soorma-prd #19 | PF v1.2 | Re-broadening and grantable set (M1's gaps) | None for M2 |
| soorma-prd #21 | ID v1.0, PF v1.3 | M1's identity scope | None for M2 |
| soorma-prd #46 | OBS v1.0, PF v1.4 | PF v1.4 answers the bootstrap and renewal envelope question for #27 (M1 GAP-INT-008): M1's work-around is now the specification. The M1 brief stays at PF v1.3 | M1 GAP-INT-008 needs no code change; its row in M1's register still reads Open (see *Carried from M1*) |
| soorma-prd #49 | MEM v1.0, ID v1.1 | The seam settles an authorized act or leaves it unsettled, and decides no authority; R-4 is a build note for `soorma-core` | Containment is core whatever PI-Q1 decides; R-4 is in scope |
| soorma-prd #55 (run 2) | OBS v1.1 | No review and no comment on the PR (`gh pr view 55 --json reviews,comments`: both empty; `gh api .../pulls/55/comments`: 0). The reasoning is in OBS §22 and the step-8 comment on #54 (2026-12-21T04:19:00Z) | None beyond the PRD |
| soorma-prd #51 | EVAL v1.0, MEM v1.1 | FR-009 and FR-010: what *improved* means is set in core; R-3 is a build note for `soorma-core` | Method v1 is built as stated; R-3 is in scope |

## Carried from M1

`aidlc-docs/platform/m1-walking-skeleton/` (complete) raised these; this initiative builds
around them and carries them in its own register (`aidlc-state.md`, *PRD Specification Gaps*),
qualified by M1's IDs. M1's own artifacts are not edited.

| M1 gap | Issue | State on soorma-prd (2026-12-18) | In M2 |
|---|---|---|---|
| GAP-INT-003, event delivery | #13 | Open | C-5 |
| GAP-INT-006, permissions valid in E | #24 | Open | C-3 |
| GAP-INT-007, origin at an autonomous first hop | #25 | Open | C-4 |
| GAP-INT-009, internal reads' attribution | #28 | Open | C-2 |
| GAP-AE-001, forwarded autonomous envelope | #30 | Open | C-4 |
| GAP-ET-001, the attribution store as availability floor | #31 | Open | C-1 |
| GAP-INT-008, bootstrap and renewal envelope | #27 | **Closed** 2026-11-22T22:51:36Z; answered by PF v1.4 §25 | Resolved: M1's work-around is the specification. M1's register still lists it Open, a stale row in a complete initiative, reported to the human |

## Build-Time Questions Classified at Intake

Inputs: the brief's *Questions to watch at classification* (W), its *Carried, not blocking*
work-arounds (C, as the brief asks), and questions found walking *done when* 1 to 9 through the
In requirements (N). Before classifying anything as a new specification gap, soorma-prd's open
`spec-gap` issues were listed: #13, #24, #25, #28, #30, #31, exactly the six the brief carries.

| Ref | Question | Brief's watch item | Outcome | Owner | Blocks | Routing |
|---|---|---|---|---|---|---|
| W-1 | Are traces also derived from the Event plane? | Yes | Answered by a PRD | OBS | Nothing | OBS FR-012, §1 Trace 1; #13 does not bind M2 on this account |
| W-2 | How far agent-emitted traces can be trusted | Yes | Answered by a PRD | OBS, MEM, EVAL | Nothing | OBS FR-002, FR-003, FR-022; MEM FR-010, FR-011; EVAL FR-004, FR-008, FR-020 |
| W-3 | Promotion crosses scope: a redaction or review step? | Yes | Answered by a PRD | MEM, OBS | Nothing | MEM FR-017, FR-018; OBS FR-010, FR-013, FR-015 |
| W-4 | Runtime recall: does Observability enter the request path? | Yes | Answered by a PRD | OBS, MEM | Nothing | OBS FR-017, §9; MEM FR-008, §9 |
| W-5 | Do PF gaps still open at v1.4 (#31, #28, #30) touch M2? | Yes | Answered by a PRD: each PRD holds under either answer; see C-1, C-2, C-4 | PF | Nothing | OBS §9, MEM §9, EVAL §9; each §19 |
| W-6 | The SME's review surface | Yes | Answered by a PRD | MEM, EVAL | Nothing | MEM §11 *The SME's Surface*; EVAL FR-025; ID §11: the Gateway's API with an environment credential, no human-side client library |
| W-7 | The promotion review as a workflow | Yes | Answered by a PRD | MEM | Nothing | MEM FR-030, §12 *Seam: Promotion Approval*; no Workflow seam on M2's path |
| W-8 | Registering a second human; widening the accepted set | Yes | Answered by a PRD | ID, MEM, EVAL | Nothing | ID FR-002, FR-007, FR-015 (§22); MEM FR-026; EVAL FR-016, FR-019; build notes MEM R-4, EVAL R-3 are this initiative's |
| W-9 | The demonstration agent recalls and applies promoted knowledge | Yes | Answered by a PRD; the agent is test code | EVAL, MEM | Nothing | EVAL FR-009, §1 Trace 1 step 9, R-8; MEM FR-008, FR-032; brief, *No stand-ins*. How the test's Agent B uses the record is technology |
| W-10 | Hill climbing beyond one measured turn | Yes | Answered by a PRD; how much M2 builds is the brief's *Scope* | EVAL; brief | Nothing | EVAL FR-002 to FR-004, FR-011, FR-012; brief *In*/*Out* |
| W-11 | What Eval leaves to `soorma-cloud` | Yes | Answered by a PRD | EVAL | Nothing | EVAL FR-026, §12, R-5: Out |
| C-1 | Does M1's fail-closed work-around for #31 extend to M2's operations as stated? | *Carried* | **Extends as stated** | PF (#31) | Nothing | OBS §9 *#31, as it reaches ingest*; MEM §9; EVAL §9 |
| C-2 | Does M1's no-record work-around for #28 extend to M2's internal paths as stated? | *Carried* | **Extends as stated** | PF (#28) | Nothing | OBS R-3; MEM R-3; EVAL FR-018, R-1 |
| C-3 | Does M1's plane-declared-only work-around for #24 extend, widened for the two families? | *Carried* | **Extends as stated**; the widening is specified (ID FR-015 v1.1) | ID; #24 open for tenant-defined permissions | Nothing | ID §22; MEM FR-026; EVAL FR-016, FR-019 |
| C-4 | Do M1's work-arounds for #25 and #30 extend? | *Carried* | **Extends as stated**, given that every test agent acting with no inbound context, or forwarding an autonomous envelope, declares autonomy | PF (#25, #30) | Nothing | PF §25 (span submission exempt from O12); MEM §1 Trace 1 (R declared autonomous) |
| C-5 | Does M1's live-subscribers-only work-around for #13 extend? | *Carried* | **Extends as stated** | Event (Awaiting PRD) | Nothing | OBS FR-012, §1 Trace 1 |
| C-6 | OB-40, governed ground truth | *Carried* | Out; nothing to build | `soorma-cloud` | Nothing | EVAL FR-026 |
| N-1 | Does review show the proposer's origin and chain under `memory:approve:{D}` alone, given that PF FR-025's read surface is Out? | No | Answered by a PRD (classification to confirm, PI-Q2) | MEM | Nothing | MEM FR-017; §8a *List and review*; §10 *Review* |
| N-2 | Which OpenTelemetry conventions version span contract v1 pins | No | Technology | `soorma-core` (span contract owner) | Nothing | OBS §11 *From M1 to v1* ("the conventions version pinned at build") |
| N-3 | The wire contract's version number for M2 | No | Technology | `soorma-core` | Nothing | `contract/conventions/versioning.md` |
| N-4 | Recall ranking technique; record representation | No | Technology | `soorma-core` | Nothing | MEM FR-001, FR-008; MEM §2 (store, index, embedding model: AI-DLC) |
| N-5 | ID §22 calls Memory's family "the only" plane-declared parameterised family; EVAL declares a second | No | Answered by a PRD | ID, EVAL | Nothing | ID FR-015 ("a family a plane PRD declares"; "the first such family is Memory's"); EVAL FR-016, FR-019; EVAL §12 *Upstream Amendments* |
| N-6 | The citation check names `trace:read` or `trace:read-sponsored`; the latter is absent from M2 | No | Answered by the brief's scope rule and the PRDs | Brief; OBS | Nothing | Brief, *How the cut is drawn*; OBS FR-022; *Out — observability* |
| N-7 | A memory write naming a session while sessions are Out | No | Technology | `soorma-core` | Nothing | MEM FR-003 (a write naming no session is agent-scoped); FR-004 Out; contract conventions decide how an absent field is treated |

**Counts**: answered by a PRD 15 (W-1 to W-11, C-6, N-1, N-5, N-6); work-arounds that extend as
stated 5 (C-1 to C-5); technology 4 (N-2, N-3, N-4, N-7); specification gaps **0**; errata **0**.
No new gap file: `inception/prd-intake/specification-gaps.md` is not created.

### Reasoning, per entry that is not a gap

- **W-1**: OBS FR-012 specifies derived traces as an obligation on Event (OB-21) and states "M2
  relies on emitted traces only"; FR-012 is Out. #13 binds M2 only through C-5.
- **W-2**: the class is platform-set and never agent-set (OBS FR-002); identifiers are stamped
  in a reserved namespace and an item setting one is rejected (FR-003, FR-008); a candidate may
  cite asserted items, each shown with its class under a reaching trace read (MEM FR-010,
  FR-011); a human's judgement on a run is ground truth, an agent's is a score (EVAL FR-004,
  FR-008).
- **W-3**: the approval is the review; review shows that approval makes the record
  environment-scoped; core adds no redaction step; span content removal never reaches promoted
  knowledge (MEM FR-017, FR-018). On the trace side the platform classifies no content (OBS
  FR-010).
- **W-4**: an agent's trace read is a data-face operation out of the request path (OBS FR-017);
  recall in the request path is Memory's, frequency class *per recall* (MEM FR-008, §9).
- **W-5**: see C-1, C-2 and C-4. M2 reaches #28, #30 and #31 only as M1 did (brief, *Questions
  to watch*; `build-sequence.md`).
- **W-6, W-7, W-10, W-11**: as cited. How M2's API is shaped for the SME is technology,
  decided with the wire contract.
- **W-8**: ID FR-002 (registering a human needs `human:manage`, which M1's configured first
  Admin holds, M1-FR-14); FR-007 enrollment; FR-015 v1.1 (a family member is valid while its
  parameter is registered and active; the ceiling asks the declaring plane; no answer refuses).
  MEM FR-026 and EVAL FR-019 answer the two families. MEM R-4 and EVAL R-3 assign the widening
  to `soorma-core` builds: it is in scope.
- **W-9**: the comparison measures the outcome and names the promotions between runs; it claims
  no recall (EVAL FR-009). Agent B's use of the record is tenant code, which lives in this
  repository's tests (brief, *Rules for this slice*).
- **C-1** (#31): M1's work-around is a synchronous attribution record in E's store, failing
  closed (M1 D-ET-09): PF FR-025 read as making the store the availability floor (reading 1).
  Each PRD states what reading 1 means for its operations and holds under it: ingest is refused
  during an outage while the agent is unaffected (OBS §9, FR-024); recall and writes are refused
  in the agent's request path (MEM §9); scoring and binding are refused, touching no agent's
  work (EVAL §9). What is recorded or returned does not depend on the answer. M2 applies the
  same fail-closed recording at every operation it adds; M1's residual (the store as an
  availability floor) widens to M2's data faces and is carried to Build and Test.
- **C-2** (#28): M1's work-around writes no attribution record for an internal path (M1
  GAP-INT-009). M2's internal paths: pins (OBS FR-013; MEM FR-014; EVAL FR-021), the
  grant-provenance reads (MEM FR-021; EVAL FR-003), the grant-validity and domain queries (MEM
  FR-026, FR-028; EVAL FR-019), Eval's reads (OBS FR-025; MEM FR-028; EVAL FR-018). Each PRD
  says nothing it records changes either way (OBS R-3; MEM R-3; EVAL FR-018, R-1). The internal
  path is not attributed; the principal operation that triggers it is.
- **C-3** (#24): M1 accepts only plane-declared identifiers. M2's accepted set adds the
  permissions OBS, MEM and EVAL declare for the operations M2 builds, and the family members
  `memory:approve:{D}` and `eval:reference:{D}` while valid under ID FR-015 v1.1, asked of the
  declaring plane. Tenant-defined business permissions stay refused: #24 stays open for them.
- **C-4** (#25, #30): span submission is credential-only and exempt from O12 (PF §25), so
  Agent A's submissions are unaffected. Every operation M2 adds that carries an envelope
  (memory, eval, the agent's trace read) is evaluated as in M1: origin stamped from the
  registration's autonomy declaration at a first hop (M1-FR-01), and a forwarded autonomous
  envelope from a presenter that has not declared autonomy denied under O12 (M1 GAP-AE-001).
  The contract already says so: `contract/conventions/pre-release.md` statement 9 refuses an
  agent whose registration does not declare autonomy on any request whose origin is
  `autonomous`, including one forwarding an autonomous envelope. The traces' agents that act
  with no inbound context, R in MEM §1 Trace 1 and the runner and evaluator in EVAL §1 Trace 1,
  and Agent B wherever it acts on a delivery from an autonomous runner, are registered as
  autonomous in the tests, as the brief states. No *done when* item needs an agent outside
  that. Statement 3 (no envelope on bootstrap and renewal) becomes the specification at PF v1.4
  and extends to span submission.
- **C-5** (#13): M2 relies on emitted spans; a delivery Agent A processes (OBS §1 Trace 1,
  step 4) uses M1's event transport with live subscribers only.
- **N-1**: MEM FR-017 lists the proposer's attribution (origin and chain) among what review
  shows, and lists the citations "as references", a qualifier the attribution does not carry.
  MEM §8a's *List and review* row names `memory:approve:{D}` as the only authority, adding a
  trace read only for cited spans, and no `attribution:read`. So review shows the origin and
  chain to the reviewer under `memory:approve:{D}`; the brief's Out row for PF FR-025's read
  surface (no item reads under `attribution:read`) does not conflict. How Memory obtains them
  (captured at proposal from the perimeter-stamped envelope, or read internally) is technology.
  This is a reading, so PI-Q2 offers it for reclassification.
- **N-2**: OBS §11 says "if the conventions version pinned at build renames a role M1 uses,
  that rename is a breaking difference", so the pin is chosen at build, by the contract's owner,
  under OBS FR-026 and §7b.
- **N-5**: ID FR-015's v1.1 text is general ("a member of a family a plane PRD declares"; "the
  first such family is Memory's"), and EVAL FR-016 declares `eval:reference:{D}` "valid as
  FR-001 states (ID FR-015 v1.1, as written)". ID §22's "only" was true when written. Not an
  erratum: the normative FR covers both families.
- **N-6**: the brief makes a permission absent with its operations; the check is built as
  stated, over the trace reads M2's accepted set can hold. Declaring `trace:read-sponsored`
  later widens what reaches a span without changing any recorded citation.
- **N-3, N-4, N-7**: technology, decided at Requirements Analysis or in the unit, under the
  constraints cited.

## Re-Intake Run 2

**Run**: 2, 2026-12-21 (RV48). **Trigger**: GAP-SC-001 (soorma-prd #54) answered: PR #55 merged
as `f3bc2db7a8254ecefe2151bfef78a0cd69fe84d3` (2026-12-21T03:47:31Z), #54 closed by it
(2026-12-21T03:47:32Z), OBS tagged `prd-observability-v1.1` (annotated; peels to `f3bc2db`). PR
#56 (`ab0ba400`, bookkeeping) changed only OBS `aiprd-state.md` and `audit.md`; `prd.md` is
unchanged after the tag. **Status**: approved (Step 9.7), RV49-Q1 B, with RI2-Q1 A (audit 2026-12-21T05:18:48Z).

### 9.1 to 9.5

- **9.1**: not needed; the state is already in the multi-PRD format.
- **9.2**: the brief is re-pinned at `64b1065` (Status: Ready). The diff from `57b1cf6` (11
  insertions, 9 deletions) only re-cites OBS:
  - the status revision note;
  - the *Draws on* row (OBS `prd-observability-v1.1`);
  - the *Not yet specified* OBS paragraph and its owner line;
  - the *In* and *Out* `observability` headings (v1.1);
  - three *In* rows, re-worded:
    - FR-004 to FR-006 adds "its bounds and continuation spans";
    - FR-007 and FR-008 add "under the item, member and body bounds";
    - FR-024 and FR-026 add "splits under the item and body bounds (OBS §22)".

  *Repositories and sessions* (soorma-core's column), *Decide at intake* and every *Out* row are
  unchanged. **Scope added: none**: the same In rows, which now carry the bounds and continuation
  spans.
- **9.3**: delta intake of OBS at v1.1 (Step 2 re-run for OBS; the other four tags are unchanged,
  with no newer tag). OBS is still `Approved`, kind `plane`, and Version 1.1 matches the tag. Its
  upstream line is unchanged (PF v1.4, ID v1.0). PR #55's review discussion is empty (see *From
  PR Review*). The cross-PRD checks give one new difference, RI2-Q1 (MEM v1.1 and EVAL v1.0
  declare OBS v1.0); no newer tag.
- **9.4**: GAP-SC-001 is **Resolved — PRD amended** (`construction/span-contract/prd-gaps/specification-gaps.md`).
  Every other unresolved gap is unchanged (`aidlc-state.md`, *Re-assessed at re-intake run 2*).
  No issue comment is owed.
- **9.5**: N/A. No intake gap exists to move.

### OBS changes at v1.1, outside §22 (read at the tag)

| Section | Change | Rows re-assessed here |
|---|---|---|
| Header, §1 | Version 1.1 with an amendment line. Traces 1 to 4 re-traced: Trace 1 holds with continuations (steps 5 to 7); Traces 2 to 4 hold | L1 sources (OBS) |
| FR-004, FR-005, FR-006 | A **continuation span** carries the contract-named events or links beyond their bound. The SDK brings a content value within its bound, and leaves out tenant attributes and unnamed events beyond a count, counting them locally, never a structure member or a contract-named event. Links beyond the bound go on continuations | *Handed to AI-DLC* (bound values) |
| FR-007, FR-008, FR-011 | Each submission is within the item and body bounds. *Malformed* includes a member beyond its bound. Items beyond the item bound, in submission order, are reported ***beyond bound***. Two refusal grounds are added: a body over the body bound and an unparseable body. An unavailable ingest, or the attribution store under PF reading 1, is an **availability failure**. An accepted submission gets one attribution record; a refused or failed one gets none. No settings are returned on a refusal or an availability failure | *Handed to AI-DLC* (body check order); *Open Risks* (OBS R-10) |
| FR-024 | The SDK splits each export under the item and body bounds and never retries an over-size body as it was | None (the SDK's; the server adds nothing) |
| §7a | §1 adds the continuation span row (Internal; named "*continue*, then the continued span's name"; a child of the span it continues). The span-submission row: an accepted submission is attributed, a refused one is not. Span events: contract-named events take places first. The §3 batch row. §5: "any number of them across submissions, each submission within the span contract's bounds" | L1 sources (OBS); U2 L1 row 10 |
| §7b | Obligations (every member within its bound). Recognised kinds add *continuation*. Compatibility: raising a bound while the floor holds is compatible; lowering one is breaking; the continuation span is part of v1. **Submission Bounds**: the item, member and body bounds, submission order, grouping, the floor, Q13, undefined members against the body, an unparseable body refused, evolution, per version, derived items not submitted. Versioning: each version publishes its bounds | L1 sources (OBS); *Handed to AI-DLC* (bound values) |
| §9 | Failure modes add: a body over the bound (refused; the order against the credential check is technical design); an unparseable body (refused); more items than the item bound; malformed including a member beyond its bound; the attribution store unavailable (an availability failure). *#31, as it reaches ingest*: no refused submission is attributed (R-10's premise). Volume | GAP-ET-001 (unchanged); *Open Risks* |
| §11 | Emit and Submit span rows; prohibitions; the omission check; *From M1 to v1* | None beyond §7b's |
| §12 | K-1, K-3, B-2, T-1, T-3. *Enforcement Position*: two tests (splitting for the item and body bounds; well-formedness for member bounds); no delta | U2 invariant matrix (I8) |
| §13 to §21 | §13's Gateway row and OB-22: the Gateway enforces the bounds and refuses over-size or unparseable bodies. §14 rows. §15 I4, I7, I8 and I11 evidence (all still Addressed, none N/A). §17 adds eight terms, among them *continuation span*, *beyond bound* and *submission order*. §18 summary. §19: R-2's impact and a new R-10 (owed by PF). §20 rows 22 to 37. §21 sign-off | Extension Configuration (invariants); *Open Risks* |
| Layers | P3, P5, P6 and P7 amended in step with `prd.md` | None beyond `prd.md` |

**An inconsistency at the tag (reported, not blocking)**:
- §12's sign-off line at v1.1 (`prd.md` line 1893) reads "**Re-taken for v1.1**: pending the
  human's acknowledgment (§22)".
- §21's row records the acknowledgment at 2026-12-21T02:51:34Z, and the PRD header reads Approved.
- The PRD's approval does not depend on the §12 line. If soorma-prd corrects it, that is an erratum.

### Handed over, run 2

- **Deferred questions**: 0. OBS's open-questions files at v1.1 are all Answered.
- **Technical-design decisions**: 15 (run 1's 13 plus two):
  - the span contract's bound values (U2, NFR Requirements);
  - the body check's order (U4).
- **Open-risk rows**: 10 (run 1's 9, plus OBS R-10, owed by PF).
- **Classified at intake**: run 1's counts stand (15 answered by a PRD, 5 work-arounds, 4
  technology, 0 gaps, 0 errata). GAP-SC-001 was raised in Construction and is now resolved.
- **L1 sources**: run 1's 30 section references, plus OBS §22: 31. §7b *Submission Bounds* and
  §7a §1's continuation row are named within sections already registered.

### Stages re-opened (9.6)

Recorded in `aidlc-state.md`, `## Stage Progress`. None is re-run before the 9.7 approval:
workflow-changes.md, *Restarting Previous Stage*, needs the user's confirmation, and the approval
gives it.

- **Requirements Analysis**: M2-FR-02, M2-FR-12 and M2-FR-13.
- **User Stories**: re-check US-06 only.
- **Application Design**: `contract-design.md` §6 and `component-methods.md`'s `ingest` row.
- **QA inception specs**:
  - span-contract: TC-SC-001 to 007;
  - trace-data: TC-TD-005 to 008 and 012.
- **U2 `span-contract`**: the L1 gate (row 10 and the v1.1 rows), then Functional Design. Its
  questions are drafted for raising after the approval.

Workflow Planning and Units Generation are re-checked, not re-opened.

## Re-Intake Run 3

**Run**: 3, 2026-12-24 (RV99). **Trigger**: GAP-TD-001 (soorma-prd #57) answered: PR #58 merged
as `fbf7be3dd7936c62da9bd43a499807bdd5908607` (2026-12-24T21:22:55Z), #57 closed by it
(2026-12-24T21:22:56Z, COMPLETED), OBS tagged `prd-observability-v1.2` (annotated; peels to
`fbf7be3`). The brief was re-cited in PR #59 (`34fbc16`, brief commit `218779d`). **Status**:
approved (Step 9.7), RI3-Q3 B, with RI3-Q1 A and RI3-Q2 A (audit 2026-12-24T23:00:35Z, RV100).

### 9.1 to 9.5

- **9.1**: not needed; the state is already in the multi-PRD format.
- **9.2**: the brief is re-pinned at `34fbc16` (Status: Ready). The diff from `64b1065` (10
  insertions, 9 deletions, one commit, `218779d`) only re-cites OBS:
  - the status revision note (2026-12-24, OBS v1.2 for GAP-TD-001, via PR #58);
  - the *Draws on* row (OBS `prd-observability-v1.2`);
  - the *Not yet specified* OBS paragraph and its owner line;
  - the *In* and *Out* `observability` headings (v1.2);
  - three *In* rows, re-worded:
    - FR-001 to FR-003 add "and its identity rule (OBS §7a *Item Identity*; §23)";
    - FR-007 and FR-008 add "and the identity rule";
    - FR-024 and FR-026 add "and retries by each per-item outcome (OBS §23)".

  *Repositories and sessions* (soorma-core's column), *Decide at intake* and every *Out* row are
  unchanged. **Scope added: none**: the same In rows, which now carry the identity rule.
- **9.3**: delta intake of OBS at v1.2 (Step 2 re-run for OBS; the other four tags are unchanged, with
  no newer tag). OBS is `Approved` (header; §21 sign-off row "Amendment to v1.2 (§23)", approved by
  review of PR #58, 2026-12-24T19:56:07Z), kind `plane`, and Version 1.2 matches the tag. Its upstream
  line is unchanged (PF v1.4, ID v1.0). `references/platform/invariants.md` is identical at v1.2
  (sha256 `c66c017052310db1…`, 205 lines). PR #58 has no review, no comment and no inline comment;
  the reasoning is in §23 (rounds 1 to 8 logged in OBS `audit.md`) and the closing comment on #57
  (2026-12-24T21:39:48Z). The cross-PRD checks give one difference, RI3-Q1 (MEM v1.1 and EVAL v1.0
  declare OBS v1.0); `build-sequence.md` at `34fbc16` draws on OBS v1.2.
- **9.4**: GAP-TD-001 is **Resolved — PRD amended**
  (`construction/trace-data/prd-gaps/specification-gaps.md`, *Resolution*, with every cited line).
  Every other unresolved gap is unchanged: OBS v1.2 touches none of M1 GAP-INT-003, 006, 007, 009,
  GAP-AE-001 or GAP-ET-001 (#31 stays PF's; §9 *#31, as it reaches ingest* is unchanged in substance).
  No issue comment is owed.
- **9.5**: N/A. No intake gap exists to move.

### OBS changes at v1.2 (read at the tag; §23 *What changed, and where*, :2550 onward)

| Section (`prd.md` line at v1.2) | Change | Reaches |
|---|---|---|
| Header (:5), §1 | Version 1.2, amendment line; Traces 1 to 4 re-traced, holding | L1 sources (OBS) |
| FR-001 (:314); §7a *Item Identity* (:661 to :704), *State transitions* (:706 to :717) | One item per identity, the first recorded wins; a **repeat** (same logical agent, matching agent-asserted structure, the recorded item asserted) is *already recorded*; any other later item *duplicate*; the rule within one submission in submission order; only items that would otherwise be recorded meet it; spent identities after whole removal or expiry; a derived item never matched | M2-FR-11; U4 BR-TD-20; L1 row 1b |
| FR-004 (:341); §7b obligation row (:986) | Each span identifier the SDK emits names one span, never reused within its trace | Span contract v1 §Obligations (U2's text): RI3-Q2 |
| FR-008 (:377); §9 *Failure Modes* (:1424, :1425) | Of items the sampling rule keeps, a recorded or spent identity is *already recorded* (a repeat) or rejected *duplicate*, which discloses only that the identity is recorded or spent | M2-FR-12; U4 BR-TD-07, 14, 20 |
| FR-011 (:404); §9 *Operations* | The accepted response carries the count **already recorded** beside the rejected items and the sampling count | M2-FR-13; U4 BR-TD-21; `spans.md`:30 to :32 (U1's text): RI3-Q2 |
| §7b *Compatibility Policy* (:1041); §17 *Compatibility Rules* | The response's **rejection reasons are an open set** every reader tolerates | U4 BR-TD-07 (already open, TD-Q2 A); `spans.md` (RI3-Q2) |
| FR-024 (:521); §11 *Harness Surface* (:1587); §17 *Item Identity* (:2139 to :2161) | The SDK's retry by outcome: already recorded is done; *duplicate*, an unrecognised reason, malformed and a reserved attribute are final; *beyond bound* may be submitted again | soorma-sdk's; the server returns the outcomes (M2-FR-17 re-check); `spans.md` (RI3-Q2) |
| FR-012 (:413); §7a *Span identifier* row (:629) | A derived item's span identifier is platform-assigned; its parent is the observed span | N/A in M2: derivation is not built (OBS FR-012 *Out*; M2 relies on emitted traces) |
| FR-014 (:431), FR-015 (:440); §6 *Scoping Table*; §7a *Retention Window*, *Removal*; §10 | An expired or whole-removed identity stays spent, kept per environment; a reference outliving its item resolves to nothing | Expiry and removal are *Out* in M2: a seam in U4's store (the identity survives any later deletion) |
| FR-023 (:512) | Spent identities key on environment | U4 (I1) |
| §9 *NFR Profile* (:1500); §10 *NFR Profile* | Durability: an item acknowledged *already recorded* is recorded durably; spent identities durability high | U4 NFR Requirements (not yet run) |
| §12, §13, §14 | R-1, M-7, B-2, B-3 and others re-covered (56 core assignments, unchanged by kind); a collision record held out of core; the Gateway and Harness rows | U4 invariant matrix (I8: no collision record built) |
| §15 (:2042 to :2052) | I1, I4, I7, I9, I11 evidence amended; all still Addressed, none N/A | Extension Configuration (invariants row) |
| §18, §19 R-11 (:2279), §20 rows 38 to 49, §21 | New terms (*repeat*, *already recorded*, *duplicate*, *spent identity*); R-11 pre-emption, accepted; the sign-off row | *Open Risks* (OBS R-11) |
| Layers P2 to P7; `plane-obligations.md` OB-22, OB-23 | In step with `prd.md` | None beyond `prd.md` |

### Handed over, run 3

- **Deferred questions**: 0. OBS's questions GAP-TD-001-Q1 to Q7 are answered in §23.
- **Technical-design decisions**: 17 (run 2's 15 plus two, OBS §15 I11 at v1.2): how an identity is
  kept spent (U4, a seam while expiry and removal are *Out*); how a derived item's span identifier is
  assigned (no unit in M2: derivation is not built).
- **Open-risk rows**: 11 (run 2's 10, plus OBS R-11, accepted in OBS).
- **Classified at intake**: run 1's counts stand. GAP-TD-001 was raised in Construction and is now
  resolved. No new build-time question is a specification gap (RI3-Q2 is a delivery question, not a
  PRD one).
- **L1 sources**: 32 (run 2's 31, plus OBS §23). §7a *Item Identity* is named within §7a, already
  registered.

### Reach (9.6)

**Completed units** (U1 to U3), at their merged code:
- **U1 `wire-contract`**: `contract/conventions/spans.md`:30 to :32 lists the response's members
  (accepted, rejected with a pointer and a reason, dropped by sampling, settings) and leaves the
  operation and its schema to the unit that builds span submission. v1.2 adds the *already recorded*
  count (FR-011) and makes the reasons an open set with a retry rule per outcome (§7b, :1041; FR-024).
  `errors.md` is unchanged: *duplicate* and *already recorded* are per-item outcomes, not Problem codes.
  **Not re-opened**: the sentence is amended by U4, which owns the response (RI3-Q2 A; DO-11).
- **U2 `span-contract`**: `span-contract.md` §Item judgement is unchanged (the identity rule is not a
  judgement of form: it needs the store). §Obligations lacks the emitter obligation of FR-004 (:341) and
  §7b (:986), each span identifier naming one span; `fixtures/`, `bounds.json`, `structure.json` and the
  schema are unchanged. SC-FD-A20 A leaves every wire reason but `beyond_bound` to U4, so `duplicate` is
  U4's. **Not re-opened**: the obligation is added by U4 (RI3-Q2 A; DO-11).
- **U3 `identity-control`**: nothing. v1.2 changes no permission, grant, registration or class.

**U4 `trace-data`** (Functional Design drafted at `2414c2e`, not approved; resumes after the 9.7
approval, its artifacts not edited before it):
- BR-TD-20: the outcome is the PRD's rule: unique key kept; repeat → *already recorded*; else
  `duplicate`; within a submission in submission order; only kept, well-formed items; spent identities
  as a seam;
- BR-TD-07 and TD-Q2's list: `duplicate` added to the open `SpanRejectionReason` (already open);
- BR-TD-21 and `SubmissionResult`: an `alreadyRecorded` count; the four counts sum to the item count;
- BR-TD-14's order: sampling before the identity rule (FR-008 "an item that the sampling rule keeps");
- L1 row 1b → Covered; new L1 rows for spent identities (seam) and derived span identifiers (N/A);
- the invariant matrix's I1, I4 and I9 rows, and the misuse table (R-11).

**U5 to U9 inputs**:
- **U5 `trace-control`**: no requirement change. Expiry and removal, which v1.2's spent identities
  reach, are *Out* in M2; pins and the human's read are unchanged (FR-013, FR-016 identical).
- **U6 to U7 (Memory)**: no change. A citation names (E, trace, span), unchanged; with nothing expiring
  or removed in M2, every recorded identity resolves to its first-recorded item (R-11 is the accepted
  residual).
- **U8 to U9 (Eval)**: no change. Offline binding checks the root's stamped submitting instance (EVAL
  @ `prd-eval-v1.0` FR-007, :370; :966); v1.2 keeps the first submitter's stamp (§7a, :702), and M1's
  renewal keeps the instance (`contract/conventions/credentials.md`:54), so a runner's retry after
  renewal binds as before. Recorded for U9's Functional Design: a re-bootstrapped runner (a new
  instance) cannot bind a root its earlier instance recorded, as EVAL FR-007 already reads.

### Stages re-opened (9.6)

Recorded in `aidlc-state.md`, `## Stage Progress`. None is re-run before the 9.7 approval.

- **Requirements Analysis**: M2-FR-11 (the identity rule), M2-FR-12 (the per-item outcomes) and
  M2-FR-13 (the *already recorded* count). M2-FR-17 re-checked (the SDK's retry is soorma-sdk's).
- **User Stories**: re-check US-06 only.
- **Application Design**: `contract-design.md` §3's `submitSpans` response cell and
  `component-methods.md`'s `ingest` row.
- **QA inception specs** (trace-data): new cases for a repeat (already recorded), a `duplicate` from
  another logical agent, the in-submission case, and a malformed earlier item; TC-TD-002 re-checked.
- **U4 `trace-data`**: Functional Design resumes from its draft (the items above), its L1 gate
  re-run for the v1.2 rows.

Workflow Planning and Units Generation are re-checked, not re-opened: no unit's shape or sequence
changes.
