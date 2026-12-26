# Test Specifications (Narrative): trace-data

**Unit**: `trace-data` (U4, `inception/application-design/unit-of-work.md`)  
**Unit abbreviation**: TD = trace-data  
**Scope**: happy-path-negative (happy path; invalid input, missing data, unauthorized access), as recorded in `aidlc-state.md`  
**Derived from**: `aidlc-docs/platform/m2-self-learning-loop/inception/application-design/unit-of-work.md` and `aidlc-docs/platform/m2-self-learning-loop/inception/requirements/requirements.md` only  
**Generated**: inception pass, 2026-12-19. IDs are permanent  
**Revised**: 2026-12-21, run 2 (re-opened by PRD re-intake run 2 at OBS @ `prd-observability-v1.1`; RV48, RV52), scoped to what the re-run `requirements.md` changes (M2-FR-04, 12, 13, 17; prd-intake.md Step 9.6). TC-TD-005 to 008 and 012 revised, TC-TD-013 to 018 added, each changed line marked *(run 2)*; every other case unchanged. Cases are still derived from the two artifacts above only (qa-test-cases 1.4); each run-2 case's technical references also point at the OBS v1.1 lines requirements.md cites and at the stories that state the same behaviour, as cross-references, not sources. No bound value is stated: each case reads the values span contract v1 publishes  
**Revised**: 2026-12-24, run 3 (re-opened by PRD re-intake run 3 at OBS @ `prd-observability-v1.2`; RV99, RV101), scoped to what the re-run `requirements.md` changes (the identity rule: M2-FR-11, 12, 13, 17; prd-intake.md Step 9.6). TC-TD-002 and 013 revised, TC-TD-019 to 023 added, each changed line marked *(run 3)*; every other case re-checked and unchanged. Cases are still derived from the two artifacts above only (qa-test-cases 1.4); the OBS v1.2 lines requirements.md cites and the stories stating the same behaviour are cross-references, not sources. No wire name is stated for the new reason or count: each case names them as requirements.md does (*duplicate*, *already recorded*)  
**Enriched**: construction pass, 2026-12-25 (RV109), from `construction/trace-data/functional-design/`, `construction/trace-data/nfr-requirements/` and `construction/trace-data/infrastructure-design/` only (qa-test-cases 2.5; NFR Design skipped, TD-Q7 A). TC-TD-001 to 023 refined in place: each gains a **Construction detail** paragraph with the codes, shapes, wire names and values the business rules (BR-TD-nn), NFR requirements (NFR-TD-nn) and infrastructure decisions (D-ID-TD-nn) fix, and construction references; their inception text, IDs and forward links are unchanged (2.9, 2.11). TC-TD-024 to 033 added, each marked *(construction pass)*, forward-linked to `construction/trace-data/code/` (2.10). Timing, overload, deadline, memory, durability-restart and throughput checks (NFR-TD-01 to 06, 08, 11; D-ID-TD-10) stay in those artifacts' verification columns: they are boundary, load and failure-injection scenarios, outside the happy-path-negative scope, as at U3's pass. The change log is `enrichment-delta.md` (git-ignored)  
**Cases**: 33 (12 happy path, 21 negative) *(construction pass; run 3: 23, 8 happy path, 15 negative; run 2: 18, 6 happy path, 12 negative; inception: 12, 4 happy path, 8 negative)*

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

---

### TC-TD-001 — An instance submits spans on its credential alone, and they are recorded and stamped

**Context**: Span submission is in the credential-only class: no envelope, no origin, the instance as actor. Ingest stamps the platform's identifiers. Covers M2-FR-03; M2-FR-11; M2-FR-12.

**Scenario**: An instance of agent A submits a batch of three valid items, declaring span contract v1.

**Preconditions**:
- A is registered in E and its instance holds a valid agent credential
- S5 is running

**Steps**:
1. The instance submits the batch to S5 with its agent credential and no envelope
2. Read the three items
3. Read the submission's attribution record

**Expected outcome**: All three items are recorded with class `asserted` and the stamped environment, logical agent, instance, content state, recorded-at time and contract version. One attribution record names the instance as actor, with no origin.

**Construction detail** *(construction pass, RV109)*: `POST /spans` on S5 with the instance's agent credential, `Soorma-Contract-Version: 0.2.0`, `Soorma-Span-Contract-Version: 1`, `Content-Type: application/json` (OTLP/HTTP JSON), no draft and no envelope. The answer is **200** with `SubmissionResult` `accepted` 3. Each item, read back, carries the seven stamps as span attributes: `soorma.environment` E, `soorma.logical_agent` A, `soorma.instance` the submitting instance, `soorma.class` `asserted`, `soorma.content_state` `captured`, `soorma.recorded_at` (Unix nanoseconds, the same on all three), `soorma.span_contract_version` 1. The attribution record has operation `submitSpans`, actor kind `agent` with A's registration, the instance, the sponsor as of the write and the credential presented; no chain, no origin, no re-broadening. An item whose resource says another `service.instance.id` is still stamped with the credential's instance.

**Scope**: happy-path · **Priority**: High

**Source**: trace-data / M2-FR-03; M2-FR-11; M2-FR-12  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/trace-data/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U4); `inception/requirements/requirements.md` §3; construction pass: `construction/trace-data/functional-design/business-rules.md` BR-TD-01, 13, 17, 18, 27

---

### TC-TD-002 — An accepted submission returns the current settings and its results

**Context**: Every accepted submission's response carries the current settings, the rejected items, the count dropped and the count already recorded *(run 3)*. U4 runs at the defaults; U5 proves non-default settings. Covers M2-FR-13.

**Scenario**: A's instance submits a valid batch with the settings at their defaults.

**Preconditions**:
- As TD-001

**Steps**:
1. Submit a valid batch
2. Read the response

**Expected outcome**: The response shows sampling of every trace and capture `keep content as submitted`, no rejected items, zero dropped, and zero already recorded *(run 3)*.

**Construction detail** *(construction pass, RV109)*: `SubmissionResult` is `{ accepted, rejected: [], droppedBySampling: 0, alreadyRecorded: 0, settings }`, with `settings` exactly `{"sampling":{"threshold":"0"},"capture":"keep_content"}`, the built-in defaults when E's settings history is empty. `accepted + rejected.length + droppedBySampling + alreadyRecorded` equals the item count.

**Scope**: happy-path · **Priority**: High

**Source**: trace-data / M2-FR-13  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/trace-data/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U4); `inception/requirements/requirements.md` §3; OBS @ `prd-observability-v1.2`, `aiprd-docs/observability/requirements/prd.md`:404 (FR-011) *(run 3)*; construction pass: `construction/trace-data/functional-design/business-rules.md` BR-TD-16, 21, 22

---

### TC-TD-003 — An agent reads traces out of the request path under trace:read

**Context**: A reflecting agent reads its environment's runs with its envelope, under `trace:read`. Covers M2-FR-15.

**Scenario**: Agent R, holding `trace:read`, reads A's run in E.

**Preconditions**:
- TD-001 has run
- R holds `trace:read` in its effective authority

**Steps**:
1. R's instance reads A's run through S5 with its credential and envelope

