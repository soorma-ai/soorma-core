# Component Methods: soorma-core M2

**Stage**: Application Design (comprehensive)
**Revised**: 2026-12-21 (run 2, re-opened by PRD re-intake run 2; OBS @ `prd-observability-v1.1`):
scoped per prd-intake.md Step 9.6 to what requirements.md run 2 and stories.md run 2 change; every
revised line is marked *(run 2)*
**Revised**: 2026-12-24 (run 3, re-opened by PRD re-intake run 3, RV101; OBS @ `prd-observability-v1.2`):
scoped to what requirements.md run 3 and stories.md run 3 change (the identity rule, GAP-TD-001);
every revised line is marked *(run 3)*, citing OBS `prd.md` lines at the tag
**Notation**: TypeScript-style signatures; `E` is an environment reference (organization, project,
environment), always taken from the presenting credential (O4) or, on an internal path, from the
record or request it serves (MEM FR-027; EVAL FR-022). Types are named, not defined: shapes are
Functional Design's and the contract unit's. **Business rules are Functional Design's**; each
method lists the requirement it serves.

Every method that reads or writes a plane's records takes `E` and touches only E's rows. Every
method on an internal path takes no principal and writes no attribution record (#28's work-around,
M2-FR-04).

---

## 1. Perimeter and Identity (changed M1 components)

### P3 `packages/authority`
| Method | In → Out | Purpose | Requirements |
|---|---|---|---|
| `isHumanOnly(identifier)` | `string → boolean` | The human-only class by shape (`components.md`, §3); reads nothing | M2-FR-05; check (a) |
| `checkRegistration(standing, rebroadening, sponsorHeld)` *(M1, changed)* | `→ ok \| refusal` | Calls `isHumanOnly` on every identifier first; then acceptance (P4); then the sponsor ceiling | M2-FR-05; PF FR-016 |
| `evaluate(request, facts)` *(M1, changed)* | `→ allowed \| denied(reason)` | Refuses `human_only_permission` by `isHumanOnly` before containment | M2-FR-26; MEM FR-018 |
| `evaluateHuman(credential, required)` *(M1)* | `→ allowed \| denied` | Unchanged; used by every new S2 operation | M2-FR-04 |

