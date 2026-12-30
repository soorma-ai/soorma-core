# Test Specifications (Narrative): memory-control

**Unit**: `memory-control` (U6, `inception/application-design/unit-of-work.md`)  
**Unit abbreviation**: MC = memory-control  
**Scope**: happy-path-negative (happy path; invalid input, missing data, unauthorized access), as recorded in `aidlc-state.md`  
**Derived from**: `aidlc-docs/platform/m2-self-learning-loop/inception/application-design/unit-of-work.md` and `aidlc-docs/platform/m2-self-learning-loop/inception/requirements/requirements.md` only  
**Generated**: inception pass, 2026-12-19. IDs are permanent  
**Enriched**: construction pass, 2026-12-30 (RV190), from `construction/memory-control/functional-design/`, `construction/memory-control/nfr-requirements/` and `construction/memory-control/infrastructure-design/` only (qa-test-cases 2.5; NFR Design skipped, MC-Q13 A). TC-MC-001 to 015 refined in place: each gains a **Construction detail** paragraph with the codes, shapes, wire names and values the business rules (BR-MC-nn), NFR requirements (NFR-MC-nn) and infrastructure decisions (D-ID-MC-nn) fix, and construction references; their inception text, IDs and forward links are unchanged (2.9, 2.11), except TC-MC-015's step 2, changed by MC-QA-2 B (RV191). TC-MC-016 to 034 added, each marked *(construction pass)*, forward-linked to `construction/memory-control/code/` (2.10). Timing, overload, deadline, memory, durability-restart, concurrency and availability-failure checks (NFR-MC-01 to 03, 06, 07, 12 to 16, 18, 19; BR-MC-02's and BR-MC-16's concurrent calls; BR-MC-23's and 45's attribution failure; BR-MC-25's injected store failure; BR-MC-27 and 28's failed release and the sweep; D-ID-MC-05) stay in those artifacts' verification columns: they are boundary, load and failure-injection scenarios, outside the happy-path-negative scope, as at U3's to U5's passes. Open points MC-QA-1 to 3 answered at RV191 (MC-QA-1 A, MC-QA-2 B, MC-QA-3 A). The change log is `enrichment-delta.md` (git-ignored)  
**Cases**: 34 (12 happy path, 22 negative) *(construction pass; inception: 15, 7 happy path, 8 negative)*

## Common Fixtures

Every case runs against the **local stack** (M2-NFR-11) unless it says otherwise. Names used
throughout:

| Name | Meaning |
|---|---|
| **E**, **E2** | Two environments of the organization, each with its own store |
| **H** | E's Admin and developer, a human |
| **S** | The second human (the domain expert), registered by U3 |
| **L** | A human holding only another domain's authority (`Legal`) |
| **A**, **R**, **B** | The working agent, the reflecting agent and the memory-using agent, each registered autonomous |
| **N**, **V** | The runner agent and a named evaluator |
| **Tax**, **Legal** | Knowledge domains |
| **raw call** | A request made without the SDK, conforming to the wire contract (M2-FR-39) |

Values not fixed at Inception (bounds, windows, error codes) are named, not numbered. Each
unit's construction pass fixes them.

*(construction pass)* On the wire, Tax and Legal are the `DomainName`s `tax` and `legal`
(`/^[a-z][a-z0-9._-]*$/`, 1 to 64 characters), and a permission names them so: `memory:approve:tax`.

---

### TC-MC-001 — A human registers a knowledge domain and reads it

**Context**: Knowledge domains scope approval authority. A holder of `memory:domain-manage` registers one under a name never registered before in E. Covers M2-FR-21.

**Scenario**: Admin H, holding `memory:domain-manage`, registers Tax and lists domains.

**Preconditions**:
- H holds `memory:domain-manage` in E

**Steps**:
1. H registers Tax
2. H lists the domains

**Expected outcome**: Tax exists and is active, and the list shows it.

**Construction detail** *(construction pass, RV190)*: H calls `POST /knowledge-domains` on E's S2 with `{"name":"tax"}`: **200** with a `KnowledgeDomain`, `name` `tax`, `state` `active`, `registeredBy` H and its `attribution` reference (wire names fixed at Code Generation). The write is one transaction: the attribution record (operation `registerDomain`, actor H, target the domain), then the `knowledge_domains` row (`active`, `registered_by` H). `GET /knowledge-domains` under `memory:domain-manage` answers 200 with a page whose `items` hold every domain in E, ordered by name, each with its state and registrant, `tax` among them; `limit` absent means 512 (NFR-MC-09). The read writes one attribution record (`readDomains`). `memory_domain.registered` is logged, H by pseudonym only.

**Scope**: happy-path · **Priority**: High

**Source**: memory-control / M2-FR-21  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/memory-control/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U6); `inception/requirements/requirements.md` §3; construction pass: `construction/memory-control/functional-design/business-rules.md` BR-MC-01, 02, 04, 45; `construction/memory-control/functional-design/domain-entities.md` §1.5, §2; `construction/memory-control/nfr-requirements/nfr-requirements.md` NFR-MC-09; `construction/memory-control/infrastructure-design/infrastructure-design.md` §10, D-ID-MC-07

---

### TC-MC-002 — A holder of memory:approve:{D} reads D's record

**Context**: A holder of `memory:approve:{D}` reads D's record. Covers M2-FR-21.

**Scenario**: S, holding `memory:approve:{Tax}`, reads Tax.

**Preconditions**:
- MC-001 has run
- S holds `memory:approve:{Tax}`

**Steps**:
1. S reads Tax's record

**Expected outcome**: S receives Tax's record.

**Construction detail** *(construction pass, RV190)*: S, holding `memory:approve:tax` and not `memory:domain-manage`, calls `GET /knowledge-domains/tax`: **200** with tax's `KnowledgeDomain` (`state` `active`, `registeredBy` H). The read writes one attribution record.

**Scope**: happy-path · **Priority**: Medium

**Source**: memory-control / M2-FR-21  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/memory-control/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U6); `inception/requirements/requirements.md` §3; construction pass: `construction/memory-control/functional-design/business-rules.md` BR-MC-05, 45; `construction/memory-control/functional-design/domain-entities.md` §2

---

### TC-MC-003 — The grant-validity query lets memory:approve:{Tax} be granted

**Context**: Memory answers the ceiling check: yes exactly while D is registered and active. This wires the real validity into U3's grant path. Covers M2-FR-28; M2-FR-10.