**Expected outcome**: R receives the items its read reaches, with structure and content.

**Construction detail** *(construction pass, RV109)*: `POST /trace-reads` on S5 with R's agent credential and its draft in the body's `draft` member (`clientContractVersion` `0.2.0`), the selection `{ traceId }` naming A's trace. The answer lists `items`, each `{ resource, scope, span }` in OTLP JSON shapes, as recorded, with the seven `soorma.*` stamps, in (recorded at, trace, span) order. One attribution record is written: operation `readTraces`, the agent with chain and origin.

**Scope**: happy-path · **Priority**: High

**Source**: trace-data / M2-FR-15  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/trace-data/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U4); `inception/requirements/requirements.md` §3; construction pass: `construction/trace-data/functional-design/business-rules.md` BR-TD-23, 24, 25, 27, 29

---

### TC-TD-004 — Eval's internal trace read returns binding facts only

**Context**: Eval reads the trace record internally, with no principal, per environment, and gets facts, never content. Covers M2-FR-17.

**Scenario**: The internal read is asked for a recorded trace's binding facts.

**Preconditions**:
- TD-001 has run

**Steps**:
1. Call the internal trace read for A's trace in E

**Expected outcome**: It returns the root's submitting instance, the acting agents and the ingest time, no content, and writes no attribution record.

**Construction detail** *(construction pass, RV109)*: `traceFactsForEval(E, trace)` returns `{ rootSubmittingInstance, actingAgents, ingested }`: the instance stamped on the trace's root item (no `parentSpanId`), the distinct logical agents stamped on its items, sorted, and the earliest recorded at. A trace of E2 asked for in E returns no facts.

**Scope**: happy-path · **Priority**: Medium

**Source**: trace-data / M2-FR-17  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/trace-data/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U4); `inception/requirements/requirements.md` §3; construction pass: `construction/trace-data/functional-design/business-rules.md` BR-TD-30

---

### TC-TD-005 — A batch with a malformed item, an item with a member beyond its bound and a reserved-attribute item records the rest *(run 2)*

**Context**: Validation is per item: a bad item is rejected with its reason while the rest are recorded. An item is malformed when a required attribute of its kind is missing, an identifier is not well-formed, or a member is beyond its bound *(run 2)*. Covers M2-FR-12; M2-FR-11.

**Scenario**: A's instance submits a batch of one valid item, one malformed item (a required attribute missing), one item with a defined member beyond its bound *(run 2)*, and one item setting a reserved attribute.

**Preconditions**:
- As TD-001
- The member bounds read from span contract v1 as published *(run 2)*

**Steps**:
1. Submit the mixed batch
2. Read the response and the recorded items

**Expected outcome**: The submission is accepted. The valid item is recorded. The other three are rejected, each listed with its reason: the missing attribute and the member beyond its bound each as malformed *(run 2)*, and the reserved attribute as its own reason.

**Construction detail** *(construction pass, RV109)*: The answer is **200**. `accepted` 1; `rejected` lists three entries in submission order, each with its `pointer` (`/resourceSpans/{r}/scopeSpans/{s}/spans/{i}`), its `reason`, and `traceId` and `spanId` when each is well-formed: the missing required attribute as `required_attribute_missing`, the member beyond its bound as `member_over_bound`, the reserved attribute as `reserved_attribute`. One reason per item, the first in judgement order.

**Scope**: negative · **Priority**: High

**Source**: trace-data / M2-FR-12; M2-FR-11  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/trace-data/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U4); `inception/requirements/requirements.md` §3; OBS @ `prd-observability-v1.1`, `aiprd-docs/observability/requirements/prd.md`:354 (FR-008), 972, 1338 *(run 2)*; story cross-reference US-06 (not a source) *(run 2)*; construction pass: `construction/trace-data/functional-design/business-rules.md` BR-TD-05 to 07; span contract v1 *Item judgement*

---

### TC-TD-006 — A submission with a revoked credential is refused whole

**Context**: A submission is refused only for its credential, declared version, environment, a delegation credential, a body over the body bound, or a body that cannot be parsed *(run 2)*. A refused submission records nothing, the attribution record included *(run 2)*, and carries no settings. Covers M2-FR-03; M2-FR-12.

**Scenario**: A's instance submits after its credential is revoked.

**Preconditions**:
- A's instance credential is revoked, and the revocation bound has elapsed

**Steps**:
1. Submit a valid batch with the revoked credential
2. Read the response, the recorded items and the attribution records for the attempt *(run 2)*

**Expected outcome**: The submission is refused whole: nothing is recorded, no attribution record is written for it *(run 2)*, and the response carries no settings.

**Construction detail** *(construction pass, RV109)*: **401 `credential_refused`** at check step 4, a Problem with no `SubmissionResult` member. No row in `trace_items` or `trace_identities`, no attribution record, and the `spans.refused` event logged with its code and step.

**Scope**: negative · **Priority**: High

**Source**: trace-data / M2-FR-03; M2-FR-12  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/trace-data/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U4); `inception/requirements/requirements.md` §3; OBS @ `prd-observability-v1.1`, `aiprd-docs/observability/requirements/prd.md`:354 (FR-008), 1332 *(run 2)*; story cross-reference US-06 (not a source) *(run 2)*; construction pass: `construction/trace-data/functional-design/business-rules.md` BR-TD-02, 04, 31

---

### TC-TD-007 — A submission presenting a delegation credential is refused

**Context**: Span submission is evaluated under no origin; a delegation credential has no place in it. A refused submission records nothing, the attribution record included, and carries no settings *(run 2)*. Covers M2-FR-03; M2-FR-12; M2-FR-13 *(run 2)*.

**Scenario**: A's instance submits with a delegation credential beside its agent credential.

**Preconditions**:
- As TD-001

**Steps**:
1. Submit a valid batch presenting a delegation credential
2. Read the response, the recorded items and the attribution records for the attempt *(run 2)*

**Expected outcome**: The submission is refused whole: nothing is recorded, no attribution record is written for it, and the response carries no settings *(run 2)*.

**Construction detail** *(construction pass, RV109)*: A `Soorma-Delegation` header is **401 `credential_refused`** at check step 2, before verification. Nothing is recorded, no attribution record, no settings.

**Scope**: negative · **Priority**: High

**Source**: trace-data / M2-FR-03; M2-FR-12; M2-FR-13 *(run 2)*  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/trace-data/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U4); `inception/requirements/requirements.md` §3; OBS @ `prd-observability-v1.1`, `aiprd-docs/observability/requirements/prd.md`:354 (FR-008), 381 (FR-011), 1339 *(run 2)*; story cross-reference US-06 (not a source) *(run 2)*; construction pass: `construction/trace-data/functional-design/business-rules.md` BR-TD-01, 02, 04

---

### TC-TD-008 — A submission declaring an unsupported span contract version is refused

**Context**: Ingest accepts only the current and previous versions. A refused submission records nothing, the attribution record included, and carries no settings *(run 2)*. Covers M2-FR-12; M2-FR-13 *(run 2)*.

**Scenario**: A's instance submits declaring an undefined version, then declaring none.

