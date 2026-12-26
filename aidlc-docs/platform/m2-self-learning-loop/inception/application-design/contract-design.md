# Contract Design: Wire Contract `0.2.0` and Span Contract v1

**Stage**: Application Design (comprehensive), AD-Q4 A: this document **is** the contracts' design
that reaches `main` with the Inception PR (RA-Q1 A). No file under `contract/` changes in
Inception. The schemas are written in Code Generation, and tagged `contract-v0.2.0` after the last
unit that adds an operation finishes Code Generation (WP-Q1 A); `soorma-sdk`'s Construction pins
that tag.

**For `soorma-sdk`'s Inception**: everything here is the design to plan against. Names marked
*(final in the unit)* are **working names** (AD-A1 A): the surface `plane-gateway`, the path
shapes, the five new error codes, the `soorma.` namespace, and `0.2.0` as the version M2's
operations require. The wire contract unit's Functional Design finalizes them; any change from
this document comes back to the human before Code Generation, is recorded there, and is announced
before the tag.

**Revised**: 2026-12-21 (run 2, re-opened by PRD re-intake run 2; OBS @ `prd-observability-v1.1`):
scoped per prd-intake.md Step 9.6 to what requirements.md run 2 and stories.md run 2 change; every
revised line is marked *(run 2)*
**Revised**: 2026-12-24 (run 3, re-opened by PRD re-intake run 3, RV101; OBS @ `prd-observability-v1.2`):
scoped per prd-intake.md Step 9.6 to what requirements.md run 3 and stories.md run 3 change (the
identity rule, GAP-TD-001); every revised line is marked *(run 3)*, citing OBS `prd.md` lines at the tag

**Governing conventions**: `contract/conventions/` at `contract-v0.1.0+core.2` (versioning,
errors, envelope, credentials, identifiers, pre-release, adding an operation). M2 follows them;
where M2 extends one, this document says so.

---

## 1. Version and Classification

- **Contract version `0.2.0`** (RA-Q1 A). The accepted set becomes **`{0.1.0, 0.2.0}`**: a version
  once accepted stays accepted until a published deprecation window elapses (`versioning.md`)
- **Every M2 change is compatible** under `versioning.md`'s classification: new operations, new
  error codes, a fifth surface document, and widened value sets (the accepted permission
  identifiers, pre-release statement 4). **No breaking change to envelope v1**: the envelope's
  fields, its stamped and asserted partition, and `maxChainDepth` are unchanged
- **A client declaring `0.1.0`** reaches M1's operations exactly as at `0.1.0`. M2's operations
  require a client declaring `0.2.0` *(final in the unit)*