**Scenario**: H grants S `memory:approve:{Tax}` through U3's path.

**Preconditions**:
- MC-001 has run
- H holds `grant:human` in E

**Steps**:
1. H grants S `memory:approve:{Tax}`

**Expected outcome**: The grant succeeds. The validity query wrote no attribution record; the grant is attributed.

**Construction detail** *(construction pass, RV190)*: H calls `POST /grants` (`grantToHuman`) granting S `memory:approve:tax`: **200**. U3's `checkGrantCeiling` calls `memoryFamilyValidity`, which wraps `domainActive(E, tax)` in process: `yes`, tax being registered and `active` in E. `wiringUntilPlanes()` replaces `PLANE_NOT_BUILT` for the `memory:approve:` family only; `eval:reference:` keeps it until U8. The attribution records the call writes are exactly the grant's own: the validity query writes none.

**Scope**: happy-path · **Priority**: High

**Source**: memory-control / M2-FR-28; M2-FR-10  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/memory-control/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U6); `inception/requirements/requirements.md` §3; construction pass: `construction/memory-control/functional-design/business-rules.md` BR-MC-07 to 09, 46, 47; `construction/memory-control/nfr-requirements/nfr-requirements.md` NFR-MC-19; `construction/memory-control/infrastructure-design/infrastructure-design.md` §11

---

### TC-MC-004 — A domain holder lists and reviews a candidate

**Context**: Review shows what approval would do: content, tier, writer, the proposer's origin and chain, D, citations with each span under the reviewer's reach, and the scope statement. Covers M2-FR-24.

**Scenario**: S lists Tax's candidates and reviews one. The candidate is a fixture, written through U6's own data-access functions into U6's record shape, citing real spans pinned through U5 (fixture rule).

**Preconditions**:
- MC-003 has run
- A fixture candidate in Tax cites two spans S's trace read reaches

**Steps**:
1. S lists the candidates in Tax
2. S reviews the fixture candidate

**Expected outcome**: The list shows the candidate. The review shows its content, tier, writer, proposer's origin and chain, D, its citations with each span's structure, content and class, and the statement that approval makes it environment-scoped.

**Construction detail** *(construction pass, RV190)*: The fixture candidate is written by the test as the store's owner (D-ID-MC-03) through `insertAgentRecord` (an `episodic` record, scope `agent`, writer A's registration and instance, two citations of spans A's instance submitted through U4 on S5) and `openCandidacy` (domain `tax`, a proposal attribution reference), which pins both spans under `{plane: 'memory', id: <candidacy id>}` through U5's `pin` in the same transaction; no memory row is written by SQL. S holds `trace:read` in E, so `reachesSpan` passes for both spans. `GET /knowledge-domains/tax/candidates` answers **200**, `items` the `open` candidacies in tax ordered by `proposedAt`, then id, each a `CandidateSummary` (the candidacy's `id`, `record`, `domain`, `proposedAt`, `tier` `episodic`, `writer` `{logicalAgent, instance}`). `GET /memory/candidates/{id}`, `{id}` the candidacy's, answers **200** with a `CandidateReview`: `content` as written, nothing redacted; `tier` `episodic`; `writer`; `proposer` `{origin, chain}`, read from the proposal's attribution record; `domain` `tax`; `citations`, both, in (trace, span) order, each `{traceId, spanId, item}`, the `item` rendered by `renderSpans` as `readItems` renders it (as recorded, its numbers as stored, the seven `soorma.*` stamps appended); and `widening`, the fixed statement that approval makes the record environment-scoped, readable by every agent in E holding `memory:read`. The review takes S2's one trace-read permit. Each call writes one attribution record (the review's operation `reviewCandidate`); `renderSpans` writes none.

**Scope**: happy-path · **Priority**: High

**Source**: memory-control / M2-FR-24  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/memory-control/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U6); `inception/requirements/requirements.md` §3; construction pass: `construction/memory-control/functional-design/business-rules.md` BR-MC-10 to 12b, 14, 15a, 40 to 42, 45; `construction/memory-control/functional-design/domain-entities.md` §1, §2; `construction/memory-control/nfr-requirements/nfr-requirements.md` NFR-MC-09, 11, 12; `construction/memory-control/infrastructure-design/infrastructure-design.md` D-ID-MC-03

---

### TC-MC-005 — A domain holder approves a candidate, with grant provenance captured

**Context**: Approval goes through the promotion-approval seam's single-actor default and is atomic across state, tier, scope, approval record and kept pins. Covers M2-FR-25; M2-FR-23; M2-FR-27.

**Scenario**: S approves the fixture candidate as semantic.

**Preconditions**:
- As MC-004

**Steps**:
1. S approves the candidate with target tier `semantic`
2. Read the record, its approval record and its pins

**Expected outcome**: The record is `approved`, semantic and environment-scoped. Its approval record names the outcome, D, S, the grant acted under (its reference, who granted it, when, whether a self-grant), the default's stable identifier, the time and the attribution reference. Its pins are kept.

**Construction detail** *(construction pass, RV190)*: S calls `POST /memory/candidates/{id}/approval` with `{"tier":"semantic"}`: **200** with an `ApprovalRecord`: `id`, `record`, `candidacy`, `outcome` `approved`, `domain` `tax`, `approver` S, `grantProvenance`, `decidedBy` `core.single-actor.v1`, `recordedAt`, `attribution`. `grantProvenance` is an array of one: `{grant, grantedBy: {kind: 'principal', principal: H, credential}, grantedAt, selfGrant: false}`, the grant of TC-MC-003. In one transaction, after the candidacy and record are locked and `evaluateHuman` passes inside it: the record's `approval_state` `approved`, `tier` `semantic`, `scope` `environment`, `session_id` null, the writer kept; the candidacy `approved` with `settled_at`; the approval record; the attribution record (operation `approveCandidate`). The seam is S2's built-in `singleActorDefault`, settling in the act's direction. The pins are kept: `isKept` is true for each cited span, and nothing is released. Step 2 reads in E's store right after the answer, and sees the outcome. `memory.act_settled` is logged with the outcome.

**Scope**: happy-path · **Priority**: High

**Source**: memory-control / M2-FR-25; M2-FR-23; M2-FR-27  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/memory-control/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U6); `inception/requirements/requirements.md` §3; construction pass: `construction/memory-control/functional-design/business-rules.md` BR-MC-15 to 21, 25, 26, 30, 31, 35, 37, 38; `construction/memory-control/functional-design/domain-entities.md` §1.5, §1.6, §2; `construction/memory-control/nfr-requirements/nfr-requirements.md` NFR-MC-05; `construction/memory-control/infrastructure-design/infrastructure-design.md` §10