**Preconditions**:
- As TD-001

**Steps**:
1. Submit a batch declaring `spanContractVersion: 9`
2. Submit a batch declaring no version
3. After each, read the response, the recorded items and the attribution records for the attempt *(run 2)*

**Expected outcome**: Both submissions are refused whole: nothing is recorded, no attribution record is written for either, and neither response carries settings *(run 2)*.

**Construction detail** *(construction pass, RV109)*: The version is the **`Soorma-Span-Contract-Version` header**. `9`, and a missing header, are each **400 `unsupported_contract_version`** naming that header, with `supportedSpanContractVersions: [1]`. A missing or unaccepted `Soorma-Contract-Version` (`0.1.0` included) is refused the same way first. Nothing recorded, no attribution record, no settings.

**Scope**: negative · **Priority**: Medium

**Source**: trace-data / M2-FR-12; M2-FR-13 *(run 2)*  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/trace-data/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U4); `inception/requirements/requirements.md` §3; OBS @ `prd-observability-v1.1`, `aiprd-docs/observability/requirements/prd.md`:354 (FR-008), 381 (FR-011), 1333 *(run 2)*; story cross-reference US-06 (not a source) *(run 2)*; construction pass: `construction/trace-data/functional-design/business-rules.md` BR-TD-02 step 5, 04

---

### TC-TD-009 — An agent without trace:read cannot read traces

**Context**: Reads require `trace:read` in the agent's effective authority. Covers M2-FR-15.

**Scenario**: Agent B, holding no `trace:read`, reads A's run.

**Preconditions**:
- TD-001 has run
- B lacks `trace:read`

**Steps**:
1. B's instance reads A's run through S5

**Expected outcome**: The read is denied, and no item is returned.

**Construction detail** *(construction pass, RV109)*: **403 `forbidden`**: P3's `evaluate` over `{trace:read}`, containment failing. No items returned, no attribution record, and `traces.read_denied` logged.

**Scope**: negative · **Priority**: High

**Source**: trace-data / M2-FR-15  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/trace-data/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U4); `inception/requirements/requirements.md` §3; construction pass: `construction/trace-data/functional-design/business-rules.md` BR-TD-24, 29, 31

---

### TC-TD-010 — Another environment's credential reads nothing, and a caller-supplied scope is refused

**Context**: Every item keys on environment, and no read crosses one. A caller-supplied scope beside the credential is refused. Covers M2-FR-17; M2-FR-04.

**Scenario**: An agent of E2 reads E's traces; then R adds a scope parameter.

**Preconditions**:
- TD-001 has run
- An agent in E2 holds `trace:read` in E2

**Steps**:
1. E2's agent reads, naming A's trace identifier
2. R reads with a scope parameter naming E2 beside its envelope

**Expected outcome**: E2's agent receives nothing of E's. R's request is refused for the caller-supplied scope.

**Construction detail** *(construction pass, RV109)*: E2's agent's read is answered by E2's S5, keyed on E2: no item of E. At E's S5, E2's credential is **401 `credential_refused`** (step 4). R's scope inside the draft (`/draft/scope`) is **400 `stamped_field_set`**; a `scope` member at the body's top level is **400 `unknown_field`**.

**Scope**: negative · **Priority**: High

**Source**: trace-data / M2-FR-17; M2-FR-04  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/trace-data/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U4); `inception/requirements/requirements.md` §3; construction pass: `construction/trace-data/functional-design/business-rules.md` BR-TD-23, 28

---

### TC-TD-011 — An agent's request needing a human-only permission is refused before containment

**Context**: U4 changes `evaluate` so that a required human-only authority is refused by shape before containment is asked (UG-Q2 A). Covers M2-FR-05.

**Scenario**: An agent's request whose required authority is a human-only family member reaches `evaluate`.

**Preconditions**:
- U3 is built

**Steps**:
1. Evaluate an agent request requiring `memory:approve:{Tax}`
2. Repeat on S4's path with an M1 human-only permission

**Expected outcome**: Both are refused as human-only, and containment is never asked. S4's M1 behaviour is unchanged.

**Construction detail** *(construction pass, RV109)*: The required permission is written **`memory:approve:tax`**: a capitalised domain (`{Tax}`) is `malformed_request` at the schema, before `evaluate`. `evaluate` refuses it as **400 `human_only_permission`** before containment, and P11 is not asked, on S5 and on S4.

> **Pointer note** *(G4, RV123-Q2 A)*: the refusal is **403 `forbidden`**, with the internal reason `human_only_permission` in the log only. `contract/conventions/errors.md`:24 defines the code `human_only_permission` for a registration whose standing set holds a human-only permission; an agent calling an operation that needs one is refused `forbidden` by P3 (U3 TC-AE-026). G4's `flows.test.ts` asserts P3's answer.

**Scope**: negative · **Priority**: High

**Source**: trace-data / M2-FR-05  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/trace-data/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U4); `inception/requirements/requirements.md` §3; construction pass: `construction/trace-data/functional-design/business-rules.md` BR-TD-24 (the placeholder note)

---

### TC-TD-012 — Span submission fails as an availability failure when attribution cannot be recorded *(run 2)*

**Context**: Attribution is recorded synchronously, and the operation fails closed when it cannot be (#31's work-around). At span ingest that failure is an **availability failure**, not a refusal ground: nothing is recorded, the attribution record included, and no settings are returned *(run 2)*. Covers M2-FR-04; M2-FR-03; M2-FR-12; M2-FR-13 *(run 2)*; M2-NFR-12.

**Scenario**: A's instance submits while E's attribution store is unavailable.

**Preconditions**:
- As TD-001
- The attribution store is made unavailable

**Steps**:
1. Submit a valid batch
2. Read the response *(run 2)*
3. Make the attribution store available again; read the items and the attribution records for the attempt *(run 2)*

**Expected outcome**: The submission fails as an availability failure, reported as distinct from every refusal ground *(run 2)*. No item is recorded, no attribution record is written for it, and the response carries no settings *(run 2)*.

**Construction detail** *(construction pass, RV109)*: **503 `unavailable`** with `Retry-After: 5`: no `SubmissionResult`, no item, no identity, no attribution record. It is not a refusal code.

**Scope**: negative · **Priority**: High

**Source**: trace-data / M2-FR-04; M2-FR-03; M2-FR-12; M2-FR-13 *(run 2)*  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/trace-data/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U4); `inception/requirements/requirements.md` §3; OBS @ `prd-observability-v1.1`, `aiprd-docs/observability/requirements/prd.md`:354 (FR-008), 381 (FR-011), 1340 *(run 2)*; story cross-reference US-06 (not a source) *(run 2)*; construction pass: `construction/trace-data/functional-design/business-rules.md` BR-TD-17, 19

---

### TC-TD-013 — Items beyond the item bound are rejected as beyond bound, in submission order, whatever their form *(run 2)*

**Context**: Ingest enforces the item bound itself; the SDK's splitting is not relied on (the server's part of OBS FR-024, M2-FR-17). Items after the bound, in submission order, are rejected per item with the reason *beyond bound*, distinct from malformed, whatever their form; the items within the bound are judged as any item is. Covers M2-FR-12; M2-FR-17.

