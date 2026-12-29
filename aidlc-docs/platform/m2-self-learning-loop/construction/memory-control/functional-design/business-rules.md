# Business Rules: U6 `memory-control`

**Unit**: U6 `memory-control`, the control face of Memory (ticket soorma-core#66; depends on U3, U4, U5:
#63, #64, #65). NFR profile MEM §10 (M2-NFR-04).
**Answers applied**: RV177-Q1 to Q4 A (RV177, audit 2026-12-29T22:15:25Z), resolving MC-FD-1 to 4; MC-Q1 to MC-Q13 (RV174, audit 2026-12-29T20:34:06Z); MC-Q7 re-decided RV175-Q1 B and
MC-Q8's class specification RV175-Q2 A (RV175, audit 2026-12-29T20:47:10Z); RV176-Q1 A (correcting MC-Q2 A
and MC-Q3 A), RV176-Q2 A, RV176-Q3 A, RV176-Q4 A (RV176, audit 2026-12-29T21:01:50Z).
**PRDs**: MEM @ `prd-memory-v1.1` (`1758908`); ID @ `prd-identity-v1.1` (`f16e179`); PF @
`prd-platform-foundations-v1.4` (`3bba87f`); EVAL @ `prd-eval-v1.0` for GAP-MC-001. Each read with `git
show` at its tag.
**Gaps**: GAP-MC-001 and GAP-MC-002 (`../prd-gaps/specification-gaps.md`; soorma-prd#60, Open). Rules built
on their interim builds say so.
**Read with**: `domain-entities.md` (shapes), `business-logic-model.md` (flows), U3's and U5's business
rules, which this file cites and never restates.

Each rule names its implementation target and its verification target. "Step n" is the check order of
`contract/conventions/errors.md` (*Check order*). Test names are indicative; Code Generation fixes them.
**Status**: awaiting approval. §10's four open points are resolved (RV177); §11 lists U6's one addition to an earlier unit's package.

---

## 1. Knowledge domains (M2-FR-21, 28; MEM FR-015, FR-026; §7a *Knowledge Domain*)

| ID | Rule | Implementation | Verification |
|---|---|---|---|
| BR-MC-01 | **Register** (`registerDomain`, `POST /knowledge-domains`): body `{name}`, closed; step 6: the name against `DomainName` (U3's `DOMAIN_NAME`), else `malformed_request`, an undefined member `unknown_field`; step 9: `memory:domain-manage` in E (`evaluateHuman`), else `forbidden`; step 11: a name ever registered in E is `name_taken` (409) | `packages/memory` `registerDomain`; S2 edge | TC-MC-001, 010, 011 |
| BR-MC-02 | **The write**, one transaction: the attribution record (operation `registerDomain`, the human with the environment credential, target the domain), then the row (`active`, `registered_by`, `attribution_ref`); the unique key turns a concurrent duplicate into `name_taken`. Answer 200 with the `KnowledgeDomain` (as S2's `registerHuman`, BR-IC-19) | `registerDomain`; `0010` | Two concurrent registers of one name: one 200, one 409 |
| BR-MC-03 | **Never registered twice**: `knowledge_domains` rows are never deleted or renamed (no `DELETE` or `UPDATE` privilege on the name), so the rule holds for retirement later | `0010`; Infrastructure Design (grants) | The grants test |
| BR-MC-04 | **Read the list** (`GET /knowledge-domains`): under `memory:domain-manage`, every domain in E, each with state and registrant, ordered by name, cursor-paged (BR-MC-14). **A holder of only `memory:approve:{D}` members gets the domains whose member they hold**, paged (each D's record only, FR-015); a caller holding no member and not `memory:domain-manage` is `forbidden` (RV177-Q3 A) | `readDomains` | TC-MC-001; a holder of `approve:{Tax}` alone lists Tax only; a holder of neither: `forbidden` |
| BR-MC-05 | **Read one** (`GET /knowledge-domains/{D}`): a malformed D is `malformed_request` (a malformed name cannot exist, so nothing leaks); then `memory:domain-manage` or `memory:approve:{D}`, else `forbidden` **whether or not D exists** (FR-015; §10 *Failure Modes*). **A holder of `memory:domain-manage` reading an unregistered D gets 409 `condition_not_met`, reason `not_registered`** (step 11; that holder lists every domain anyway, so nothing leaks; RV177-Q4 A) | `readDomain` | TC-MC-002; a non-holder: the same `forbidden` for a present and an absent D; a `domain-manage` holder and an absent D: 409 `not_registered` |
| BR-MC-06 | **No agent reads or registers a domain**: S2 refuses an agent credential at step 2 (`credential_refused`), as for every S2 operation; `memory:domain-manage` is human-only (U3's list) | S2 edge (M1); `packages/authority/src/human-only.ts` | TC-MC-011 |
| BR-MC-07 | **`domainActive(E, D)`** answers `yes` exactly when D is registered and `active` in E, else `no`; it returns nothing of the record | `packages/memory` | Unit: registered, unregistered, another environment's |
| BR-MC-08 | **The grant-validity query** (FR-026; ID FR-015 v1.1): `FamilyValidity` for the `memory:approve:` family wraps `domainActive` in-process (MC-Q10 A) and maps a store failure to `no-answer`. `wiringUntilPlanes()` replaces `PLANE_NOT_BUILT` **for that family only**; `eval:reference:` keeps it until U8. U3's `checkGrantCeiling` turns `no` into `unknown_permission` and no answer within `FAMILY_CHECK_DEADLINE_MS` (1000 ms) into `unavailable`, unchanged | `packages/memory` `memoryFamilyValidity`; `services/control-gateway/src/runtime.ts` | TC-MC-003, 012 |
| BR-MC-09 | **The query writes no attribution record** (C-2); the grant writes its own, as U3 built it | — | TC-MC-003: the grant's record only |

## 2. Listing and review (M2-FR-24; MEM FR-017; §8a *List and review*)

| ID | Rule | Implementation | Verification |
|---|---|---|---|
| BR-MC-10 | **List** (`GET /knowledge-domains/{D}/candidates`): step 9 `memory:approve:{D}`, else `forbidden`; the `open` candidacies in D, **whatever their scope**, ordered by `proposed_at`, then id; cursor-paged | `listCandidates` | TC-MC-004 |
| BR-MC-11 | **Review** (`GET /memory/candidates/{id}`, `{id}` the **candidacy's** identifier, BR-MC-15a): the candidacy's D is read first, then `memory:approve:{D}`; an id absent in E, in another environment, or in a D the caller does not hold is `forbidden` alike (MC-Q5 A); a candidacy no longer `open`, in a held D, is 409 `condition_not_met`, reason `not_a_candidate`. The content is read only after both checks | `review` | TC-MC-004; an absent id and another domain's id: the same `forbidden` |
| BR-MC-12 | **What review shows** (FR-017; §10): content; tier (`episodic`); writer (logical agent, instance); the proposer's origin and chain, read from the proposal's attribution record (MC-Q4 A; Memory copies neither, §7a *Recoverability*); D; each citation as a reference, and, where `reachesSpan` passes for the reviewer's effective set, the span's structure, content and class, rendered by BR-MC-12a; the fixed widening statement. **Nothing is redacted or edited** (NT-2). **The `reachesSpan` check stays in review** (RV177-Q1 A, the review's condition): only a reached span is passed to the renderer; an unreached one is shown as its reference only | `review`; `packages/trace` (`reachesSpan`, U5; `renderSpans`, BR-MC-12a) | TC-MC-004: with a reaching trace read, the spans; **without, exactly the references and no rendered item**, and the renderer is not called for an unreached span |
| BR-MC-12a | **`renderSpans(tx, E, spans)`, an addition to U5's `packages/trace`** (RV177-Q1 A; §11 F-1): for the given span references, each recorded in E is returned rendered **as `readItems` renders an item** (as recorded, its numbers as stored, the seven `soorma.*` stamps appended, BR-TD-27); one not recorded in E is omitted. It runs **in the caller's transaction**, takes no reader, pages nothing, and **writes no attribution record**: the review's own record covers the read (BR-MC-45). It decides no authority | `packages/trace` (new export) | Unit: the rendering equals `readItems`' for the same item; no attribution record written; an unrecorded span omitted |
| BR-MC-12b | **The review's two conditions on BR-MC-12a** (RV177-Q1 A): (1) **every statement keys on E** (`environmentParams`); (2) **U5's existing functions and tests are unchanged**: `readItems`, `pin`, `release`, `isKept`, `reachesSpan`, `spanExists` and their tests are not edited; the shared rendering is reached without changing their behavior | `packages/trace` | (1) A span recorded only in E2, asked for in E: omitted, nothing rendered; (2) U5's `packages/trace` tests pass unchanged, and the Code Generation diff shows no edit to an existing export's behavior or to an existing test |
| BR-MC-13 | **No expiry** for a candidate in core (FR-017): nothing ages a candidacy | — | Review |
| BR-MC-14 | **Paging** (MEM §10 "Paged"; MC-Q11 A): every list is cursor-paged in U5's form: an opaque cursor bound to (E, the reader, the selection, the position), a bounded page; a cursor sent with another selection or by another reader is `malformed_request` at `/cursor`. Page bounds are NFR Requirements' | `packages/memory` | A tampered cursor: `malformed_request` |

## 3. Approve and reject (M2-FR-23, 25, 26; MEM FR-016, FR-018, FR-030; §12)

| ID | Rule | Implementation | Verification |
|---|---|---|---|
| BR-MC-15a | **The candidate paths carry the candidacy's identifier** (`/memory/candidates/{id}`; RV177-Q2 A): an act names exactly the candidacy reviewed, so a stale act after a rejection and re-proposal is 409 `condition_not_met`, `not_a_candidate`, never an act on the new candidacy | S2 edge; `review`, `approve`, `reject` | A record rejected and proposed again: an act on the first candidacy's id is `not_a_candidate` |
| BR-MC-15 | **Requests**: approve (`POST /memory/candidates/{id}/approval`) takes `{tier}`, `semantic` or `procedural`; reject (`POST /memory/candidates/{id}/rejection`) takes `{reason?}`, a string of at most 1024 characters, never interpreted (FR-032). Both closed: an undefined member is `unknown_field`, anything else `malformed_request` (step 6). Neither takes an environment or scope (O4; FR-027) | S2 edge | TC-MC-015: a caller-supplied scope refused |
| BR-MC-16 | **One transaction per act** (MC-Q6 A): the candidacy and its record are locked (`SELECT ... FOR UPDATE`, in E); then the authority (BR-MC-17), the state (BR-MC-18), grant provenance (BR-MC-19), the seam (BR-MC-20), the effects (BR-MC-21, 22), the attribution record, `COMMIT`. **Two humans acting at once serialize on the lock**; the second finds the candidacy settled (MEM §10) | `approve`, `reject` | TC-MC-014; two concurrent approvals: one 200, one 409 `not_a_candidate` |
| BR-MC-17 | **Authority at the act** (O3, O8; FR-018): the candidacy's D, then `evaluateHuman` for `memory:approve:{D}` **inside the transaction**, so a grant revoked during review denies the act; an absent or other-environment id, or an unheld D, is `forbidden` (MC-Q5 A). An agent never reaches this: S2 refuses its credential at step 2, and the permission is human-only. **Decided before the seam is called** (M2-FR-26) | `approve`, `reject` | TC-MC-008, 009: denied, the seam not called, nothing changed |
| BR-MC-18 | **Only a candidate is settled**: a candidacy not `open` is 409 `condition_not_met`, reason `not_a_candidate` (step 11, preconditions) | `approve`, `reject` | TC-MC-014 |
| BR-MC-19 | **Grant provenance, captured at the act** (FR-021; interim build of **GAP-MC-001**): U3's `grantProvenance(E, human, memory:approve:{D})` in the transaction; **every** grant holding the permission, as an ordered, non-empty list. An empty list refuses the act with `forbidden` | `approve`, `reject`; `packages/registry` (U3, unchanged) | TC-MC-005: a self-grant and another human's grant both appear, in order |
| BR-MC-20 | **The seam** (§12; MC-Q6 A; M2-FR-25): `settle(input)` with references and platform facts only, never content (§1.6), under a deadline of 1000 ms. A throw, no answer within the deadline, or **an answer in the other direction** (approved for a reject act, rejected for an approve act) is *not settled* (containment rows 2 and 7) | `approve`, `reject`; `seams/promotion-approval` | Unit: a test seam answering each outcome, throwing, hanging, answering the wrong direction; the input carries no content |
| BR-MC-21 | **Settled, approved** (FR-016, FR-018): in the one transaction, `tier` the stated tier; `scope` `environment`, `session_id` null (§7a: environment scope has no key; the writer stays); `approval_state` `approved`; the candidacy `approved`, `settled_at`; the approval record (BR-MC-31); the attribution record (operation `approveCandidate`). **Pins kept**: nothing is released. Answer 200 with the `ApprovalRecord` | `approve` | TC-MC-005: the record approved, semantic, environment-scoped; `isKept` true for each cited span |
| BR-MC-22 | **Settled, rejected**: `approval_state` `none`, `domain` and `current_candidacy` null; the candidacy `rejected`, `settled_at`, `reject_reason` (MC-Q8 C, interim build of **GAP-MC-002**); the approval record, outcome `rejected`; the release (BR-MC-27); the attribution record (operation `rejectCandidate`). Answer 200 with the `ApprovalRecord` alone (RV176-Q4 A). The record may be proposed again as a new candidacy | `reject` | TC-MC-006 |
| BR-MC-23 | **Not settled** (§12; FR-018): the transaction rolls back, so no transition, no approval record, no pin change; the act's attribution record is then written in its own transaction ("the act stays recorded by its attribution record", PF FR-025), with the identifier allocated before the seam was called and passed to it; answer 409 `not_settled`. If that record cannot be written: 503 `unavailable` (C-1) | `approve`, `reject` | TC-MC-013: the actor sees `not_settled`; the candidate unchanged; no approval record; one attribution record |
| BR-MC-24 | **The seam decides no authority** (§12; containment rows 1, 3, 5, 6, 8): it is called only after BR-MC-17 and BR-MC-18 pass; nothing it returns sets tier, scope, provenance, content or environment; it is invoked per environment with references in E only | `approve`, `reject` | Unit: a seam returning extra data changes nothing |
| BR-MC-25 | **Atomic** (FR-016): approval state, tier, scope, approval record and kept pins change together or not at all; a store failure rolls back whole and answers 503 `unavailable` | `approve`, `reject` | A failure injected after the approval record: nothing changed |
| BR-MC-26 | **Read-your-writes** for the acting human (MEM §10 *Consistency*): one store, the act committed before the answer; approval and rejection reach agents' recall when committed (the bound is NFR Requirements') | — | TC-MC-005: an immediate read shows the outcome |

## 4. Pins on rejection (M2-FR-22; MEM FR-014; RV175-Q1 B)

| ID | Rule | Implementation | Verification |
|---|---|---|---|
| BR-MC-27 | **The release runs under a savepoint** in the rejection's transaction: U5's `release(tx, E, {memory, candidacy id})`. On failure, `ROLLBACK TO SAVEPOINT`, set the candidacy's `release_pending`, and commit the rejection: **a failed release never blocks the transition** | `reject`; `packages/trace` (U5, unchanged) | Unit: a release failure injected; the rejection commits with `release_pending` true |
| BR-MC-28 | **Retried until done**: S2 sweeps `rejected` candidacies with `release_pending` **at start and on a fixed interval**, each in its own transaction (`FOR UPDATE SKIP LOCKED`, so replicas never collide): `release`, then `release_pending` false. A failure is logged and retried at the next interval. The interval and batch bounds are NFR Requirements' (RV175-Q1 B) | `packages/memory` `releasePending`; S2 runtime | Unit: a pending release done by the sweep; a failure left pending |
| BR-MC-29 | **No attribution record** for the release or the sweep: internal, no principal (C-2; U5's BR-TC-23) | — | The sweep writes none |
| BR-MC-30 | **Approval keeps the pins** under the approving candidacy's identifier; nothing in U6 releases an approved candidacy's pins (deprecation, which would, is *Out*) | `approve` | TC-MC-005 |

## 5. Approval records and the history (M2-FR-27; MEM FR-021, FR-022; §7a *Approval Record*)

| ID | Rule | Implementation | Verification |
|---|---|---|---|
| BR-MC-31 | **Every approval and rejection writes one approval record**: the record, the candidacy, the outcome, D, the approver, grant provenance (BR-MC-19), *Decided by* (`core.single-actor.v1`), the time, the attribution reference. §7a's attributes only (RV176-Q4 A) | `approve`, `reject`; `0010` | TC-MC-005, 006 |
| BR-MC-32 | **Immutable**: inserted only; the role has no `UPDATE` or `DELETE` on `approval_records`. Grant provenance is never resolved later, so a grant revoked afterwards changes nothing it shows (FR-021) | `0010`; Infrastructure Design | The grants test; TC-MC-007: records unchanged after a revocation |
| BR-MC-33 | **The domain's history** (`GET /knowledge-domains/{D}/approval-records`; FR-022): step 9 `memory:approve:{D}`, else `forbidden`; every approval record in D, ordered by `recorded_at`, then id, cursor-paged; each entry an unchanged `ApprovalRecord` plus an optional `rejectionReason` from its candidacy (RV176-Q4 A; interim build of GAP-MC-002) | `approvalHistory` | TC-MC-007; another domain's holder: `forbidden` |
| BR-MC-34 | **Reading with the record** (recall's half of FR-022) is U7's; reading under `memory:inspect` is *Out* (M2-FR-27) | — | — |
| BR-MC-35 | **Wire shape** (GAP-MC-001's cost): `ApprovalRecord.grantProvenance` is an array; a single grant is a list of one | S2 contract | Contract test: the schema's array |

## 6. The seam package (M2-FR-25, PI-Q1 B; MC-Q9 A)

| ID | Rule | Implementation | Verification |
|---|---|---|---|
| BR-MC-36 | `seams/promotion-approval`: **types only**, `private: true`, permissively licensed (`seams/LICENSE`), beside `seams/policy-decision` and `seams/identity-resolution`: `PromotionApproval { settle(input): Promise<Settlement> }` and its input and answer types (domain-entities §1.6) | `seams/promotion-approval` | Build; no runtime code in the package |
| BR-MC-37 | **The built-in default** `singleActorDefault` lives in `packages/memory`: every authorized act settles in its own direction; identifier `core.single-actor.v1`, written as *Decided by* | `packages/memory` | Unit |
| BR-MC-38 | **No configuration selects an implementation** (PI-Q1 B): S2 wires the default; tests inject a test seam through the package's dependencies, never through configuration | `packages/memory`; S2 runtime | Review; TC-MC-013 uses an injected seam |

## 7. Data-access functions for U7 and the fixture rule (MC-Q3 A as corrected by RV176-Q1 A)

| ID | Rule | Implementation | Verification |
|---|---|---|---|
| BR-MC-40 | **`insertAgentRecord(tx, E, {tier, scope, sessionId?, content, writer: {registration, instance}, citations?: [{traceId, spanId, acceptedAt}], attributionRef})`** writes an agent-written record, approval state `none`, with its citations. Record rules only: tier working or episodic; scope session or agent, with the session key exactly for session scope; citations only on an episodic record; each cited span recorded in E (`spanExists`, U5). A refusal is a typed outcome, nothing written. **Authority (`memory:write`, the trace read reaching each span) stays U7's** | `packages/memory` | U6's tests write every candidate through it, on spans submitted through U4 |
| BR-MC-41 | **`openCandidacy(tx, E, {record, domain, proposalAttributionRef})`** locks the record; it must be agent-written, episodic, approval state `none`, with at least one citation, each still recorded in E; D active (`domainActive`). It inserts the `open` candidacy, sets the record `candidate` with D and `current_candidacy`, and pins the record's citations under `{plane: 'memory', id: candidacy id}` through U5's `pin` in the same transaction; `absent` refuses and rolls back (no candidate without its pins, FR-014). A refusal is a typed outcome. **The writer-is-proposer check and the proposer's reach stay U7's** | `packages/memory`; `packages/trace` `pin` (U5) | U6's tests open every candidacy through it |
| BR-MC-42 | **The fixture rule**: U6's tests never write a memory row by SQL around these functions. If U7 needs the record shape (domain-entities §1) or these signatures changed, that is a change to U6's approved work: a stop, raised to the human | — | Review at Code Generation; U7's design |

## 8. Isolation, attribution and the inherited gaps

| ID | Rule | Implementation | Verification |
|---|---|---|---|
| BR-MC-44 | **Isolation** (MEM §6, FR-027; I1): every U6 statement keys on the environment triple; S2 serves one environment; another environment's credential is refused (O4); a candidacy id from another environment answers `forbidden` like an absent one; the seam and the validity query run per environment | `packages/memory` (`environmentParams`) | TC-MC-015, per access path (I1) |
| BR-MC-45 | **Attribution** (MEM §10 *Auditability*; PF FR-025; I4): every principal's operation, reads included, writes one attribution record in its transaction (register, list domains, read a domain, list, review, approve, reject, history; an unsettled act per BR-MC-23); if it cannot be written, 503 `unavailable` and nothing done or returned (C-1, M1 GAP-ET-001, soorma-prd#31) | `packages/memory`; `@soorma/attribution` | One record per operation; a failed record fails it |
| BR-MC-46 | **Internal paths write none** (C-2, M1 GAP-INT-009, soorma-prd#28): the validity query, grant provenance, the proposal attribution read, pin, release and the sweep | — | Counted in the tests above |
| BR-MC-47 | **Permission validity** (C-3, M1 GAP-INT-006, soorma-prd#24): U6 supplies the plane-declared family's validity only; tenant-defined permissions stay refused, as U3 built it | `runtime.ts` | TC-MC-003, 012 |

## 9. Store roles (to Infrastructure Design, MC-Q13 A)

| ID | Rule | Implementation | Verification |
|---|---|---|---|
| BR-MC-50 | S2 (`soorma_env_app`) gets exactly what U6's operations and sweep call: `SELECT, INSERT` on `knowledge_domains` and `approval_records`; `SELECT, UPDATE` on `memory_records` and `memory_candidacies` (the settling columns); `SELECT` on `memory_citations`; `UPDATE` on `trace_pins` for release (U5's BR-TC-24: "U6: S2 release"); no `DELETE` or `TRUNCATE` anywhere | `0010` | The grants test |
| BR-MC-51 | Whether S5 (`soorma_env_plane`) gets now what U7's `write` and `propose` will call is Infrastructure Design's question (as TC-Q2 asked for U5) | Infrastructure Design | — |

## 10. Open points (stop before committing; RV176 step 3): resolved by RV177

| ID | Point | Kind | Recommendation | Resolution |
|---|---|---|---|---|
| MC-FD-1 | **How review reads the cited spans.** `packages/trace` has no function to render given spans: `readItems` reads a trace or a window, pages, runs its own transaction and writes its own `readTraces` attribution record | Silent; a change to U5's package | Add one internal function to `packages/trace` that renders given span references recorded in E as `readItems` renders them, in the caller's transaction, writing no attribution record (the review's own record covers the read). Additive; U5's functions and tests unchanged | **Resolved**: RV177-Q1 A, with the review's two conditions (BR-MC-12, 12a, 12b) |
| MC-FD-2 | **Which identifier the candidate paths carry** (`/memory/candidates/{id}`): the candidacy's or the record's | Silent | The candidacy's: an act names exactly the candidacy reviewed, so a stale act after a re-proposal is `not_a_candidate` rather than acting on the new candidacy | **Resolved**: RV177-Q2 A (BR-MC-15a) |
| MC-FD-3 | **The domain list for a holder of only `memory:approve:{D}` members** (FR-015: "D's record only") | Silent | The list answers the domains whose member the caller holds, paged; a caller holding neither any member nor `memory:domain-manage` is `forbidden` | **Resolved**: RV177-Q3 A (BR-MC-04) |
| MC-FD-4 | **One domain, an unregistered D, read by a holder of `memory:domain-manage`** (no `not_found` code; FR-015's "whether or not D exists" binds non-holders only) | Silent | 409 `condition_not_met`, reason `not_registered`: the holder lists every domain anyway, so nothing leaks | **Resolved**: RV177-Q4 A (BR-MC-05) |

## 11. Changes to earlier units' packages

| ID | Package (unit) | Change | Why | Bound |
|---|---|---|---|---|
| F-1 | `packages/trace` (U5 `trace-control`; U4 `trace-data`) | **Addition**: one internal export, `renderSpans(tx, E, spans)` (BR-MC-12a), reusing the item rendering `readItems` uses | Review shows each reached cited span's structure, content and class (MEM FR-017); `readItems` reads a trace or a window in its own transaction and writes a `readTraces` attribution record (`read.ts`:215, :277, :293) | RV177-Q1 A: foreseen; design text only this round, no code. BR-MC-12b's two conditions; nothing in U5's or U4's approved design text changes |