---

### TC-MC-006 — A domain holder rejects a candidate, and its pins are released

**Context**: Rejection returns the record to no approval state, writes an approval record and releases its pins. Covers M2-FR-25; M2-FR-23; M2-FR-27.

**Scenario**: S rejects a second fixture candidate with a reason.

**Preconditions**:
- A second fixture candidate in Tax, as MC-004

**Steps**:
1. S rejects it with a reason
2. Read the record, its approval record and its pins

**Expected outcome**: The record's approval state is `none`. An approval record with outcome `rejected` exists. Its pins are released.

**Construction detail** *(construction pass, RV190)*: The second fixture candidate is written as in TC-MC-004. S calls `POST /memory/candidates/{id}/rejection` with `{"reason":"<a placeholder reason, at most 1024 characters>"}`: **200** with the `ApprovalRecord` alone, `outcome` `rejected`, `decidedBy` `core.single-actor.v1`, `grantProvenance` as TC-MC-005's. In one transaction: the record's `approval_state` `none`, `domain` and `current_candidacy` null; the candidacy `rejected` with `settled_at` and `reject_reason` the reason as sent, never interpreted; the approval record; the release of the candidacy's pins through U5's `release` under a savepoint, so each pin of `{plane: 'memory', id: <candidacy id>}` has `released_at` set and the candidacy's `release_pending` is false; the attribution record (operation `rejectCandidate`). No event or log carries the reason.

**Scope**: happy-path · **Priority**: High

**Source**: memory-control / M2-FR-25; M2-FR-23; M2-FR-27  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/memory-control/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U6); `inception/requirements/requirements.md` §3; construction pass: `construction/memory-control/functional-design/business-rules.md` BR-MC-15, 22, 27, 31; `construction/memory-control/functional-design/domain-entities.md` §1.4, §2; `construction/memory-control/infrastructure-design/infrastructure-design.md` §4, §10

---

### TC-MC-007 — A domain holder reads the domain's approval history

**Context**: A domain's whole approval history is read under `memory:approve:{D}`. Covers M2-FR-27.

**Scenario**: S reads Tax's history.

**Preconditions**:
- MC-005 and MC-006 have run

**Steps**:
1. S reads Tax's approval history

**Expected outcome**: Both approval records are returned, unchanged.

**Construction detail** *(construction pass, RV190)*: S calls `GET /knowledge-domains/tax/approval-records`: **200** with a page of `ApprovalHistoryEntry`, ordered by `recordedAt`, then id: TC-MC-005's as `{approvalRecord}` with no `rejectionReason`, and TC-MC-006's as `{approvalRecord, rejectionReason}`, the reason as sent. Each `approvalRecord` equals, field for field, the `ApprovalRecord` its act answered: S2 holds no `UPDATE` or `DELETE` on `approval_records`, and grant provenance is captured at the act, never resolved later. The read writes one attribution record. Before step 1, H grants S `memory:approve:tax` a second time, and the test, as the store's owner, deletes the grant row that both records' `grantProvenance` names: **a simulated revocation** (MC-QA-1 A, RV191), until M2 has a revocation path. S still reads under the second grant, and both records are returned unchanged, still naming the deleted grant.

**Scope**: happy-path · **Priority**: Medium

**Source**: memory-control / M2-FR-27  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/memory-control/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U6); `inception/requirements/requirements.md` §3; construction pass: `construction/memory-control/functional-design/business-rules.md` BR-MC-14, 32, 33, 35, 45; `construction/memory-control/functional-design/domain-entities.md` §2; `construction/memory-control/infrastructure-design/infrastructure-design.md` §4

---

### TC-MC-008 — An agent cannot approve

**Context**: Done when 6: an agent's attempt to approve is denied, decided before the seam is called. Covers M2-FR-26.

**Scenario**: An agent's instance attempts to approve a Tax candidate.

**Preconditions**:
- A fixture candidate in Tax

**Steps**:
1. The agent's instance calls approve for the candidate

**Expected outcome**: The attempt is denied. The seam is not called, and the candidate is unchanged.

**Construction detail** *(construction pass, RV190)*: A's instance, with its agent credential, calls `POST /memory/candidates/{id}/approval` with `{"tier":"semantic"}` on E's S2: **401 `credential_refused`** at step 2 (an agent credential is the wrong kind for S2), before any check of authority, so neither `evaluateHuman` nor the seam is called. The candidacy stays `open` and the record `candidate`; no approval record is written. M1's `credential.refused` logs the refusal. `memory:approve:` members are human-only (U3's list), so no agent can hold one.

**Scope**: negative · **Priority**: High

**Source**: memory-control / M2-FR-26  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/memory-control/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U6); `inception/requirements/requirements.md` §3; construction pass: `construction/memory-control/functional-design/business-rules.md` BR-MC-06, 17; `construction/memory-control/infrastructure-design/infrastructure-design.md` §10

---

### TC-MC-009 — A human holding another domain's authority cannot approve

**Context**: Done when 7: a human holding only another domain's member is denied, before the seam. Covers M2-FR-26.

**Scenario**: Human L, holding only `memory:approve:{Legal}`, approves a Tax candidate.

**Preconditions**:
- Legal is registered
- L holds only `memory:approve:{Legal}`
- A fixture candidate in Tax

**Steps**:
1. L approves the Tax candidate

**Expected outcome**: The approval is denied. The seam is not called, and the candidate is unchanged.

**Construction detail** *(construction pass, RV190)*: Legal is registered as `legal`; L holds `memory:approve:legal` alone. L's `POST /memory/candidates/{id}/approval` with `{"tier":"semantic"}` is **403 `forbidden`**: the candidacy's domain is read, then `evaluateHuman` for `memory:approve:tax` inside the act's transaction, before the seam; the transaction rolls back. The candidacy stays `open`, the record `candidate`, no approval record is written. `memory.access_denied` is logged with the operation, L by pseudonym, which the `memory-act-denied` rule counts (1 in 15 minutes).

**Scope**: negative · **Priority**: High

**Source**: memory-control / M2-FR-26  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/memory-control/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U6); `inception/requirements/requirements.md` §3; construction pass: `construction/memory-control/functional-design/business-rules.md` BR-MC-11, 17, 24; `construction/memory-control/infrastructure-design/infrastructure-design.md` §10, D-ID-MC-07