**Scenario**: A raw client that does not split submits more items than the item bound, spread across two resource groups.

**Preconditions**:
- As TD-001, the submission made as a raw call (M2-FR-39)
- The item bound read from span contract v1 as published, with its submission order
- Sampling and capture at their defaults

**Steps**:
1. Build a batch of the item bound plus two items across two resource groups, in which the last item within the bound, in submission order, is malformed, and of the two after it one is well-formed and one sets a reserved attribute
2. Submit it as one raw call
3. Read the response, the recorded items and the attribution records
4. Submit the well-formed item from after the bound alone, as a raw call

**Expected outcome**: The submission is accepted, with one attribution record and the settings. The well-formed items within the bound are recorded; the malformed one within it is listed as malformed. Both items after the bound are listed as *beyond bound*, the reserved-attribute one included, and neither is recorded. The count dropped is zero: no item beyond the bound is counted as dropped. At step 4 the resubmitted item is accepted and recorded, neither counted already recorded nor rejected *duplicate*: an item beyond the bound spends no identity *(run 3)*.

**Construction detail** *(construction pass, RV109)*: The item bound is **512**, read from `contract/span-contract/v1/bounds.json`. A batch of 514 items gives **200** with `accepted` 511, `rejected` 3 (the malformed item within the bound with its malformed reason, and the two after it as **`beyond_bound`**, not judged), `droppedBySampling` 0, `alreadyRecorded` 0. At step 4 the resubmitted item is `accepted` 1.

**Scope**: negative · **Priority**: High

**Source**: trace-data / M2-FR-12; M2-FR-17  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/trace-data/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U4); `inception/requirements/requirements.md` §3; OBS @ `prd-observability-v1.1`, `aiprd-docs/observability/requirements/prd.md`:971 (*Item bound*), 975-980 (submission order), 1336; OBS @ `prd-observability-v1.2`, `aiprd-docs/observability/requirements/prd.md`:377 (FR-008), 683-685 (§7a *Item Identity*, which items meet the rule) *(run 3)*; story cross-references US-06, US-07, US-28 (not sources); US-07's non-default sampling within the bound is U5's; construction pass: `construction/trace-data/functional-design/business-rules.md` BR-TD-05, 07, 20, 21; construction/trace-data/nfr-requirements/nfr-requirements.md NFR-TD-10 (the bounds as published)

---

### TC-TD-014 — A body over the body bound is refused whole, checked before the credential, and nothing is recorded *(run 2)*

**Context**: An over-size body is a refusal ground: refused whole, nothing recorded, the attribution record included, no settings. The body's size is checked first, before the credential, as the wire contract's check order states (M2-TECH-10). A raw client that does not split meets it without the SDK. Covers M2-FR-12; M2-FR-13; M2-FR-04.

**Scenario**: A raw client submits a body just over the body bound, first with a valid credential, then with a revoked one.

**Preconditions**:
- As TD-001, the submissions made as raw calls (M2-FR-39)
- The body bound read from span contract v1 as published
- A second instance credential of A, revoked, with the revocation bound elapsed (as TD-006)

**Steps**:
1. Build a submission whose body is just over the published body bound
2. Submit it with A's valid instance credential
3. Read the response, the recorded items and the attribution records for the attempt
4. Submit the same body with the revoked credential, and read the response

**Expected outcome**: At step 2 the submission is refused whole for its size: nothing is recorded, no attribution record is written for it, and the response carries no settings. At step 4 it is refused for its size, not for the credential: size is judged first.

**Construction detail** *(construction pass, RV109)*: The body bound is **16,777,216 bytes**, from `bounds.json`, never a constant. A body of 16,777,217 bytes is **413 `payload_too_large`** with either credential: size is check step 1, before the credential is read. A declared `Content-Length` above the bound takes no reservation from S5's byte budget.

**Scope**: negative · **Priority**: High

**Source**: trace-data / M2-FR-12; M2-FR-13; M2-FR-04  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/trace-data/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U4); `inception/requirements/requirements.md` §3 (M2-TECH-10); `contract/conventions/errors.md` (*Check order*, step 1, which M2-TECH-10 cites); OBS @ `prd-observability-v1.1`, `aiprd-docs/observability/requirements/prd.md`:973 (*Body bound*), 1334; story cross-references US-06, US-28 (not sources); construction pass: `construction/trace-data/functional-design/business-rules.md` BR-TD-02 step 1; construction/trace-data/nfr-requirements/nfr-requirements.md NFR-TD-02

---

### TC-TD-015 — A body that cannot be parsed is refused whole, and nothing is recorded *(run 2)*

**Context**: An unparseable body is a refusal ground, not a bound: refused whole, nothing recorded, the attribution record included, no settings. Covers M2-FR-12; M2-FR-13; M2-FR-04.

**Scenario**: A's instance submits a body no reading could parse.

**Preconditions**:
- As TD-001, the submission made as a raw call (M2-FR-39)

**Steps**:
1. Build a submission declaring span contract v1 whose body is cut off mid-document
2. Submit it with A's valid instance credential
3. Read the response, the recorded items and the attribution records for the attempt

**Expected outcome**: The submission is refused whole as unparseable: nothing is recorded, no attribution record is written for it, and the response carries no settings.

**Construction detail** *(construction pass, RV109)*: **400 `malformed_request`**, refused whole at check step 6 (the parse boundary). A lone surrogate in any string is the same refusal.

*Pointer note (Code Generation, CG-TD-D4 A, RV122)*: "a lone surrogate" here is the raw form, invalid UTF-8, so not JSON, refused whole. An escaped `\ud800` inside an item rejects that item as `type` (BR-TD-09); an escaped one outside any item (a top-level member other than `resourceSpans`, or a resource or scope group with no item under it) is 400 `malformed_request` at its pointer.

**Scope**: negative · **Priority**: High

**Source**: trace-data / M2-FR-12; M2-FR-13; M2-FR-04  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/trace-data/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U4); `inception/requirements/requirements.md` §3; OBS @ `prd-observability-v1.1`, `aiprd-docs/observability/requirements/prd.md`:1004-1005, 1335; where an unparseable body ends and a malformed item begins is U4's Functional Design (TD-FD-R1), so this case uses a body no reading could parse; story cross-reference US-06 (not a source); construction pass: `construction/trace-data/functional-design/business-rules.md` BR-TD-02 step 6, 03

---

### TC-TD-016 — Continuation spans are recorded as ordinary child items, and nothing is lost at a bound *(run 2)*

**Context**: Contract-named events and links beyond a span's count bound arrive on continuation spans (span contract v1, U2). Each continuation is otherwise an ordinary item, recorded as any child is, so no decision, feedback or link is lost at the bound. Covers M2-FR-12; M2-FR-11.

**Scenario**: A's instance submits an agent-invocation span whose decision and human-feedback events exceed its events count bound, and a span whose links exceed its links count bound, each with the continuation spans that carry the rest.

**Preconditions**:
- As TD-001
- The count bounds read from span contract v1 as published
- An agent of E holding `trace:read`, as TD-003