### P4 `packages/registry`
| Method | In → Out | Purpose | Requirements |
|---|---|---|---|
| `accept(identifier)` *(M1 `isAcceptedIdentifier`, changed)* | `→ 'flat' \| {family, parameter} \| 'unknown'` | Flat identifiers matched literally (M1's nine and M2's declared ones); family members by prefix; anything else unknown (#24) | M2-FR-05 |
| `interface FamilyValidity` | `isValid(E, parameter) → 'yes' \| 'no' \| 'no-answer'` | Implemented by the declaring plane: `packages/memory` for `memory:approve`, `packages/eval` for `eval:reference`; wired in by the service | M2-FR-05, 10, 28, 37; ID FR-015 |
| `checkGrantCeiling(E, permissions, validity)` | `→ ok \| unknown(identifier) \| no-answer` | For `grantToHuman`: flat accepted, or a family member whose plane answers *yes*; *no* and no answer refuse | M2-FR-10; MEM FR-026; EVAL FR-019 |
| `grantProvenance(E, principal, permission)` | `→ {grantId, grantedBy, grantedAt, selfGrant} \| none` | Internal read of the grant a human acts under, for Memory's approval records and Eval's reference provenance | M2-FR-27, 31; MEM FR-021; EVAL FR-003 |

### P7 `packages/attribution`
| Method | In → Out | Purpose | Requirements |
|---|---|---|---|
| `recordAttribution(E, record)` *(M1)* | `→ reference` (fails closed) | New operation names; actor shapes: `instance` (span submission: no chain, no origin), `agent` (chain, origin), `human` | M2-FR-03, 04 |

### P10 `packages/org-identity`
| Method | In → Out | Purpose | Requirements |
|---|---|---|---|
| `registerHuman(org, request, actor, coverage)` | `→ {principal, enrollmentMaterial}` | Creates a `pending` principal holding nothing, with single-use enrollment material returned once; writes the organization-scoped attribution record | M2-FR-06, 07, 09; ID FR-002, FR-007, FR-018 |

### `packages/env-store`
| Method | In → Out | Purpose | Requirements |
|---|---|---|---|
| Migrations after `0006` | — | Plane tables; per-plane role grants; `0005`'s constraint widened to span submission by a new migration | M2-FR-03; M2-TECH-05 |

---

## 2. Seams

### `seams/promotion-approval` (type-only, unpublished)
| Method | In → Out | Purpose | Requirements |
|---|---|---|---|
| `settle(input)` | `{environment, candidate, domain, act: approve(tier) \| reject(reason?), actingHuman, actAttribution, writerAgent, writerSponsor, proposerAttribution} → 'settled-approved' \| 'settled-rejected' \| 'not-settled'` | Called only after the act is authorized; references and platform facts, never content; no answer is `not-settled` | M2-FR-25; MEM FR-030, §12 |

---

## 3. `packages/trace` (Observability)

| Method | In → Out | Purpose | Requirements |
|---|---|---|---|
| `ingest(E, instance, submission)` | `{declaredVersion, items[]} → {recorded, rejected[{item, reason}], droppedBySampling, alreadyRecorded, settings}` *(run 3)*; or **refused** (no settings) or **`unavailable`** (no settings) *(run 2)* | Called by S5 after its refusal checks in `errors.md`'s *Check order*: the body bound first (`payload_too_large`, M2-TECH-10), then the credential-only checks and the versions; an unparseable body is `malformed_request`, its place and its line against a malformed item U4's (TD-FD-R1). Items after span contract v1's item bound, in submission order, rejected *beyond bound* whatever their form; per-item validation of the rest under the declared version (a member beyond its bound is malformed); reserved-namespace refusal; stamping; class `asserted`; sampling and capture applied; continuation spans recorded as ordinary items *(run 2)*. Then **the identity rule**, over the items sampling keeps, per item, in submission order *(run 3; OBS @ v1.2 FR-008, `prd.md`:377; §7a *Item Identity*, :661 to :704)*: one item per identity (E, trace, span), the first recorded wins, no recorded item rewritten (:663 to :666); an item whose identity is recorded or spent in E is a **repeat** when the recorded item is asserted, its stamped logical agent submits the later item (from any of its instances; the logical agent from the credential, I3) and the agent-asserted structure matches (the structure set less the reserved namespace; stamps and content never compared) (:667 to :674): counted *already recorded*, nothing written, the first submitter's instance stamp kept (:702); otherwise rejected *duplicate* (:675 to :678); within one submission a later item meets the earlier items the submission records, and a malformed earlier item records nothing (:679 to :682); a malformed, reserved-attribute, beyond-bound or sampled-out item spends no identity (:683 to :685); keyed on E (:703). How an identity is kept spent, and the store's own uniqueness, are U4's Functional Design (BR-TD-20) *(run 3)*. Writes the items and P7's one record in **one transaction** in E's store (M1's pattern, `packages/attribution/src/record.ts`), so a refused submission, or an availability failure (C-1), records nothing, the attribution record included *(run 2)* | M2-FR-02, 04, 11 to 13; M2-TECH-10; OBS FR-002, FR-003, FR-007 to FR-011; OBS @ v1.1 FR-008, §7b, §9 *(run 2)*; M2-FR-17, M2-NFR-01; OBS @ v1.2 FR-001, FR-008, FR-011, FR-023, §7a *Item Identity*, §9 *Failure Modes* *(run 3)* |
| `settings(E)` / `setSettings(E, human, change, effectiveFrom)` *(U5 Functional Design, TC-Q13 A, RV137: no `effectiveFrom` input; the effective time is the platform's, S2's time read under the environment's write lock, as OBS §7a `prd.md`:748, :791; `construction/trace-control/functional-design/business-rules.md` BR-TC-03, 07)* | `→ {sampling, capture}` | Read and set; never retroactive | M2-FR-13, 14; OBS FR-009, FR-010, FR-018 |
| `readItems(E, selection, reader)` | `→ page of items` | The human's and the agent's reads, filtered to what the reader's trace read reaches | M2-FR-15; OBS FR-016, FR-017 |
| `reachesSpan(E, span, effectiveSet)` | `→ boolean` | The one *reaches* answer: a trace read contained in the effective set reaches the span (asked through P11). Used by Memory and Eval | M2-FR-17, 19, 37; OBS FR-022 |
| `spanExists(E, span)` | `→ boolean` | For citation checks; combined with `reachesSpan` into one answer by the caller | MEM FR-010; EVAL FR-020 |
| `pin(E, spans[], citingRecord)` / `release(E, citingRecord)` | `→ ok \| failed` *(U5 Functional Design, TC-Q6 A, RV135: `pin` answers `pinned` or `absent` (nothing created when any span is unrecorded in E) and throws `unavailable` on a store failure; `release` is internal, releases every held pin of the citing record, and releasing none is not an error; `construction/trace-control/functional-design/business-rules.md` BR-TC-19 to 24)* | Pins each span and its ancestors, in the caller's transaction; release is retried until done | M2-FR-16; OBS FR-013 |
| `traceFactsForEval(E, trace)` | `→ {rootSubmittingInstance, actingAgents[], ingested}` | Eval's internal read: binding facts only, never content | M2-FR-17, 33; OBS FR-025; EVAL FR-018 |

---

## 4. `packages/memory` (Memory)

| Method | In → Out | Purpose | Requirements |
|---|---|---|---|
| `write(E, agent, record)` | `{tier: working \| episodic, scope: agent, content, citations?[]} → reference` | Rule 1; platform-set attributes refused if supplied; citations checked and recorded *accepted under* | M2-FR-18, 19; MEM FR-002, FR-005, FR-006, FR-010 |
| `recall(E, agent, query?, filters?, bound)` | `→ ranked records with provenance and approval records` | Reach first, then `Ranker.rank` | M2-FR-20; MEM FR-008 |
| `interface Ranker` | `rank(query, reachable[]) → ordered references` | Default: PostgreSQL full-text ranking | RA-Q4 A |
| `registerDomain(E, human, name)` / `readDomains(E, human)` / `readDomain(E, human, D)` | `→ domain \| list \| denied` | Register under `memory:domain-manage`; reads by grant | M2-FR-21; MEM FR-015 |
| `domainActive(E, D)` | `→ 'yes' \| 'no'` | Internal: for `FamilyValidity` and Eval's domain query | M2-FR-28; MEM FR-026, FR-028 |
| `FamilyValidity` for `memory:approve` | `isValid(E, D)` | `domainActive` behind P4's interface | M2-FR-05, 28 |
| `propose(E, agent, record, D)` | `→ candidate \| refusal(condition)` | Cites at least one reachable span; D active; pins held atomically | M2-FR-22, 23; MEM FR-012, FR-014 |
| `listCandidates(E, human, D)` / `review(E, human, candidate)` | `→ list \| review view` | Review shows content, tier, writer, proposer's origin and chain, citations (spans under the reviewer's reach), the scope statement | M2-FR-24; MEM FR-017 |
| `approve(E, human, candidate, tier)` / `reject(E, human, candidate, reason?)` | `→ approved \| rejected \| not-settled` | After authorization: `settle` through the seam; the transition, approval record and pins atomically | M2-FR-25, 23, 27; MEM FR-016, FR-018 |
| `singleActorDefault` | implements `PromotionApproval` | Every authorized act settles in its own direction; stable *Decided by* identifier | M2-FR-25; MEM FR-030 |
| `approvalHistory(E, human, D)` | `→ approval records` | Under `memory:approve:{D}` | M2-FR-27; MEM FR-022 |
| `promotedForEval(E, window)` | `→ approval records in E between two times` | Eval's internal read for *what differed* | M2-FR-28; MEM FR-028 |

---

## 5. `packages/eval` (Eval)

| Method | In → Out | Purpose | Requirements |
|---|---|---|---|
| `recordDomain(E, human, D)` | `→ domain record \| refusal` | Asks `packages/memory.domainActive`; name never recorded before | M2-FR-30; EVAL FR-001 |
| `FamilyValidity` for `eval:reference` | `isValid(E, D)` | *yes* only if Eval's record and Memory's D are both active; *no* on no answer from Memory | M2-FR-37; EVAL FR-019 |
| `createDataset(E, human, D)` / `addItem(E, human, dataset, input, reference, citations?[])` / `setReference(E, human, item, reference)` / `freeze(E, human, dataset)` | `→ dataset \| item \| frozen` | Humans only; reference provenance from P4's `grantProvenance`; items drawn from a run cite and pin spans | M2-FR-31; EVAL FR-002 to FR-004, FR-020, FR-021 |
| `defineEvaluation(E, human, definition)` | `{datasets[], criteria[], evaluators[], trialsPerTask, method} → evaluation` | Immutable | M2-FR-32; EVAL FR-005 |
| `startRun(E, agent, evaluation, evaluatedAgent, declaredVersion)` / `bindTrial(E, agent, run, item, trace)` / `closeRun(E, agent, run)` | `→ run \| trial \| closed` | Offline; binding checked through `traceFactsForEval`; pending, present, missing | M2-FR-33; EVAL FR-006, FR-007 |
| `submitScore(E, principal, trial, values, rationale?, citations?[])` | `→ score \| refusal` | Named evaluators only; once per evaluator per trial | M2-FR-34; EVAL FR-008 |
| `compare(E, principal, baseline, candidate, confidence)` | `→ comparison` | Server-side by the evaluation's method; *what differed* through `promotedForEval` | M2-FR-35; EVAL FR-009, FR-010 |
| `interface ComparisonMethod` | `compute(pairs, confidence) → per-criterion result` | Registry, named and versioned; `default-v1` (paired t-interval) | M2-FR-35; EVAL FR-010 |
| `read(E, reader, selection)` | `→ records filtered by eval:read, eval:reference-read, trace and memory reach` | No laundering | M2-FR-36; EVAL FR-013, FR-014 |

---

## 6. Services' Entry Points

Each operation's surface, face and authority path is in `services.md`, §2; its contract shape in
`contract-design.md`. Services hold no business rules: each entry point runs its perimeter path,
calls one package method, and records attribution.