---

### TC-MC-010 — A domain name registered before, or malformed, is refused

**Context**: A domain needs a well-formed name never registered before in E. Covers M2-FR-21.

**Scenario**: H registers Tax again, then a malformed name.

**Preconditions**:
- MC-001 has run

**Steps**:
1. H registers Tax
2. H registers a name that is not well formed

**Expected outcome**: Both are refused, and no domain is added.

**Construction detail** *(construction pass, RV190)*: H's second `POST /knowledge-domains` with `{"name":"tax"}` is **409 `name_taken`** at step 11. A name failing `DomainName` (`/^[a-z][a-z0-9._-]*$/`, 1 to 64 characters), for example `{"name":"Tax"}` or a name of 65 characters, is **400 `malformed_request`** at step 6. E's `knowledge_domains` keeps one `tax` row and no other is added.

**Scope**: negative · **Priority**: Medium

**Source**: memory-control / M2-FR-21  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/memory-control/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U6); `inception/requirements/requirements.md` §3; construction pass: `construction/memory-control/functional-design/business-rules.md` BR-MC-01 to 03; `construction/memory-control/functional-design/domain-entities.md` §1.5; `construction/memory-control/nfr-requirements/nfr-requirements.md` NFR-MC-17

---

### TC-MC-011 — Registering a domain needs memory:domain-manage, and no agent registers one

**Context**: `memory:domain-manage` is human-only, and no agent reads or registers a domain. Covers M2-FR-21.

**Scenario**: S, without `memory:domain-manage`, registers a domain; an agent's instance does too.

**Preconditions**:
- S lacks `memory:domain-manage`

**Steps**:
1. S registers Audit
2. An agent's instance registers Audit

**Expected outcome**: Both are refused, and no domain is added.

**Construction detail** *(construction pass, RV190)*: S's `POST /knowledge-domains` with `{"name":"audit"}` is **403 `forbidden`** at step 9 (`evaluateHuman` for `memory:domain-manage`), and `memory.access_denied` is logged, S by pseudonym. The agent instance's call is **401 `credential_refused`** at step 2. No `audit` row exists.

**Scope**: negative · **Priority**: High

**Source**: memory-control / M2-FR-21  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/memory-control/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U6); `inception/requirements/requirements.md` §3; construction pass: `construction/memory-control/functional-design/business-rules.md` BR-MC-01, 06; `construction/memory-control/infrastructure-design/infrastructure-design.md` §10

---

### TC-MC-012 — A grant of memory:approve:{D} is refused for an unregistered D, or when Memory gives no answer

**Context**: The validity query answers no when D is not registered and active, and no answer refuses the grant. Covers M2-FR-28; M2-FR-10.

**Scenario**: H grants a member for an unregistered domain, then for Tax while Memory cannot answer.

**Preconditions**:
- H holds `grant:human` in E

**Steps**:
1. H grants S `memory:approve:{Nope}`
2. With Memory's query unable to answer, H grants S `memory:approve:{Tax}`

**Expected outcome**: Both grants are refused, and nothing is granted.

**Construction detail** *(construction pass, RV190)*: Step 1: `memory:approve:nope` is well formed and never registered, so `domainActive` answers `no` and U3's ceiling refuses the grant with **400 `unknown_permission`**. Step 2: the validity query's store read is made to fail, which `memoryFamilyValidity` maps to no answer, and U3 answers **503 `unavailable`**; no answer within `FAMILY_CHECK_DEADLINE_MS` (1000 ms) is the same. Neither call adds a grant.

**Scope**: negative · **Priority**: High

**Source**: memory-control / M2-FR-28; M2-FR-10  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/memory-control/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U6); `inception/requirements/requirements.md` §3; construction pass: `construction/memory-control/functional-design/business-rules.md` BR-MC-07, 08, 47; `construction/memory-control/nfr-requirements/nfr-requirements.md` NFR-MC-19

---

### TC-MC-013 — An unsettled act makes no transition

**Context**: If the seam does not settle, or gives no answer, no transition happens and the actor sees the failure. Covers M2-FR-25.

**Scenario**: S approves a fixture candidate while the seam returns not settled.

**Preconditions**:
- A fixture candidate in Tax
- The seam is made to return `not-settled`

**Steps**:
1. S approves the candidate

**Expected outcome**: S sees the failure. The candidate is unchanged, and no approval record is written.

**Construction detail** *(construction pass, RV190)*: A test seam is injected through `packages/memory`'s dependencies, never through configuration, answering `not-settled`. S's approval is **409 `not_settled`** at step 11. The act's transaction rolls back: the candidacy stays `open`, the record `candidate`, no approval record is written, no pin changes. The act's attribution record (operation `approveCandidate`) is written in its own transaction, with the identifier allocated before the seam was called and passed to it; it is the only record the act leaves. The seam's input carries references and platform facts, never content. `memory.act_not_settled` is logged.

**Scope**: negative · **Priority**: High

**Source**: memory-control / M2-FR-25  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/memory-control/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U6); `inception/requirements/requirements.md` §3; construction pass: `construction/memory-control/functional-design/business-rules.md` BR-MC-20, 23, 24, 38; `construction/memory-control/functional-design/domain-entities.md` §1.6; `construction/memory-control/nfr-requirements/nfr-requirements.md` NFR-MC-23; `construction/memory-control/infrastructure-design/infrastructure-design.md` §10

---

### TC-MC-014 — Only a candidate can be approved

**Context**: Approve moves candidate to approved, and transitions on one record are serialised. Covers M2-FR-23.

**Scenario**: S approves a record already approved.

**Preconditions**:
- MC-005 has run

**Steps**:
1. S approves the same record again

**Expected outcome**: The second approval is refused, naming the condition, and no second approval record is written.

**Construction detail** *(construction pass, RV190)*: S's second `POST /memory/candidates/{id}/approval` on TC-MC-005's candidacy is **409 `condition_not_met`** with `not_a_candidate` at step 11, after the authority check; a rejection on the same candidacy answers the same. The record keeps one approval record.

**Scope**: negative · **Priority**: Medium

**Source**: memory-control / M2-FR-23  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/memory-control/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U6); `inception/requirements/requirements.md` §3; construction pass: `construction/memory-control/functional-design/business-rules.md` BR-MC-16, 18; `construction/memory-control/nfr-requirements/nfr-requirements.md` NFR-MC-02

---

### TC-MC-015 — Another environment's credential sees nothing of E's memory control face