**Steps**:
1. Build the agent-invocation span with its events up to the events count bound, and continuation spans carrying, in order, the decision and human-feedback events beyond it
2. Build a span with its links up to the links count bound, and a continuation carrying the links beyond it
3. Submit them in one batch
4. Read the response
5. Read the trace's items, as TD-003

**Expected outcome**: The submission is accepted, with no item rejected. Each continuation is recorded as a child of the span it continues, stamped as any item is (class `asserted`, environment, logical agent, instance, content state, recorded-at time, contract version). Every decision and human-feedback event and every link submitted is recorded, in order, on the continued span or its continuations.

**Construction detail** *(construction pass, RV109)*: Each continuation is judged as span contract v1 *Continuation* says: a parent required, else `missing_member`; no attributes and only the three contract-named events, else `continuation_member`. Recorded as an ordinary child item, its recognised kind `continuation`.

**Scope**: happy-path · **Priority**: High

**Source**: trace-data / M2-FR-12; M2-FR-11  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/trace-data/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U4); `inception/requirements/requirements.md` §3; OBS @ `prd-observability-v1.1`, `aiprd-docs/observability/requirements/prd.md`:803 (§7a §1); story cross-reference US-06 (not a source); construction pass: `construction/trace-data/functional-design/business-rules.md` BR-TD-12, 25

---

### TC-TD-017 — A maximum-size well-formed item submitted alone is accepted: the floor at ingest *(run 2)*

**Context**: The body bound admits any single maximum-size well-formed item, so every well-formed item can be submitted alone and no split loses one. Ingest must honour it for a raw client. Covers M2-FR-12; M2-FR-17.

**Scenario**: A raw client submits, alone, an item at every member bound, counting only the members the contract defines.

**Preconditions**:
- As TD-001, the submission made as a raw call (M2-FR-39)
- The bounds read from span contract v1 as published

**Steps**:
1. Build a maximum-size well-formed item as TC-SC-009 does: every defined value at its size bound, every repeated member at its count bound, no member the contract does not define, in its resource and scope groups
2. Submit it alone as a raw call
3. Read the response, the recorded item and the attribution record

**Expected outcome**: The submission is not refused for size. The item is judged as any item is: it is recorded and stamped, one attribution record is written, and the response carries the settings.

**Construction detail** *(construction pass, RV109)*: U2's maximum-size fixture (TC-SC-009's) submitted alone: **200**, `accepted` 1, not 413. This is the floor at ingest.

**Scope**: happy-path · **Priority**: High

**Source**: trace-data / M2-FR-12; M2-FR-17  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/trace-data/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U4); `inception/requirements/requirements.md` §3; `inception/test-cases/span-contract/test-specs-narrative.md` (TC-SC-009); OBS @ `prd-observability-v1.1`, `aiprd-docs/observability/requirements/prd.md`:984-990 (*the floor*); story cross-reference US-28 (not a source); construction pass: `construction/trace-data/functional-design/business-rules.md` BR-TD-11; construction/trace-data/nfr-requirements/nfr-requirements.md NFR-TD-04 (S5's memory admits one such body at a time)

---

### TC-TD-018 — A submission into E on another environment's credential is refused, and nothing is recorded in E *(run 2)*

**Context**: No submission crosses an environment. A submission refused for its environment records nothing, the attribution record included, and carries no settings. Covers M2-FR-17; M2-FR-12; M2-FR-13.

**Scenario**: An instance of an agent registered in E2 submits to E's span ingest with its E2 credential.

**Preconditions**:
- As TD-001
- An agent registered in E2 whose instance holds a valid E2 credential

**Steps**:
1. The E2 instance submits a valid batch to E's span ingest with its E2 credential
2. Read the response
3. Read E's items and E's attribution records for the attempt

**Expected outcome**: The submission is refused whole: nothing is recorded in E, no attribution record is written for it, and the response carries no settings.

**Construction detail** *(construction pass, RV109)*: **401 `credential_refused`** at check step 4 (the credential's environment is not E). No row in E's store and no attribution record in E.

**Scope**: negative · **Priority**: High

**Source**: trace-data / M2-FR-17; M2-FR-12; M2-FR-13  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/trace-data/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U4); `inception/requirements/requirements.md` §3; OBS @ `prd-observability-v1.1`, `aiprd-docs/observability/requirements/prd.md`:354 (FR-008), 1332; story cross-reference US-25 (not a source); construction pass: `construction/trace-data/functional-design/business-rules.md` BR-TD-02 step 4, 28

---

### TC-TD-019 — A retry of a recorded item by the same logical agent, from either of its instances, is counted already recorded and writes nothing *(run 3)*

**Context**: One item per identity, and the first recorded wins. A later item under a recorded identity is a repeat when the recorded item is asserted, the logical agent stamped on it submits the later item from any of its instances, and the agent-asserted structure matches; stamps and content are never compared. A repeat is counted *already recorded*: nothing is written, it is never rejected, and the first submitter's instance stamp is kept. A submission whose items are all repeats is accepted, with its one attribution record. This is what makes a retry after a lost answer safe. Covers M2-FR-11; M2-FR-12; M2-FR-13; M2-NFR-01.

**Scenario**: A's first instance submits a batch of two items and has it recorded; it resubmits the same batch; then A's second instance submits the same two items with the same structure and different content.

**Preconditions**:
- As TD-001
- A has a second instance in E holding a valid agent credential
- Sampling and capture at their defaults

**Steps**:
1. A's first instance submits a batch of two valid items, X and Y, and reads the response
2. The first instance submits the same batch again, and reads the response
3. A's second instance submits X and Y with every agent-asserted structure member unchanged and a different value in each content attribute, and reads the response
4. Read X and Y, and the attribution records of the three submissions

**Expected outcome**: At step 1 both items are recorded. At steps 2 and 3 each submission is accepted with the settings, no item rejected, and both items counted already recorded. X and Y are each recorded once, unchanged from step 1: the first instance's instance stamp, the step-1 content and the step-1 recorded-at time. Each of the three submissions has exactly one attribution record, naming the instance that submitted it.

**Construction detail** *(construction pass, RV109)*: Step 1: `accepted` 2. Steps 2 and 3: **200**, `accepted` 0, `rejected` [], `alreadyRecorded` **2**. The compared set is the structure list less the reserved namespace; content, stamps and a resource's `service.instance.id` are not compared. `trace_items` holds X and Y once each, unchanged.

**Scope**: happy-path · **Priority**: High

**Source**: trace-data / M2-FR-11; M2-FR-12; M2-FR-13; M2-NFR-01  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/trace-data/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U4); `inception/requirements/requirements.md` §3; OBS @ `prd-observability-v1.2`, `aiprd-docs/observability/requirements/prd.md`:314 (FR-001), 377 (FR-008), 404 (FR-011), 661-674 and 702 (§7a *Item Identity*), 1424 (§9 *Failure Modes*), 1500 (durability); story cross-reference US-06 (not a source); construction pass: `construction/trace-data/functional-design/business-rules.md` BR-TD-20, 21, 33, 34

---

### TC-TD-020 — An item under a recorded identity from another logical agent, or with different structure, is rejected duplicate and the record is unchanged *(run 3)*