- **`CHANGELOG.md`** records `0.2.0` with each change classified
- **Pre-release statements** (`pre-release.md`):
  - **Statement 3 extended**: span submission, like bootstrap and renewal, carries no envelope (PF
    §25)
  - **Statement 4 exercised**: M2 widens the accepted identifiers (§4 below); tenant-defined
    identifiers are still refused (#24 open)
  - **Statement 9 unchanged**, and it applies to every M2 envelope-bearing operation (C-4)
  - **New**: memory recall's ranking order is outside the compatibility guarantee (MEM FR-008);
    no memory expiry window applies unless a tenant sets one, in every contract version (MEM
    FR-024); span contract versions are accepted through a published transition window (OBS §14)

---

## 2. Surfaces

| Surface document | Service | Security scheme | M2 change |
|---|---|---|---|
| `org-gateway.openapi.yaml` | S1 | as M1 | None at the edge. `registerHuman` is on S1's **internal** listener, which the public contract does not describe, as M1's internal operations are not |
| `control-gateway.openapi.yaml` | S2 | `environmentCredential` | 19 operations added (`services.md`, operations 12, 15 to 32); `grantToHuman` and `registerAgent` accept the widened identifiers |
| `data-gateway.openapi.yaml` | S3 | as M1 | None |
| `event-ingest.openapi.yaml` | S4 | as M1 | None |
| **`plane-gateway.openapi.yaml`** (new) | **S5** | `agentCredential` | 11 operations (`services.md`, operations 1 to 11) |

Each surface keeps M1's conventions: the check order and Problem responses (`errors.md`), the
`Soorma-Contract-Version` header, request size bounds, and, for an envelope-bearing call, the draft
carried as `publish` carries it (`envelope.md`).

---

## 3. Operations

Path shapes are indicative, in M1's style *(final in the unit)*. "Draft" means the request
carries an envelope draft and is evaluated on authority path AE (`services.md`, §2).

### S5 `plane-gateway` (agents)

| Operation | Shape | Draft | Request | Response | Requires |
|---|---|---|---|---|---|
| `submitSpans` | `POST /spans` | **No** (credential-only) | A batch of one instance's items, its declared span contract version, within span contract v1's item and body bounds (§6) *(run 2)* | `SubmissionResult`: accepted count, rejected items with reasons (*beyond bound* among them, distinct from *malformed*, §6 *(run 2)*; ***duplicate*** among them, distinct from both, disclosing only that the identity is recorded or spent in E *(run 3; OBS @ v1.2 FR-008, `prd.md`:377; §7a *Item Identity*, :675)*), the rejection reasons an **open set** every reader tolerates, an unknown reason never fatal *(run 3; §7b *Compatibility Policy*, :1041)*, count dropped by sampling, count ***already recorded*** (repeats: nothing written, never rejected) *(run 3; FR-011, :404; §9 *Failure Modes*, :1424)*, current `Settings` (OBS FR-011); a refusal or an availability failure carries no settings (§5, §6) *(run 2)*. A submission whose items are all repeats is accepted *(run 3; :1424)*. Wire names of the reason and the count *(final in the unit)*: U4's Functional Design (BR-TD-07, BR-TD-21); the text in `contract/conventions/spans.md` by U4 (DO-11) *(run 3)* | A valid agent credential |
| `readTraces` | `POST /trace-reads` | Yes | A selection (a trace, or items by time and kind), a page bound | A page of `TraceItem`s the reader's read reaches | `trace:read` |
| `writeMemoryRecord` | `POST /memory/records` | Yes | `tier` (`working` or `episodic`), content, optional `citations[]` | The record's reference | `memory:write` |
| `recall` | `POST /memory/recalls` | Yes | Optional query; filters (tier, approval state, domain, scope); a result bound | Ranked `MemoryRecord`s with their `ApprovalRecord`s | `memory:read` |
| `proposeCandidate` | `POST /memory/proposals` | Yes | The record's reference; domain D | The candidate | `memory:propose` |
| `startRun` | `POST /eval/runs` | Yes | Evaluation, evaluated logical agent, declared agent version | The `Run` | `eval:run` |
| `bindTrial` | `POST /eval/runs/{run}/trials` | Yes | Item; the trace (its root span submitted by this instance) | The `Trial` (`pending` or `present`) | `eval:run` |
| `closeRun` | `POST /eval/runs/{run}/close` | Yes | — | The closed `Run`, with its missing trials | `eval:run` |
| `readEval` | `POST /eval/reads` | Yes | A selection (tasks of a run, a trial, items' inputs, references, scores, a comparison) | The records the reader's reads reach | `eval:read`; `eval:reference-read` for references and rationales |
| `submitScore` | `POST /eval/scores` | Yes | Trial; a value per criterion; optional rationale and `citations[]` | The `Score` | `eval:score`, and named by the evaluation |
| `requestComparison` | `POST /eval/comparisons` | Yes | Baseline run, candidate run, confidence | The `Comparison` | `eval:compare` |

### S2 `control-gateway` (humans), added

| Operation | Shape | Request | Response | Requires |
|---|---|---|---|---|
| `registerHuman` | `POST /humans` | The human's organization identifier *(final in the Identity unit)* | The `pending` principal and its single-use enrollment material, returned once | `human:manage` in E |
| `setTraceSettings` | `POST /trace-settings` | Sampling setting and/or capture setting, effective from *(U5 Functional Design, TC-Q13 A, RV137: no effective from in the request; the platform sets it at the write, as OBS §7a `prd.md`:748, :791 and §10 :1514 to :1516; `construction/trace-control/functional-design/business-rules.md` BR-TC-03, 05)* | The `Settings` *(TC-Q14 A, RV137: a new settings view in `control-gateway.openapi.yaml`, each setting with its effective from and set-by; `Settings` stays span submission's; BR-TC-09, 11)* | `trace:configure` |
| `readTraceSettings` | `GET /trace-settings` | — | The `Settings` *(U5 Functional Design, TC-Q14 A, RV137: the settings view, as `setTraceSettings`; BR-TC-11)* | `trace:configure` *(TC-Q1 A, RV135: `trace:configure` **or** `trace:read`, as OBS §8a `prd.md`:1211 and §10 :1517; BR-TC-10)* |
| `readTraces` | `POST /trace-reads` | As S5's | As S5's | `trace:read` |
| `registerDomain` | `POST /knowledge-domains` | Name | `KnowledgeDomain` | `memory:domain-manage` |
| `readDomains` | `GET /knowledge-domains`, `GET /knowledge-domains/{D}` | — | Domains | `memory:domain-manage`, or `memory:approve:{D}` for D |
| `listCandidates` | `GET /knowledge-domains/{D}/candidates` | Page | Candidates in D | `memory:approve:{D}` |
| `reviewCandidate` | `GET /memory/candidates/{id}` | — | `CandidateReview` (MEM FR-017) | `memory:approve:{D}` |
| `approveCandidate` | `POST /memory/candidates/{id}/approval` | Target tier | `ApprovalRecord`, or `not_settled` | `memory:approve:{D}` |
| `rejectCandidate` | `POST /memory/candidates/{id}/rejection` | Optional reason | `ApprovalRecord`, or `not_settled` | `memory:approve:{D}` |
| `readApprovalHistory` | `GET /knowledge-domains/{D}/approval-records` | Page | `ApprovalRecord`s | `memory:approve:{D}` |
| `recordEvalDomain` | `POST /eval/domains` | D | `EvalDomainRecord` | `eval:domain-manage` |
| `createDataset` | `POST /eval/datasets` | D | `Dataset` (open) | `eval:reference:{D}` |
| `addItem` | `POST /eval/datasets/{id}/items` | Input, reference, optional `citations[]` | `Item` | `eval:reference:{D}` |
| `setReference` | `POST /eval/items/{id}/reference` | Reference | `Item` | `eval:reference:{D}` |
| `freezeDataset` | `POST /eval/datasets/{id}/freeze` | — | `Dataset` (frozen) | `eval:reference:{D}` |
| `defineEvaluation` | `POST /eval/evaluations` | Datasets, criteria, evaluators, trials per task, method | `Evaluation` | `eval:define` |
| `requestComparison` | `POST /eval/comparisons` | As S5's | `Comparison` | `eval:compare` |
| `readEval` | `GET /eval/…` | Selection | As S5's | `eval:read`; `eval:reference-read` |

`grantToHuman` and `registerAgent` keep their shapes; they accept the widened identifiers (§4).

---

## 4. Permissions

**New accepted identifiers** (M2-FR-05):

| Identifier | Plane | Human-only | Agent-holdable |
|---|---|---|---|
| `trace:read` | OBS | No | Yes |
| `trace:configure` | OBS | **Yes** | — |
| `memory:write`, `memory:read`, `memory:propose` | MEM | No | Yes |
| `memory:domain-manage` | MEM | **Yes** | — |
| `memory:approve:{D}` (family) | MEM | **Yes, every member** | — |
| `eval:domain-manage`, `eval:define` | EVAL | **Yes** | — |
| `eval:reference:{D}` (family) | EVAL | **Yes, every member** | — |
| `eval:run`, `eval:score`, `eval:compare`, `eval:read`, `eval:reference-read` | EVAL | No | Yes |

A family member is accepted while its declaring plane answers *yes* for D (ID FR-015 v1.1); it is
human-only whatever D is (`components.md`, §3). The identifiers of *Out* operations
(`trace:read-sponsored`, `trace:remove`, `credential-health:read`, `memory:remove`,
`memory:inspect`, `eval:remove`) stay unaccepted.

---

## 5. Records, Errors

### Records (names and the facts they carry; fields *final in each unit*)

`SubmissionResult`, `Settings`, `TraceItem` (with class and stamped identifiers), `MemoryRecord`
(tier, scope, provenance, approval state, writer, domain, citations as references, attribution
reference), `Citation` (environment, trace, span; accepted under), `KnowledgeDomain`,
`CandidateReview`, `ApprovalRecord` (outcome, D, approver, captured grant provenance, *Decided by*,
time, attribution reference), `EvalDomainRecord`, `Dataset`, `Item` (with reference provenance),
`Evaluation`, `Run`, `Trial`, `Score`, `Comparison` (per criterion; coverage; held fixed; what
differed; discarded flags; run tally; method name and version).

### Errors

M1's codes are reused with their meanings: `malformed_request`, `unknown_field`,
`stamped_field_set`, `unsupported_contract_version`, `unknown_permission`, `human_only_permission`,
`credential_refused`, `credential_expired`, `forbidden`, `payload_too_large`, `unavailable`,
`internal_error`, and the envelope's. **Proposed new codes** *(final in the unit)*:

| Code | Status | When | Source |
|---|---|---|---|
| `citation_refused` | 400 | A cited span is absent **or** unreadable: one answer for both | MEM FR-010; EVAL FR-020 |
| `invalid_request` | 400 | A record rule after O8: Rule 1; a platform-set attribute supplied; a score from a principal the evaluation does not name; an offline trial not rooted in the binder's span | MEM FR-002, FR-005; EVAL FR-017 |
| `condition_not_met` | 409 | A named precondition fails: a record citing nothing proposed; D not registered or not active; not the writer; a frozen dataset changed; a second score on a trial; a comparison with fewer than two paired tasks or a run not closed. The Problem names the condition | MEM FR-012; EVAL FR-002, FR-008, FR-009 |
| `name_taken` | 409 | A domain name registered or recorded before in E | MEM FR-015; EVAL FR-001 |
| `not_settled` | 409 | The promotion-approval seam did not settle the act | MEM FR-018, FR-030 |

A failed pin, an internal query with no answer, or an attribution-store outage is `unavailable`
(503, `Retry-After`), never a pass (M2-NFR-12). **At span submission** *(run 2)*, `unavailable` is
the **availability failure** (OBS @ v1.1 FR-008, §9): an unavailable ingest, or the attribution
store under C-1; not a refusal ground; nothing is recorded, the attribution record included, and
no settings are returned (M2-FR-04, 12, 13; US-06). A body over span contract v1's body bound is
`payload_too_large`, checked first (M2-TECH-10; `errors.md` *Check order* step 1); a body that is
not JSON is `malformed_request` (`errors.md`). Both are refusals: nothing recorded, no settings.
Every code is U1's, unchanged; where an unparseable body ends and a malformed item begins is U4's
Functional Design (TD-FD-R1, drafted in RV48's audit entry). A grant naming a family member whose plane answers
*no* is `unknown_permission`; with **no answer**, `unavailable`. EVAL FR-019 is followed
literally (AD-A3 A): when Memory gives Eval no answer, Eval answers *no*, so that grant refuses as
`unknown_permission`.

---

## 6. Span Contract v1

**Where**: `contract/`, beside the wire contract, **its own version** (`spanContractVersion: 1`),
published under the same `contract-v{version}` tag (RA-Q2 A). Defined by OBS FR-004 to FR-006,
FR-009, FR-026 and §7a *Span Semantics*; ingest validates against it (OBS FR-008).

| Part | Design |
|---|---|
| **Version** | `spanContractVersion: 1`, declared on every submission. Ingest accepts the current and the previous version through a **published transition window**, its length set at NFR Requirements (OBS §14) |
| **Spans** | Agent invocation, model call, tool call, messaging send and receive, a platform-call span for each other SDK call to the platform (acquire, renew, subscribe, the trace read); **none** for span submission (OBS FR-004); and **continuation** spans (below) *(run 2)* |
| **Span identifiers** *(run 3)* | An emitter obligation: each span identifier it emits names **one span, never reused within its trace** (M2-FR-02; OBS @ v1.2 FR-004, `prd.md`:341; §7b obligation row, :986). The PRD places it in span contract v1 (FR-004, :341, "emits spans under span contract v1"; the K-1 row, :1794), so no new span contract version. Unlike v1's advisory emitter obligations (`contract/span-contract/v1/span-contract.md`:74, :277), ingest can see a reuse: the identity rule decides it. Ingest enforces the identity rule whatever the emitter does (§3; `component-methods.md` `ingest`). The text lands in span contract v1 §Obligations, added by U4 with its response schema (DO-11, RI3-Q2 A) |
| **Names, kinds, attributes** | By role, under the OpenTelemetry GenAI and messaging semantic conventions at **one pinned version**, chosen in the span contract's unit (intake N-2); M1's names kept unless that version renames them, each rename listed as breaking (OBS FR-026) |
| **Parenting** | Children of the received context; an ambient span becomes a link; an unparseable context makes a root; a batch links each received context, those beyond the span's links bound on its continuation spans (OBS FR-005; OBS @ v1.1 §7a §3) *(run 2)* |
| **Span events** | `decision`, `human_override`, `human_feedback` on the agent-invocation span, those beyond its events bound on its continuation spans *(run 2)*; names and times are structure, what they say is content (OBS FR-006) |
| **Reserved namespace** | A prefix the platform owns, proposed `soorma.` *(final in the unit)*: environment, logical agent, instance, class, content state, recorded at, contract version are stamped there at ingest; an item setting any is rejected (OBS FR-003) |
| **Structure and content** | The listed structure attributes, by namespace and role; every other attribute and event payload is content (OBS FR-010, §7a *The Structure/Content Line*) |
| **Sampling rule** | A deterministic rule over the trace identifier, the same in the SDK and at ingest; default: every trace. The mapping from a setting to keep or drop is part of the contract, defined in its unit; changing it is breaking (OBS FR-009, §14) |
| **Bounds** *(run 2)* | Span contract v1 states, and publishes with each span contract version, an **item bound** (items per submission, counted in **submission order**: depth first over resource group, scope group, span), a **member bound** on every member it defines (each value on its own; each repeated member's count: every attribute collection, on the item, its events and links, and its groups; the item's events and links) and a **body bound** (one submission's body size) (M2-FR-02; OBS @ v1.1 §7b *Submission Bounds*). **Values: not here.** They are set at the span contract unit's NFR Requirements (U2) and published with the version: that publication is the seam ingest (U4) and `soorma-sdk` read. The values must keep **the floor** (the body bound admits any single maximum-size well-formed item, counting only the members the contract defines), let **each bound admit one of each member a kind requires or names** (OBS GAP-SC-001-Q13 A), and let **group bounds admit any submission within the item bound**. A submission is judged under the bounds of the version it declares (`Soorma-Span-Contract-Version`, U1 BR-WC2-25) |
| **Beyond a bound** *(run 2)* | Items after the item bound, in submission order, are rejected per item with the reason ***beyond bound***, whatever their form; the items within it are judged as any item is, then sampled (OBS @ v1.1 §7b); of the items sampling keeps, the identity rule decides each in submission order, *already recorded*, *duplicate* or recorded, and the others spend no identity *(run 3; OBS @ v1.2 FR-008, `prd.md`:377; §7a *Item Identity*, :679 to :685)*. A member beyond its bound makes its item **malformed**. A body over the body bound refuses the submission whole (`payload_too_large`, §5). Names and placement are the units': the reason's wire name (SC-FD-A20) and where the item count is made (SC-FD-A17) are U2's Functional Design; ingest's order is U4's (M2-FR-12; US-06, US-07). *Answered (U2 Functional Design, RV55; `construction/span-contract/functional-design/business-rules.md` BR-SC-18)*: SC-FD-A17 A, U4 counts the item bound at ingest and U2 ships the order fixtures (`fixtures/submission-order/`); SC-FD-A20 A, the wire value is `beyond_bound` |
| **Continuation spans** *(run 2)* | A recognised kind, part of v1: an **Internal child of the span it continues**, named *continue* then the continued span's name, carrying in order the contract-named events or links beyond that span's count bound, each continuation within its own bounds; its start, end and status are the continued span's, and it carries no member the contract does not require of it. Otherwise an **ordinary item**: sampled, retained, pinned and read as any child is; a reader reads a span's events and links across its continuations. Changing what a continuation carries is breaking (M2-FR-02; OBS @ v1.1 §7a §1, §7b *Compatibility Policy*; US-06). How ingest recognises one is U2's Functional Design (SC-FD-A19). *Answered (U2 Functional Design, RV55; `construction/span-contract/functional-design/business-rules.md` BR-SC-33)*: SC-FD-A19 A, recognised by kind INTERNAL and a name beginning `continue ` |
| **What the SDK owes the bounds** *(run 2)* | Stated in the contract for `soorma-sdk` (OBS @ v1.1 FR-004, FR-024): bring a content value within its bound, keeping the item; leave out tenant attributes and unnamed events beyond a count, never a structure member or a contract-named event; put contract-named events and links beyond a bound on continuation spans; split each export under the item and body bounds; never retry an over-size body as it was. The server enforces every bound whatever the client does (M2-FR-17; US-28) |
| **Submission's wire format** | Decided in the wire contract's unit (RA-Q6 A). The lean, for `soorma-sdk` to plan around: an OTLP/HTTP JSON body, with soorma's per-item results and settings in a soorma-defined response |

---

## 7. Compatibility Proof (I7)

- A `0.1.0` client's M1 calls run against the `0.2.0` server unchanged (contract tests, and
  M2-FR-39's end-to-end proofs)
- A submission at the previous span contract version is accepted within the window, and refused
  after it
- The published bounds *(run 2)*: raising a value is compatible while the floor holds; lowering
  one is breaking, a new span contract version; a fixture at every member bound shows the floor,
  and the bounds admit one of each member each kind requires or names (M2-NFR-09; OBS @ v1.1 §7b
  *Compatibility Policy*, *Submission Bounds*; US-28)
- The span submission response *(run 3)*: *duplicate* and the *already recorded* count are
  additions, compatible because the rejection reasons are an open set every reader tolerates; a
  raw client meeting an unknown reason treats it as final (M2-FR-12; OBS @ v1.2 §7b *Compatibility
  Policy*, `prd.md`:1041; FR-024, :521; US-28)
- Fixtures for every new record are classified under `versioning.md`, *Fixture classification*