**Context**: Every record, domain and approval record keys on environment, and a caller-supplied scope is refused. Covers M2-FR-28; M2-FR-04.

**Scenario**: A human of E2 lists Tax's candidates in E; then S approves a Tax candidate with a body carrying a scope.

**Preconditions**:
- Candidates exist in E's Tax
- A human holds `memory:approve:{Tax}` in E2 only

**Steps**:
1. The E2 human lists Tax's candidates
2. S approves a Tax candidate with a body carrying `scope` naming E2 *(changed in the construction pass, MC-QA-2 B, RV191; inception: "S lists with a scope parameter naming E2")*

**Expected outcome**: The E2 human sees nothing of E's. S's request is refused for the caller-supplied scope.

**Construction detail** *(construction pass, RV190)*: Step 1: the E2 human's credential at E's S2 is **401 `credential_refused`** (another environment's credential); the same human listing E2's `tax` at E2's S2 is answered 200 with no item, E2's store holding none of E's candidacies. Every U6 statement keys on the environment triple, from the presenting credential. Step 2: S, holding `memory:approve:tax`, calls `POST /memory/candidates/{id}/approval` with `{"tier":"semantic","scope":"<E2's identifier>"}`: **400 `unknown_field`** at step 6, the act's body being closed and taking no environment or scope. The candidacy stays `open` and nothing is written. A scope sent as a query parameter of a list is TC-MC-034's.

**Scope**: negative · **Priority**: High

**Source**: memory-control / M2-FR-28; M2-FR-04  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/memory-control/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U6); `inception/requirements/requirements.md` §3; construction pass: `construction/memory-control/functional-design/business-rules.md` BR-MC-15, 44; `construction/memory-control/functional-design/domain-entities.md` §1.1

---

### TC-MC-016 — A holder of only memory:approve:{Tax} lists the domains and sees Tax alone *(construction pass)*

**Context**: A human holding `memory:approve:{D}` members and not `memory:domain-manage` lists the domains whose member they hold, each D's record only. Covers M2-FR-21.

**Scenario**: With Tax and Legal registered, S lists the domains.

**Preconditions**:
- `tax` and `legal` are registered in E
- S holds `memory:approve:tax` and neither `memory:approve:legal` nor `memory:domain-manage`

**Steps**:
1. S calls `GET /knowledge-domains` on E's S2

**Expected outcome**: 200, with `items` exactly tax's `KnowledgeDomain` and no `nextCursor`. The read writes one attribution record (`readDomains`).

**Scope**: happy-path · **Priority**: Medium

**Source**: memory-control / M2-FR-21  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/memory-control/code/`  
**Technical references**: `construction/memory-control/functional-design/business-rules.md` BR-MC-04, 45; `construction/memory-control/functional-design/domain-entities.md` §2

---

### TC-MC-017 — Each list pages at its limit, each item once *(construction pass)*

**Context**: The domain list, the candidate list and the approval history are cursor-paged: `limit` 1 to 512, absent means 512, a page at most 4 MiB of items, always at least one; the cursor is opaque. Covers M2-FR-21; M2-FR-24; M2-FR-27.

**Scenario**: Each list holds 513 items and is read without a `limit`, following `nextCursor`.

**Preconditions**:
- E holds 513 registered domains, H holding `memory:domain-manage`
- Tax holds 513 `open` candidacies, written through `insertAgentRecord` and `openCandidacy` as the store's owner, and S holds `memory:approve:tax`
- Tax's history holds 513 approval records, from S's acts

**Steps**:
1. H lists the domains, then requests the page `nextCursor` names
2. S lists tax's candidates the same way
3. S reads tax's approval history the same way

**Expected outcome**: For each list, the first page holds 512 items and a `nextCursor`, and the second page holds 1 item and no `nextCursor`. No item appears twice, and the order holds across the pages: domains by name; candidacies by `proposedAt`, then id; approval records by `recordedAt`, then id.

**Scope**: happy-path · **Priority**: Medium

**Source**: memory-control / M2-FR-21; M2-FR-24; M2-FR-27  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/memory-control/code/`  
**Technical references**: `construction/memory-control/functional-design/business-rules.md` BR-MC-04, 10, 14, 33; `construction/memory-control/nfr-requirements/nfr-requirements.md` NFR-MC-09

---

### TC-MC-018 — A rejection without a reason is recorded, and the history shows no reason *(construction pass)*

**Context**: A rejection's reason is optional, kept on the candidacy, and returned beside the approval record in the domain's history. Covers M2-FR-25; M2-FR-27.

**Scenario**: S rejects a fixture candidate with an empty body, then reads Tax's history.

**Preconditions**:
- A fixture candidate in Tax, as TC-MC-004
- S holds `memory:approve:tax`

**Steps**:
1. S calls `POST /memory/candidates/{id}/rejection` with `{}`
2. S reads tax's approval history

**Expected outcome**: Step 1 is 200 with the `ApprovalRecord`, `outcome` `rejected`; the candidacy is `rejected` with `reject_reason` null, and its pins are released. In step 2 the entry for this rejection is `{approvalRecord}` with no `rejectionReason`.

**Scope**: happy-path · **Priority**: Medium

**Source**: memory-control / M2-FR-25; M2-FR-27  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/memory-control/code/`  
**Technical references**: `construction/memory-control/functional-design/business-rules.md` BR-MC-15, 22, 33; `construction/memory-control/functional-design/domain-entities.md` §1.4, §2

---

### TC-MC-019 — Review renders the reached spans within its budget, and returns the rest as references *(construction pass)*

**Context**: Review renders reached spans up to 4 MiB of rendered items as serialized, always at least one, in the citations' order by (trace, span); each further reached citation is returned as its reference, marked `over_budget`, and read with `readTraces`. Every citation is returned. Covers M2-FR-24.

**Scenario**: S reviews a candidate whose reached spans total more than the budget, then one whose first reached span alone is above it.

**Preconditions**:
- S holds `memory:approve:tax` and `trace:read` in E
- Fixture candidate P in Tax cites reached spans whose rendered items total more than 4 MiB
- Fixture candidate Q in Tax cites reached spans, the first in (trace, span) order rendering above 4 MiB alone

**Steps**:
1. S reviews P
2. S reviews Q
3. S reads one of P's `over_budget` spans with `POST /trace-reads`

**Expected outcome**: Step 1 is 200: P's citations in (trace, span) order, the first ones carrying `item` while their total stays within 4 MiB, each further one `{traceId, spanId, notRendered: "over_budget"}` with no `item`; every citation is returned. Step 2 is 200 with Q's first citation rendered alone and the rest `over_budget`. Step 3 returns the span's item.

**Scope**: happy-path · **Priority**: Medium

**Source**: memory-control / M2-FR-24  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/memory-control/code/`  
**Technical references**: `construction/memory-control/functional-design/business-rules.md` BR-MC-12, 12a; `construction/memory-control/functional-design/domain-entities.md` §2 (`CandidateReview`); `construction/memory-control/nfr-requirements/nfr-requirements.md` NFR-MC-11; MC-NFR-B2