**Context**: Every later item under a recorded identity that is not a repeat is rejected per item with the reason *duplicate*, distinct from malformed and beyond bound. The reason discloses only that the identity is recorded in E, never by whom, when or what, and no recorded item is rewritten. The rest of the submission is recorded. Covers M2-FR-11; M2-FR-12.

**Scenario**: After A records item X, agent B submits an item under X's identity; then A submits under X's identity an item whose structure differs.

**Preconditions**:
- As TD-001, with A's item X recorded in E
- B is registered in E and its instance holds a valid agent credential

**Steps**:
1. B's instance submits a batch of a valid item of its own, Z, and an item with X's trace and span identifiers and X's structure
2. Read the response
3. A's instance submits a batch with an item under X's identity whose name differs from X's
4. Read the response, X, Z, and the attribution records of both submissions

**Expected outcome**: Both submissions are accepted, each with one attribution record and the settings. In each response the item under X's identity is listed as rejected with the reason *duplicate*, a reason distinct from malformed and beyond bound, and nothing in the response names X's submitter, recorded-at time or content. Z is recorded. X is unchanged: A's stamps, its name and its content as first recorded. No item is counted already recorded.

**Construction detail** *(construction pass, RV109)*: Each rejected entry is `{ pointer, reason: "duplicate", traceId, spanId }` and nothing more. `duplicate` is final: an SDK never retries it.

**Scope**: negative · **Priority**: High

**Source**: trace-data / M2-FR-11; M2-FR-12  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/trace-data/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U4); `inception/requirements/requirements.md` §3; OBS @ `prd-observability-v1.2`, `aiprd-docs/observability/requirements/prd.md`:377 (FR-008), 667-678 (§7a *Item Identity*), 1425 (§9 *Failure Modes*); story cross-reference US-06 (not a source); construction pass: `construction/trace-data/functional-design/business-rules.md` BR-TD-07, 20, 33

---

### TC-TD-021 — Within one submission the identity rule applies in submission order, and a rejected earlier item spends no identity *(run 3)*

**Context**: The identity rule applies within one submission, in submission order: a later item matching an earlier one the submission records is already recorded, and one that differs is *duplicate*. A malformed or reserved-attribute item is never recorded and spends no identity, so a well-formed later item under its identity is recorded. Covers M2-FR-11; M2-FR-12; M2-FR-13.

**Scenario**: A's instance submits one batch holding, in submission order: P; P again unchanged; an item under P's identity with a different name; a malformed item under identity Q (a required attribute missing); a well-formed item under Q; an item under identity R setting a reserved attribute; a well-formed item under R.

**Preconditions**:
- As TD-001; no item under P, Q or R is recorded in E
- Sampling and capture at their defaults

**Steps**:
1. Submit the batch in the order the scenario gives
2. Read the response, the items under P, Q and R, and the submission's attribution record

**Expected outcome**: The submission is accepted with one attribution record and the settings. The first P is recorded; the second P is counted already recorded; the differing item under P's identity is rejected *duplicate*. The malformed Q item is rejected malformed, and the well-formed Q item is recorded. The R item setting a reserved attribute is rejected for it, and the well-formed R item is recorded. The response counts one already recorded and lists three rejected items. One item is recorded under each of P, Q and R, each the one the expected outcome names.

**Construction detail** *(construction pass, RV109)*: **200**, `accepted` 3, `alreadyRecorded` 1, `rejected` 3 in submission order: P's differing item `duplicate`, the malformed Q item with its malformed reason (`required_attribute_missing`), the R item `reserved_attribute`. The sum equals the item count, 7.

**Scope**: negative · **Priority**: High

**Source**: trace-data / M2-FR-11; M2-FR-12; M2-FR-13  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/trace-data/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U4); `inception/requirements/requirements.md` §3; OBS @ `prd-observability-v1.2`, `aiprd-docs/observability/requirements/prd.md`:377 (FR-008), 679-685 (§7a *Item Identity*); story cross-reference US-06 (not a source); construction pass: `construction/trace-data/functional-design/business-rules.md` BR-TD-07, 20, 21; construction/trace-data/nfr-requirements/nfr-requirements.md NFR-TD-07 (the in-memory pass in submission order)

---

### TC-TD-022 — An item the sampling rule drops spends no identity *(run 3)*

**Context**: The identity rule applies only to items the sampling rule keeps. A dropped item is counted as dropped, is not recorded, and spends no identity, so the same item in a later submission that the rule keeps is recorded, not already recorded and not *duplicate*. Sampling is applied at ingest whatever the flag, and a setting is effective from its stated time, never retroactively. Covers M2-FR-12; M2-FR-13.

**Scenario**: E's sampling setting drops trace T; A's instance submits an item in T; the setting then changes to keep every trace, and the instance submits the same item again.

**Preconditions**:
- As TD-001
- E's sampling setting drops T, effective from before step 1 (at U4, seeded in E's settings store; U5 sets it through its operation)
- A second setting, keeping every trace, effective from a stated time after step 2

**Steps**:
1. A's instance submits a batch of one valid item in T
2. Read the response and the items in T
3. After the second setting's effective time, submit the same batch again
4. Read the response and the items in T

**Expected outcome**: At step 2 the submission is accepted, the count dropped is one, no item is rejected or counted already recorded, and no item in T is recorded. At step 4 the item is recorded, the count dropped is zero, and it is neither counted already recorded nor rejected *duplicate*.

**Construction detail** *(construction pass, RV109)*: The settings are seeded as rows in `trace_settings` by the store's owner, as U4's tests do (U5 writes them through its operation). The first row's threshold drops T under the rule `R >= T`, whatever the sampled flag. Step 2: `droppedBySampling` 1, `accepted` 0. The second row's threshold is `0`, keeping every trace. **S5 is not restarted**: the settings are read in each ingest transaction, with no cache. Step 4: `accepted` 1, `droppedBySampling` 0, and each response's `settings` is the row in effect.

**Scope**: negative · **Priority**: Medium

**Source**: trace-data / M2-FR-12; M2-FR-13  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/trace-data/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U4); `inception/requirements/requirements.md` §3; OBS @ `prd-observability-v1.2`, `aiprd-docs/observability/requirements/prd.md`:377 (FR-008, "an item that the sampling rule keeps"), 683-685 (§7a *Item Identity*); story cross-reference US-07 (not a source); setting non-default sampling through an operation is U5's; construction pass: `construction/trace-data/functional-design/business-rules.md` BR-TD-14, 16, 20; construction/trace-data/nfr-requirements/nfr-requirements.md NFR-TD-12

---

### TC-TD-023 — The same trace and span identifiers in another environment are another identity *(run 3)*

**Context**: The identity rule is checked within one environment, never across: an item is identified by (environment, trace, span), and the same identifiers in another environment are another identity. Neither item is a repeat or a duplicate of the other, and neither environment's read shows the other's. Covers M2-FR-17; M2-FR-11; M2-FR-12.

**Scenario**: A's item X is recorded in E; an agent registered in E2 submits, to E2's span ingest, an item with X's trace and span identifiers and different structure.

