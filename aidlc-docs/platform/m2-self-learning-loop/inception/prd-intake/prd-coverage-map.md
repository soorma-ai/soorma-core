# PRD Coverage Map

**Entry point**: slice brief
**Slice brief**: soorma-prd/backlog/m2-self-learning-loop.md @ `57b1cf607c6c96589b6cc3d0b5de38053948dd4c` (Status: Ready, 2026-11-24, via soorma-prd PR #53). The pin is the last commit on soorma-prd `origin/main` that changed the brief (`git log -1 origin/main -- backlog/m2-self-learning-loop.md`); `origin/main` itself was `545e4bcebcb901a3c9e6d5b9d85819be649a2268` when read
**Milestone**: M2, Self-learning loop (matches `aiprd-docs/build-sequence.md` on soorma-prd `origin/main`)
**Scope**: `soorma-core` column of *Repositories and sessions*
**Intake run**: 1 (2026-12-18T04:55:42Z). **Approved** by the user, PI-Q6 B (audit, 2026-12-18T05:07:17Z)

> The PRDs state the **target**. The slice brief decides only **delivery scope**.
> Where they appear to conflict, the PRD wins.

Every PRD-scoped ID below is qualified by its key (`MEM FR-030`). Issue and PR numbers are
soorma-prd's unless written otherwise.

## PRDs

| Key | PRD | Version | Built against | Commit | Kind | Status verified | Review PR |
|---|---|---|---|---|---|---|---|
| PF | `platform-foundations` | 1.4 | `prd-platform-foundations-v1.4` | `3bba87f5e7b390fe8795ca1909fb7e8e6b56e704` | plane (declared; matches the brief) | Approved, 2026-09-10, via soorma-prd PR #4 (header at the tag) | soorma-prd #4 (v1.0), #5 (v1.1), #19 (v1.2), #21 (v1.3), #46 (v1.4) |
| ID | `identity` | 1.1 | `prd-identity-v1.1` | `f16e179e54cc81cccd57cefec3ac10928f96fa7f` | plane (declared; matches) | Approved, 2026-10-26, via soorma-prd PR #21 | soorma-prd #21 (v1.0), #49 (v1.1) |
| OBS | `observability` | 1.0 | `prd-observability-v1.0` | `3bba87f5e7b390fe8795ca1909fb7e8e6b56e704` | plane (declared; matches) | Approved, 2026-11-22, via soorma-prd PR #46 | soorma-prd #46 |
| MEM | `memory` | 1.1 | `prd-memory-v1.1` | `1758908ad5b45bd814d01162b8dd85efeea2eb7e` | plane (declared; matches) | Approved, 2026-11-24, via soorma-prd PR #49 | soorma-prd #49 (v1.0), #51 (v1.1) |
| EVAL | `eval` | 1.0 | `prd-eval-v1.0` | `1758908ad5b45bd814d01162b8dd85efeea2eb7e` | plane (declared; matches) | Approved, 2026-11-24, via soorma-prd PR #51 | soorma-prd #51 |

Each tag exists (`git tag -l`), the `**Version**:` at each tag matches the tag name, and the
`**Kind**:` at each tag matches the brief's *Draws on* Kind column. No kind is inferred.

## Cross-PRD Checks

| Check | Result | Decision |
|---|---|---|
| Upstream consistency: ID | **Differs**: ID v1.1's header declares PF @ `prd-platform-foundations-v1.3`; the brief draws on PF @ `prd-platform-foundations-v1.4` | PI-Q4 **A**: proceed against the brief's tags; the difference is accepted (audit, 2026-12-18T05:07:17Z). See the correction note below |
| Upstream consistency: OBS | PF @ v1.4: consistent. **Differs**: ID @ `prd-identity-v1.0` declared; the brief draws on ID @ `prd-identity-v1.1` | PI-Q5 **A**: proceed against the brief's tags; the difference is accepted (audit, 2026-12-18T05:07:17Z) |
| Upstream consistency: MEM | PF @ v1.4, ID @ v1.1, OBS @ v1.0: consistent | — |
| Upstream consistency: EVAL | PF @ v1.4, ID @ v1.1, OBS @ v1.0, MEM @ v1.1: consistent | — |
| Upstream consistency: PF | None declared | — |
| Newer approved tag than the brief cites | None. Newest per PRD: PF v1.4, ID v1.1, OBS v1.0, MEM v1.1, EVAL v1.0 | — |
| Milestone against `build-sequence.md` | Matches: *M2 — Self-learning loop (Ready)*, its *Slice brief* link points at this brief, and its *Draws on* names the same five tags | — |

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
| OBS §6; OBS §7a (Trace Item, Citation Pin, Capture Setting, the Structure/Content Line, Sampling Setting, Attribution References, Span Semantics §1 to §5); OBS §7b; OBS §8a; OBS §17 | The trace record and its identity; asserted/observed class; stamped identifiers; settings; pins; span contract v1 | Observability faces; span contract v1 |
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
Conversation comments: none on any of the seven.

| PR | PRDs | Point | Effect |
|---|---|---|---|
| soorma-prd #4 | PF v1.0 | §12's core assignments are irreversible; technology selection and fresh-build versus retrofit belong to AI-DLC | None beyond the PRD |
| soorma-prd #5 | PF v1.1 | Licence statements only. "The seams are where the licence protects you least": a seam interface is by design a stable contract | Context for PI-Q1 (FR-030): publishing the promotion-approval seam makes a stable contract |
| soorma-prd #19 | PF v1.2 | Re-broadening and grantable set (M1's gaps) | None for M2 |
| soorma-prd #21 | ID v1.0, PF v1.3 | M1's identity scope | None for M2 |
| soorma-prd #46 | OBS v1.0, PF v1.4 | PF v1.4 answers the bootstrap and renewal envelope question for #27 (M1 GAP-INT-008): M1's work-around is now the specification. The M1 brief stays at PF v1.3 | M1 GAP-INT-008 needs no code change; its row in M1's register still reads Open (see *Carried from M1*) |
| soorma-prd #49 | MEM v1.0, ID v1.1 | The seam settles an authorized act or leaves it unsettled, and decides no authority; R-4 is a build note for `soorma-core` | Containment is core whatever PI-Q1 decides; R-4 is in scope |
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