---

### TC-MC-020 — An approval as procedural under two grants records both, in order *(construction pass)*

**Context**: Grant provenance is every grant holding the permission at the act, an ordered non-empty array, a self-grant marked as one; the approver states the tier, `semantic` or `procedural`. Covers M2-FR-25; M2-FR-27.

**Scenario**: H holds `memory:approve:{Tax}` by a self-grant and by S's grant, and approves a fixture candidate as procedural.

**Preconditions**:
- H holds `grant:human` in E
- H grants itself `memory:approve:tax`
- H grants S `grant:human`; S then grants H `memory:approve:tax`
- A fixture candidate in Tax, as TC-MC-004

**Steps**:
1. H calls `POST /memory/candidates/{id}/approval` with `{"tier":"procedural"}`

**Expected outcome**: 200. The record is `approved`, `procedural`, scope `environment`. `grantProvenance` holds two entries, ordered by `grantedAt`, then `grant`: H's self-grant (`selfGrant` true, `grantedBy` `{kind: 'principal', principal: H, ...}`), then S's grant (`selfGrant` false, `grantedBy` naming S).

**Scope**: happy-path · **Priority**: High

**Source**: memory-control / M2-FR-25; M2-FR-27  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/memory-control/code/`  
**Technical references**: `construction/memory-control/functional-design/business-rules.md` BR-MC-15, 19, 21, 35; `construction/memory-control/functional-design/domain-entities.md` §1.6

---

### TC-MC-021 — S2's database role holds exactly U6's grants *(construction pass)*

**Context**: S2's role may read U6's tables, insert domains and approval records, update only the settling columns, and on the pin table only read and set `released_at`; no role may delete or truncate, rename a domain or change an approval record, and S5's role holds nothing on U6's tables. Covers M2-FR-21; M2-FR-27.

**Scenario**: As `soorma_env_app` and as `soorma_env_plane`, each privilege outside U6's grants is attempted.

**Preconditions**:
- `0010` is applied to E's store

**Steps**:
1. As `soorma_env_app`, U5's `release` runs on a held pin
2. As `soorma_env_app`: `INSERT` into `memory_records`, `memory_citations` and `memory_candidacies`; `UPDATE` of `knowledge_domains.name`, of any `approval_records` column, of `memory_records.content`, and of `trace_pins.citing_id`; `INSERT` into `trace_pins`
3. As `soorma_env_app`, `DELETE` and `TRUNCATE` on each of U6's five tables and on `trace_pins`
4. As `soorma_env_plane`, any statement on U6's five tables

**Expected outcome**: Step 1 succeeds. Every statement of steps 2 to 4 is refused for lack of privilege, and nothing changes.

**Scope**: negative · **Priority**: High

**Source**: memory-control / M2-FR-21; M2-FR-27  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/memory-control/code/`  
**Technical references**: `construction/memory-control/infrastructure-design/infrastructure-design.md` §4, D-ID-MC-02, 03, §13 (T-5 to T-8); `construction/memory-control/functional-design/business-rules.md` BR-MC-03, 32, 50 (amended, MC-ID-Q2); `construction/memory-control/nfr-requirements/nfr-requirements.md` NFR-MC-06, 08

---

### TC-MC-022 — A domain-manage holder reading an unregistered domain is told it is not registered *(construction pass)*

**Context**: A holder of `memory:domain-manage` lists every domain anyway, so an unregistered domain is reported to them as an unmet condition. Covers M2-FR-21.

**Scenario**: H reads a domain never registered.

**Preconditions**:
- H holds `memory:domain-manage`
- `nope` is not registered in E

**Steps**:
1. H calls `GET /knowledge-domains/nope`

**Expected outcome**: 409 `condition_not_met` with `not_registered`. No domain is added.

**Scope**: negative · **Priority**: Medium

**Source**: memory-control / M2-FR-21  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/memory-control/code/`  
**Technical references**: `construction/memory-control/functional-design/business-rules.md` BR-MC-05 (RV177-Q4 A)

---

### TC-MC-023 — A human with no domain authority learns nothing of the domains *(construction pass)*

**Context**: A caller holding neither `memory:domain-manage` nor any `memory:approve:` member is refused the domain list, and a domain read whether or not the domain exists, so probing reveals nothing. Covers M2-FR-21.

**Scenario**: A human holding no `memory:` permission reads a registered domain, an unregistered one, and the list.

**Preconditions**:
- A registered human of E holds no `memory:` permission
- `tax` is registered and `nope` is not

**Steps**:
1. The human calls `GET /knowledge-domains/tax`
2. The human calls `GET /knowledge-domains/nope`
3. The human calls `GET /knowledge-domains`

**Expected outcome**: Each is 403 `forbidden`, and steps 1 and 2 answer alike. `memory.access_denied` is logged for each, the human by pseudonym.

**Scope**: negative · **Priority**: High

**Source**: memory-control / M2-FR-21  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/memory-control/code/`  
**Technical references**: `construction/memory-control/functional-design/business-rules.md` BR-MC-04, 05; `construction/memory-control/infrastructure-design/infrastructure-design.md` §10

---

### TC-MC-024 — Another domain's holder cannot list, review or read Tax's history *(construction pass)*

**Context**: Listing, review and the history each need `memory:approve:{D}`; a candidacy in a domain the caller does not hold is refused like an absent one, and its content is never read. Covers M2-FR-24; M2-FR-27.

**Scenario**: L, holding only `memory:approve:{Legal}`, reads Tax's candidates, one of them and Tax's history, then an absent candidacy id.

**Preconditions**:
- L holds `memory:approve:legal` alone
- A fixture candidate in Tax

**Steps**:
1. L calls `GET /knowledge-domains/tax/candidates`
2. L calls `GET /memory/candidates/{id}` for Tax's candidacy
3. L calls `GET /knowledge-domains/tax/approval-records`
4. L calls `GET /memory/candidates/{id}` for an identifier no candidacy has