**Preconditions**:
- As TD-001, with A's item X recorded in E
- An agent registered in E2 whose instance holds a valid E2 credential
- An agent of E holding `trace:read`, as TD-003, and an agent of E2 holding `trace:read` in E2

**Steps**:
1. The E2 instance submits to E2's span ingest a batch of one valid item with X's trace and span identifiers and a different name
2. Read the response
3. E's reader reads X's trace in E; E2's reader reads the same trace identifier in E2

**Expected outcome**: The E2 submission is accepted; the item is recorded in E2, neither counted already recorded nor rejected *duplicate*. E's reader sees only X, unchanged; E2's reader sees only E2's item. One trace identifier names two traces, one in each environment.

**Construction detail** *(construction pass, RV109)*: E2's submission is answered by E2's S5, **200** `accepted` 1. `trace_identities` holds the identifiers once in each environment's store.

**Scope**: happy-path · **Priority**: High

**Source**: trace-data / M2-FR-17; M2-FR-11; M2-FR-12  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/trace-data/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U4); `inception/requirements/requirements.md` §3; OBS @ `prd-observability-v1.2`, `aiprd-docs/observability/requirements/prd.md`:314 (FR-001), 512 (FR-023), 703 (§7a *Item Identity*); story cross-reference US-25 (not a source); construction pass: `construction/trace-data/functional-design/business-rules.md` BR-TD-20, 28, 34

---

### TC-TD-024 — A reflection run pages a window of items in order, each item once *(construction pass)*

**Context**: The agent's read is throughput-shaped: a reflecting agent pages a window of its environment's items in a fixed order, a page at a time, and must see each item once. Covers M2-FR-15; M2-FR-17.

**Scenario**: R reads a recorded-at window holding more items than one page, with a small `limit`, following `nextCursor` to the end.

**Preconditions**:
- As TD-003, with at least 7 items of A recorded in E inside one recorded-at window
- R holds `trace:read`

**Steps**:
1. R sends `POST /trace-reads` with the selection `{ from, to }` over that window and `limit` 3
2. R repeats the read with the same selection and each answer's `nextCursor` as `cursor`, until an answer carries no `nextCursor`
3. R reads the same window once more with no `limit`

**Expected outcome**: Each answer holds at most 3 items; the pages together hold every item in the window exactly once, ordered by (recorded at, trace, span); only the last answer has no `nextCursor`. With no `limit`, one page holds up to 512 items, the default, so the whole window comes back in one answer. Each read writes one attribution record.

**Scope**: happy-path · **Priority**: High

**Source**: trace-data / M2-FR-15; M2-FR-17  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/trace-data/code/`  
**Technical references**: `construction/trace-data/functional-design/business-rules.md` BR-TD-25, 26, 29; `construction/trace-data/nfr-requirements/nfr-requirements.md` NFR-TD-10, 14; `contract/conventions/README.md` (*Lists*)

---

### TC-TD-025 — A read outside the read's bounds is refused, and nothing is returned *(construction pass)*

**Context**: The read's inputs are bounded: `limit` 1 to 512, at most 64 logical agents and 16 kinds, and exactly one selection form. A read outside them is invalid input, refused before any item is read. Covers M2-FR-15.

**Scenario**: R sends reads that break each bound in turn.

**Preconditions**:
- As TD-003

**Steps**:
1. R reads with `limit` 0, then with `limit` 513
2. R reads a window with 65 entries in `logicalAgents`, then with 17 entries in `kinds`
3. R reads with both `traceId` and `{ from, to }`, then with neither
4. R reads a window whose `from` is not before its `to`
5. After each, read the answer and the attribution records

**Expected outcome**: Each read is **400 `malformed_request`** with a pointer to the failing member (`/limit`, `/logicalAgents`, `/kinds`, the selection). No item is returned, and no attribution record is written for any of them.

**Scope**: negative · **Priority**: High

**Source**: trace-data / M2-FR-15  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/trace-data/code/`  
**Technical references**: `construction/trace-data/functional-design/business-rules.md` BR-TD-23, 25; `construction/trace-data/nfr-requirements/nfr-requirements.md` NFR-TD-10; `contract/conventions/errors.md` (`malformed_request`)

---

### TC-TD-026 — A cursor used with another selection, by another caller, or altered is refused *(construction pass)*

**Context**: A cursor is valid only for the same caller, environment and selection, and reveals nothing about the records. Any other use is refused, so a cursor cannot be edited to read another selection. Covers M2-FR-15; M2-FR-17.

**Scenario**: R takes a `nextCursor` from a first page, then sends it with another selection; agent B, holding `trace:read`, sends R's cursor; R sends the cursor with one character changed.

**Preconditions**:
- As TC-TD-024, after its first page, with R holding a `nextCursor`
- B holds `trace:read` in E

**Steps**:
1. R reads a different window, sending R's `nextCursor` as `cursor`
2. B reads R's original window, sending R's `nextCursor` as `cursor`
3. R reads its original window, sending the cursor with one character changed
4. After each, read the answer

**Expected outcome**: Each read is **400 `malformed_request`** at `/cursor`. No item is returned.

**Scope**: negative · **Priority**: High

**Source**: trace-data / M2-FR-15; M2-FR-17  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/trace-data/code/`  
**Technical references**: `construction/trace-data/functional-design/business-rules.md` BR-TD-26; `contract/conventions/README.md` (*Lists*: a cursor valid only for the same caller, environment and selection)

---

### TC-TD-027 — A read with no draft, or with a member the read does not define, is refused *(construction pass)*

**Context**: The read's body is closed, and its draft is required: a missing draft or an undefined member is invalid input, refused by the check order before authority. Covers M2-FR-15; M2-FR-04.

**Scenario**: R reads without a `draft`, then with an extra top-level member.

**Preconditions**:
- As TD-003

**Steps**:
1. R sends `POST /trace-reads` with a selection and no `draft`
2. R sends a valid read with an extra top-level member `extra`
3. After each, read the answer and the attribution records

**Expected outcome**: Step 1 is **400 `malformed_request`** at `/draft`. Step 2 is **400 `unknown_field`** at `/extra`. No item is returned, and no attribution record is written.

**Scope**: negative · **Priority**: Medium

**Source**: trace-data / M2-FR-15; M2-FR-04  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/trace-data/code/`  
**Technical references**: `construction/trace-data/functional-design/business-rules.md` BR-TD-23; `contract/conventions/errors.md` (*Check order*, steps 5 and 6)

---

### TC-TD-028 — A read triggered by an event forwards its context, and S5 verifies the seal *(construction pass)*

**Context**: When a read is triggered by a Delivery, its draft carries the Delivery's envelope and seal, and the platform verifies the seal before using it. S5 holds the environment's seal ring to verify, and never seals. Covers M2-FR-15; M2-FR-04.

**Scenario**: R receives a Delivery from E's S4 and reads A's trace in response, forwarding the Delivery's envelope and seal.

**Preconditions**:
- As TD-003
- R subscribes on E's S4 and receives one Delivery, with its `envelope` and `seal`

**Steps**:
1. R sends `POST /trace-reads` whose draft carries `inbound: { envelope, seal }` copied from the Delivery, selecting A's trace
2. Read the answer and the read's attribution record

**Expected outcome**: The read is answered with A's items. Its attribution record carries the chain and origin built from the forwarded envelope.

**Scope**: happy-path · **Priority**: High

**Source**: trace-data / M2-FR-15; M2-FR-04  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/trace-data/code/`  
**Technical references**: `construction/trace-data/infrastructure-design/infrastructure-design.md` §4 (D-ID-TD-05); `construction/trace-data/functional-design/business-rules.md` BR-TD-23, 24, 29; `contract/conventions/envelope.md` (*Forwarded context and the seal*)

---

### TC-TD-029 — A read forwarding an altered seal, or another environment's envelope, is refused *(construction pass)*

**Context**: A forwarded context is used only when its seal verifies and its scope is this environment's. A seal that fails, or an envelope sealed in another environment, is refused, so no agent can forge or carry in a context. Covers M2-FR-04; M2-FR-17.

**Scenario**: R forwards a Delivery's envelope with one character of its seal changed; then R forwards a Delivery it received from E2's S4 to E's S5.

**Preconditions**:
- As TC-TD-028, with a Delivery from E's S4
- A Delivery received from E2's S4, by an agent of E2 whose envelope and seal R holds

**Steps**:
1. R reads at E's S5, forwarding E's Delivery's envelope with an altered seal
2. R reads at E's S5, forwarding E2's Delivery's envelope and seal
3. After each, read the answer and the attribution records

**Expected outcome**: Both reads are **400 `invalid_inbound_context`** at check step 7. No item is returned, and no attribution record is written.

**Scope**: negative · **Priority**: High

**Source**: trace-data / M2-FR-04; M2-FR-17  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/trace-data/code/`  
**Technical references**: `construction/trace-data/infrastructure-design/infrastructure-design.md` §4, §6.1 (each environment's ring only in its own S4 and S5); `contract/conventions/errors.md` (*Check order*, step 7); `contract/conventions/envelope.md`

---

### TC-TD-030 — S5's database role cannot rewrite or remove a recorded item or identity *(construction pass)*

**Context**: No recorded item is ever rewritten, and an identity is never deleted. S5's own role holds `SELECT` and `INSERT` only, so even S5 cannot change the record; the store refuses it. Covers M2-FR-11; M2-FR-12.

**Scenario**: A session connected as S5's role tries to change and remove the record, and to read what it is not granted.

**Preconditions**:
- As TD-001, with A's items recorded in E
- A session to E's store as `soorma_env_plane`, with S5's password, over TLS

**Steps**:
1. As `soorma_env_plane`, update a column of one of A's rows in `trace_items`
2. As `soorma_env_plane`, delete that row, then delete its row in `trace_identities`
3. As `soorma_env_plane`, insert a row into `trace_settings`
4. As `soorma_env_plane`, select from `grants` and from `agent_credentials`
5. Read A's items as TD-003 does

**Expected outcome**: Every statement in steps 1 to 4 is refused by the store for lack of privilege. A's items and identities are unchanged.

**Scope**: negative · **Priority**: High

**Source**: trace-data / M2-FR-11; M2-FR-12  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/trace-data/code/`  
**Technical references**: `construction/trace-data/infrastructure-design/infrastructure-design.md` §5 (D-ID-TD-06); `construction/trace-data/functional-design/business-rules.md` BR-TD-20, 34; `construction/trace-data/functional-design/domain-entities.md` (*Constraints*)

---

### TC-TD-031 — A submission of zero items is accepted, attributed, and returns the settings *(construction pass)*

**Context**: An absent container is empty, so a body with no items is an accepted submission of zero items, not a refusal: it is attributed and carries the settings, so an SDK learns the settings even with nothing to send. Covers M2-FR-12; M2-FR-13.

**Scenario**: A's instance submits the body `{}`, then a body whose `resourceSpans` is an empty array.

**Preconditions**:
- As TD-001

**Steps**:
1. Submit `{}`
2. Submit `{ "resourceSpans": [] }`
3. After each, read the response and the attribution records

**Expected outcome**: Each is **200** with `accepted` 0, `rejected` [], `droppedBySampling` 0, `alreadyRecorded` 0 and the settings. Each writes one attribution record and no item.

**Scope**: happy-path · **Priority**: Medium

**Source**: trace-data / M2-FR-12; M2-FR-13  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/trace-data/code/`  
**Technical references**: `construction/trace-data/functional-design/business-rules.md` BR-TD-03, 18, 21

---

### TC-TD-032 — A body whose containers are of the wrong form, or of another media type, is refused whole *(construction pass)*

**Context**: Above the items, the body's containers are the parse boundary: a container of the wrong form, or a media type other than JSON, refuses the whole submission, since there is no item to judge. Below a `spans` array everything is per item. Covers M2-FR-12; M2-FR-13.

**Scenario**: A's instance submits bodies whose containers are of the wrong form, then a valid body with another media type.

**Preconditions**:
- As TD-001, the submissions made as raw calls (M2-FR-39)

**Steps**:
1. Submit, one at a time: a top level that is an array; `resourceSpans` as a string; a `resourceSpans` entry that is `null`; `scopeSpans` as an object; `spans` as a number
2. Submit a valid body with `Content-Type: application/x-protobuf`
3. After each, read the response, the recorded items and the attribution records

**Expected outcome**: Each is **400 `malformed_request`** with the failing pointer. Nothing is recorded, no attribution record is written, and no response carries settings.

**Scope**: negative · **Priority**: Medium

**Source**: trace-data / M2-FR-12; M2-FR-13  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/trace-data/code/`  
**Technical references**: `construction/trace-data/functional-design/business-rules.md` BR-TD-03, 04; *Departures and Additions* item 5

---

### TC-TD-033 — Under a seeded `drop_content` setting, content is removed at ingest and structure is kept *(construction pass)*

**Context**: Capture is enforced at ingest, by name and role from the structure list, never by a value. Under `drop_content`, every content member is removed before recording, structure is kept, and the item reads as not captured. U4 runs at the defaults; the setting is seeded in the store here, and U5 sets it through its operation. Covers M2-FR-13; M2-FR-11.

**Scenario**: E's capture setting is seeded to `drop_content`; A's instance submits a model-call span carrying its model name, its input messages and a tenant attribute; R reads it.

**Preconditions**:
- As TD-003
- A row in `trace_settings` with capture `drop_content`, effective from before step 1, seeded by the store's owner

**Steps**:
1. A's instance submits the model-call span
2. Read the response's `settings`
3. R reads the item

**Expected outcome**: The response's `settings.capture` is `drop_content`. The item read back keeps `gen_ai.request.model` and its structure members, has no `gen_ai.input.messages` and no tenant attribute, and carries `soorma.content_state` `not_captured`.

**Scope**: happy-path · **Priority**: Medium

**Source**: trace-data / M2-FR-13; M2-FR-11  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/trace-data/code/`  
**Technical references**: `construction/trace-data/functional-design/business-rules.md` BR-TD-15, 16, 22, 27; span contract v1 `structure.json`

---