**Expected outcome**: Each is 403 `forbidden`, and steps 2 and 4 answer alike. Nothing of Tax's is returned.

**Scope**: negative · **Priority**: High

**Source**: memory-control / M2-FR-24; M2-FR-27  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/memory-control/code/`  
**Technical references**: `construction/memory-control/functional-design/business-rules.md` BR-MC-10, 11, 33; `construction/memory-control/infrastructure-design/infrastructure-design.md` §10

---

### TC-MC-025 — A request body outside its form is refused, and nothing changes *(construction pass)*

**Context**: The register, approve and reject bodies are closed: a member the body does not define is `unknown_field`, any other failure `malformed_request`, at step 6, before authority. The tier is `semantic` or `procedural`; a reason is a string of at most 1024 characters. Covers M2-FR-21; M2-FR-25.

**Scenario**: S sends approve and reject bodies outside their form; H sends a register body with an extra member.

**Preconditions**:
- A fixture candidate in Tax
- S holds `memory:approve:tax`; H holds `memory:domain-manage`

**Steps**:
1. S approves with `{"tier":"episodic"}`, then with `{}`
2. S approves with `{"tier":"semantic","note":"x"}`
3. S rejects with a `reason` of 1025 characters, then with `{"reason":7}`
4. H registers with `{"name":"audit","state":"active"}`

**Expected outcome**: Steps 1 and 3 are 400 `malformed_request`; steps 2 and 4 are 400 `unknown_field`. The candidacy stays `open`, no approval record is written, and no `audit` domain exists.

**Scope**: negative · **Priority**: Medium

**Source**: memory-control / M2-FR-21; M2-FR-25  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/memory-control/code/`  
**Technical references**: `construction/memory-control/functional-design/business-rules.md` BR-MC-01, 15; `construction/memory-control/nfr-requirements/nfr-requirements.md` NFR-MC-17

---

### TC-MC-026 — A list's limit or cursor outside its form is refused *(construction pass)*

**Context**: `limit` is 1 to 512; a cursor is valid only for the same reader, environment and selection, and any other is `malformed_request` at `/cursor`. Covers M2-FR-21; M2-FR-24.

**Scenario**: H lists with a `limit` out of range; S and H present cursors that are not theirs or not for this selection.

**Preconditions**:
- H holds `memory:domain-manage` and `memory:approve:tax` (as TC-MC-020)
- S holds `memory:approve:tax`
- Tax holds more candidacies and approval records than one page of `limit` 1

**Steps**:
1. H lists the domains with `limit` 0, then with `limit` 513
2. S lists tax's candidates with `limit` 1, then presents its `nextCursor` with one character altered
3. H presents S's candidate-list cursor on tax's candidate list
4. S presents a cursor from tax's approval history on tax's candidate list

**Expected outcome**: Step 1 is 400 `malformed_request`, twice. Steps 2 to 4 are 400 `malformed_request` at `/cursor`. No page is returned.

**Scope**: negative · **Priority**: Medium

**Source**: memory-control / M2-FR-21; M2-FR-24  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/memory-control/code/`  
**Technical references**: `construction/memory-control/functional-design/business-rules.md` BR-MC-14; `construction/memory-control/nfr-requirements/nfr-requirements.md` NFR-MC-09

---

### TC-MC-027 — An act on a rejected candidacy's identifier, after the record is proposed again, acts on nothing *(construction pass)*

**Context**: The candidate paths carry the candidacy's identifier, so an act names exactly the candidacy reviewed; after a rejection and a new proposal, the first identifier is no longer a candidate. Covers M2-FR-23; M2-FR-25.

**Scenario**: S rejects candidacy C1, the record is proposed again as C2, and S acts on C1.

**Preconditions**:
- A fixture record proposed as candidacy C1 in Tax
- S rejects C1
- The record is proposed again through `openCandidacy`, as candidacy C2

**Steps**:
1. S approves C1
2. S reviews C1
3. S approves C2

**Expected outcome**: Steps 1 and 2 are 409 `condition_not_met` with `not_a_candidate`, and C2 is unchanged by them. Step 3 is 200, settling C2.

**Scope**: negative · **Priority**: High

**Source**: memory-control / M2-FR-23; M2-FR-25  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/memory-control/code/`  
**Technical references**: `construction/memory-control/functional-design/business-rules.md` BR-MC-11, 15a, 18, 22, 41; `construction/memory-control/functional-design/domain-entities.md` §1.4

---

### TC-MC-028 — A reviewer whose trace read does not reach the cited spans sees their references only *(construction pass)*

**Context**: Review renders a cited span only where the reviewer's trace read reaches it; an unreached citation is returned as its reference, marked `unreached`, and the renderer is not called for it. Covers M2-FR-24.

**Scenario**: A domain holder without `trace:read` reviews a fixture candidate.

**Preconditions**:
- A human holds `memory:approve:tax` and not `trace:read` in E
- A fixture candidate in Tax cites two spans

**Steps**:
1. The human calls `GET /memory/candidates/{id}`

**Expected outcome**: 200. Each citation is `{traceId, spanId, notRendered: "unreached"}` with no `item`; `renderSpans` is not given either span. Content, tier, writer, proposer, domain and `widening` are shown as in TC-MC-004.

**Scope**: negative · **Priority**: High

**Source**: memory-control / M2-FR-24  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/memory-control/code/`  
**Technical references**: `construction/memory-control/functional-design/business-rules.md` BR-MC-12 (RV177-Q1 A); `construction/memory-control/functional-design/domain-entities.md` §2 (`CandidateReview`); `construction/memory-control/nfr-requirements/nfr-requirements.md` NFR-MC-11

---

### TC-MC-029 — A seam that throws, or answers in the other direction, settles nothing *(construction pass)*

**Context**: A throw from the seam, or an answer in the other direction from the act, is not settled: nothing changes, and the act stays attributed. Covers M2-FR-25.

**Scenario**: S approves and rejects fixture candidates while an injected test seam throws or answers the other way.

**Preconditions**:
- Three fixture candidates in Tax
- A test seam injected through `packages/memory`'s dependencies

**Steps**:
1. With the seam throwing, S approves the first
2. With the seam answering `settled-rejected`, S approves the second
3. With the seam answering `settled-approved`, S rejects the third

**Expected outcome**: Each is 409 `not_settled`. Each candidacy stays `open`, no approval record is written, no pin changes, and each act leaves one attribution record. `memory.act_not_settled` is logged for each.

**Scope**: negative · **Priority**: High

**Source**: memory-control / M2-FR-25  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/memory-control/code/`  
**Technical references**: `construction/memory-control/functional-design/business-rules.md` BR-MC-20, 23, 24; `construction/memory-control/infrastructure-design/infrastructure-design.md` §10

---

### TC-MC-030 — A reached citation whose span is not recorded in the environment is returned as its reference *(construction pass)*

**Context**: A reached citation whose span `renderSpans` omits, not being recorded in E, is returned as its reference, marked `not_recorded`; `renderSpans` keys on E and omits a span recorded only elsewhere. MC-NFR-B1 records that no M2 path reaches the first state: `openCandidacy` checks each citation, pins hold the spans, and removal and expiry are *Out*. Covers M2-FR-24; M2-FR-04.

**Scenario**: Review meets a reached citation with no recorded span; `renderSpans`, asked in E, is given a span recorded only in E2.

**Preconditions**:
- A review state in which a reached citation's span is not recorded in E; how it is constructed is Code Generation's, no M2 path reaching it (MC-NFR-B1)
- A span recorded in E2 only

**Steps**:
1. Review the candidate
2. Call `renderSpans` in E with the E2-only span's reference

**Expected outcome**: Step 1: that citation is `{traceId, spanId, notRendered: "not_recorded"}` with no `item`; every other citation is returned as usual. Step 2: nothing is rendered for the span.

**Scope**: negative · **Priority**: Medium

**Source**: memory-control / M2-FR-24; M2-FR-04  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/memory-control/code/`  
**Technical references**: `construction/memory-control/functional-design/business-rules.md` BR-MC-12, 12a, 12b; `construction/memory-control/functional-design/domain-entities.md` §2 (`CandidateReview`); `construction/memory-control/nfr-requirements/nfr-requirements.md` NFR-MC-11, MC-NFR-B1

---

### TC-MC-031 — A candidacy identifier of E2's, presented in E, is refused like an absent one *(construction pass)*

**Context**: Every U6 statement keys on the environment, and a candidacy identifier from another environment answers `forbidden`, like an absent one. Covers M2-FR-28; M2-FR-04.

**Scenario**: S presents an E2 candidacy's identifier to E's S2.

**Preconditions**:
- `tax` is registered in E and in E2
- A fixture candidacy C' in E2's tax
- S holds `memory:approve:tax` in E

**Steps**:
1. S calls `GET /memory/candidates/{C'}` on E's S2
2. S calls `POST /memory/candidates/{C'}/approval` with `{"tier":"semantic"}` on E's S2
3. S reads E's tax approval history

**Expected outcome**: Steps 1 and 2 are 403 `forbidden`, as for an identifier no candidacy has. C' is unchanged in E2's store. Step 3 holds none of E2's approval records.

**Scope**: negative · **Priority**: High

**Source**: memory-control / M2-FR-28; M2-FR-04  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/memory-control/code/`  
**Technical references**: `construction/memory-control/functional-design/business-rules.md` BR-MC-11, 17, 44

---

### TC-MC-032 — A domain registered only in E2 is not valid for a grant in E *(construction pass)*

**Context**: The grant-validity query answers for the environment it runs in; a domain registered in another environment is not registered in E. Covers M2-FR-28; M2-FR-10.

**Scenario**: H grants S a member for a domain registered in E2 only.

**Preconditions**:
- `e2only` is registered in E2 and not in E
- H holds `grant:human` in E

**Steps**:
1. H calls `POST /grants` on E's S2, granting S `memory:approve:e2only`

**Expected outcome**: 400 `unknown_permission`. Nothing is granted.

**Scope**: negative · **Priority**: Medium

**Source**: memory-control / M2-FR-28; M2-FR-10  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/memory-control/code/`  
**Technical references**: `construction/memory-control/functional-design/business-rules.md` BR-MC-07, 08, 44

---

### TC-MC-033 — A grant revoked between review and act denies the act *(construction pass)*

**Context**: Authority is evaluated at the act, inside its transaction, so a grant revoked after review denies the act, before the seam. M2 has no revocation path, so the case simulates one: the test, as the store's owner, deletes the grant row (MC-QA-1 A, RV191). Covers M2-FR-26.

**Scenario**: S reviews a candidate, S's grant is removed, and S approves.

**Preconditions**:
- A fixture candidate in Tax
- S holds `memory:approve:tax` by one grant, H's

**Steps**:
1. S reviews the candidate
2. As the store's owner, delete the grant row giving S `memory:approve:tax`: a simulated revocation, until M2 has one
3. S approves the candidate with `{"tier":"semantic"}`

**Expected outcome**: Step 1 is 200. Step 3 is 403 `forbidden`, decided before the seam is called: the candidacy stays `open`, the record `candidate`, and no approval record is written. `memory.access_denied` is logged with the operation, S by pseudonym.

**Scope**: negative · **Priority**: High

**Source**: memory-control / M2-FR-26  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/memory-control/code/`  
**Technical references**: `construction/memory-control/functional-design/business-rules.md` BR-MC-17, 19, 24; `construction/memory-control/infrastructure-design/infrastructure-design.md` §10

---

### TC-MC-034 — A U6 read with a query parameter it does not define is refused *(construction pass)*

**Context**: U6's five `GET` operations refuse a query parameter they do not define: the lists define `limit` and `cursor`, the domain read and review define none. A caller-supplied environment or scope is refused there as in a body. Covers M2-FR-28; M2-FR-04.

**Scenario**: S and H send each U6 read with an undefined query parameter.

**Preconditions**:
- H holds `memory:domain-manage`; S holds `memory:approve:tax`
- A fixture candidate in Tax

**Steps**:
1. S lists tax's candidates with `?scope=<E2's identifier>`
2. H lists the domains with `?state=active`
3. H reads `tax` with `?limit=1`
4. S reviews the candidate with `?full=1`
5. S reads tax's approval history with `?domain=legal`

**Expected outcome**: Each is 400 `malformed_request`, and no page, domain or review is returned.

**Scope**: negative · **Priority**: High

**Source**: memory-control / M2-FR-28; M2-FR-04  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/memory-control/code/`  
**Technical references**: `construction/memory-control/functional-design/business-rules.md` BR-MC-14 (amended, MC-QA-3, RV191), 15, 44; `construction/memory-control/nfr-requirements/nfr-requirements.md` NFR-MC-09

---
