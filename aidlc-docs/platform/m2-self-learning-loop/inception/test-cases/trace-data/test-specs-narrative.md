# Test Specifications (Narrative): trace-data

**Unit**: `trace-data` (U4, `inception/application-design/unit-of-work.md`)  
**Unit abbreviation**: TD = trace-data  
**Scope**: happy-path-negative (happy path; invalid input, missing data, unauthorized access), as recorded in `aidlc-state.md`  
**Derived from**: `aidlc-docs/platform/m2-self-learning-loop/inception/application-design/unit-of-work.md` and `aidlc-docs/platform/m2-self-learning-loop/inception/requirements/requirements.md` only  
**Generated**: inception pass, 2026-12-19. IDs are permanent  
**Revised**: 2026-12-21, run 2 (re-opened by PRD re-intake run 2 at OBS @ `prd-observability-v1.1`; RV48, RV52), scoped to what the re-run `requirements.md` changes (M2-FR-04, 12, 13, 17; prd-intake.md Step 9.6). TC-TD-005 to 008 and 012 revised, TC-TD-013 to 018 added, each changed line marked *(run 2)*; every other case unchanged. Cases are still derived from the two artifacts above only (qa-test-cases 1.4); each run-2 case's technical references also point at the OBS v1.1 lines requirements.md cites and at the stories that state the same behaviour, as cross-references, not sources. No bound value is stated: each case reads the values span contract v1 publishes  
**Revised**: 2026-12-24, run 3 (re-opened by PRD re-intake run 3 at OBS @ `prd-observability-v1.2`; RV99, RV101), scoped to what the re-run `requirements.md` changes (the identity rule: M2-FR-11, 12, 13, 17; prd-intake.md Step 9.6). TC-TD-002 and 013 revised, TC-TD-019 to 023 added, each changed line marked *(run 3)*; every other case re-checked and unchanged. Cases are still derived from the two artifacts above only (qa-test-cases 1.4); the OBS v1.2 lines requirements.md cites and the stories stating the same behaviour are cross-references, not sources. No wire name is stated for the new reason or count: each case names them as requirements.md does (*duplicate*, *already recorded*)  
**Cases**: 23 (8 happy path, 15 negative) *(run 3; run 2: 18, 6 happy path, 12 negative; inception: 12, 4 happy path, 8 negative)*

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

**Scope**: happy-path · **Priority**: High

**Source**: trace-data / M2-FR-03; M2-FR-11; M2-FR-12  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/trace-data/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U4); `inception/requirements/requirements.md` §3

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

**Scope**: happy-path · **Priority**: High

**Source**: trace-data / M2-FR-13  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/trace-data/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U4); `inception/requirements/requirements.md` §3; OBS @ `prd-observability-v1.2`, `aiprd-docs/observability/requirements/prd.md`:404 (FR-011) *(run 3)*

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

**Scope**: happy-path · **Priority**: High

**Source**: trace-data / M2-FR-15  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/trace-data/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U4); `inception/requirements/requirements.md` §3

---

### TC-TD-004 — Eval's internal trace read returns binding facts only

**Context**: Eval reads the trace record internally, with no principal, per environment, and gets facts, never content. Covers M2-FR-17.

**Scenario**: The internal read is asked for a recorded trace's binding facts.

**Preconditions**:
- TD-001 has run

**Steps**:
1. Call the internal trace read for A's trace in E

**Expected outcome**: It returns the root's submitting instance, the acting agents and the ingest time, no content, and writes no attribution record.

**Scope**: happy-path · **Priority**: Medium

**Source**: trace-data / M2-FR-17  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/trace-data/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U4); `inception/requirements/requirements.md` §3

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

**Scope**: negative · **Priority**: High

**Source**: trace-data / M2-FR-12; M2-FR-11  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/trace-data/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U4); `inception/requirements/requirements.md` §3; OBS @ `prd-observability-v1.1`, `aiprd-docs/observability/requirements/prd.md`:354 (FR-008), 972, 1338 *(run 2)*; story cross-reference US-06 (not a source) *(run 2)*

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

**Scope**: negative · **Priority**: High

**Source**: trace-data / M2-FR-03; M2-FR-12  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/trace-data/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U4); `inception/requirements/requirements.md` §3; OBS @ `prd-observability-v1.1`, `aiprd-docs/observability/requirements/prd.md`:354 (FR-008), 1332 *(run 2)*; story cross-reference US-06 (not a source) *(run 2)*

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

**Scope**: negative · **Priority**: High

**Source**: trace-data / M2-FR-03; M2-FR-12; M2-FR-13 *(run 2)*  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/trace-data/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U4); `inception/requirements/requirements.md` §3; OBS @ `prd-observability-v1.1`, `aiprd-docs/observability/requirements/prd.md`:354 (FR-008), 381 (FR-011), 1339 *(run 2)*; story cross-reference US-06 (not a source) *(run 2)*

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

**Scope**: negative · **Priority**: Medium

**Source**: trace-data / M2-FR-12; M2-FR-13 *(run 2)*  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/trace-data/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U4); `inception/requirements/requirements.md` §3; OBS @ `prd-observability-v1.1`, `aiprd-docs/observability/requirements/prd.md`:354 (FR-008), 381 (FR-011), 1333 *(run 2)*; story cross-reference US-06 (not a source) *(run 2)*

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

**Scope**: negative · **Priority**: High

**Source**: trace-data / M2-FR-15  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/trace-data/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U4); `inception/requirements/requirements.md` §3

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

**Scope**: negative · **Priority**: High

**Source**: trace-data / M2-FR-17; M2-FR-04  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/trace-data/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U4); `inception/requirements/requirements.md` §3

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

**Scope**: negative · **Priority**: High

**Source**: trace-data / M2-FR-05  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/trace-data/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U4); `inception/requirements/requirements.md` §3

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

**Scope**: negative · **Priority**: High

**Source**: trace-data / M2-FR-04; M2-FR-03; M2-FR-12; M2-FR-13 *(run 2)*  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/trace-data/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U4); `inception/requirements/requirements.md` §3; OBS @ `prd-observability-v1.1`, `aiprd-docs/observability/requirements/prd.md`:354 (FR-008), 381 (FR-011), 1340 *(run 2)*; story cross-reference US-06 (not a source) *(run 2)*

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

**Scope**: negative · **Priority**: High

**Source**: trace-data / M2-FR-12; M2-FR-17  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/trace-data/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U4); `inception/requirements/requirements.md` §3; OBS @ `prd-observability-v1.1`, `aiprd-docs/observability/requirements/prd.md`:971 (*Item bound*), 975-980 (submission order), 1336; OBS @ `prd-observability-v1.2`, `aiprd-docs/observability/requirements/prd.md`:377 (FR-008), 683-685 (§7a *Item Identity*, which items meet the rule) *(run 3)*; story cross-references US-06, US-07, US-28 (not sources); US-07's non-default sampling within the bound is U5's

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

**Scope**: negative · **Priority**: High

**Source**: trace-data / M2-FR-12; M2-FR-13; M2-FR-04  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/trace-data/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U4); `inception/requirements/requirements.md` §3 (M2-TECH-10); `contract/conventions/errors.md` (*Check order*, step 1, which M2-TECH-10 cites); OBS @ `prd-observability-v1.1`, `aiprd-docs/observability/requirements/prd.md`:973 (*Body bound*), 1334; story cross-references US-06, US-28 (not sources)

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

**Scope**: negative · **Priority**: High

**Source**: trace-data / M2-FR-12; M2-FR-13; M2-FR-04  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/trace-data/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U4); `inception/requirements/requirements.md` §3; OBS @ `prd-observability-v1.1`, `aiprd-docs/observability/requirements/prd.md`:1004-1005, 1335; where an unparseable body ends and a malformed item begins is U4's Functional Design (TD-FD-R1), so this case uses a body no reading could parse; story cross-reference US-06 (not a source)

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

**Scope**: happy-path · **Priority**: High

**Source**: trace-data / M2-FR-12; M2-FR-11  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/trace-data/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U4); `inception/requirements/requirements.md` §3; OBS @ `prd-observability-v1.1`, `aiprd-docs/observability/requirements/prd.md`:803 (§7a §1); story cross-reference US-06 (not a source)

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

**Scope**: happy-path · **Priority**: High

**Source**: trace-data / M2-FR-12; M2-FR-17  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/trace-data/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U4); `inception/requirements/requirements.md` §3; `inception/test-cases/span-contract/test-specs-narrative.md` (TC-SC-009); OBS @ `prd-observability-v1.1`, `aiprd-docs/observability/requirements/prd.md`:984-990 (*the floor*); story cross-reference US-28 (not a source)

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

**Scope**: negative · **Priority**: High

**Source**: trace-data / M2-FR-17; M2-FR-12; M2-FR-13  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/trace-data/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U4); `inception/requirements/requirements.md` §3; OBS @ `prd-observability-v1.1`, `aiprd-docs/observability/requirements/prd.md`:354 (FR-008), 1332; story cross-reference US-25 (not a source)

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

**Scope**: happy-path · **Priority**: High

**Source**: trace-data / M2-FR-11; M2-FR-12; M2-FR-13; M2-NFR-01  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/trace-data/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U4); `inception/requirements/requirements.md` §3; OBS @ `prd-observability-v1.2`, `aiprd-docs/observability/requirements/prd.md`:314 (FR-001), 377 (FR-008), 404 (FR-011), 661-674 and 702 (§7a *Item Identity*), 1424 (§9 *Failure Modes*), 1500 (durability); story cross-reference US-06 (not a source)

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

**Scope**: negative · **Priority**: High

**Source**: trace-data / M2-FR-11; M2-FR-12  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/trace-data/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U4); `inception/requirements/requirements.md` §3; OBS @ `prd-observability-v1.2`, `aiprd-docs/observability/requirements/prd.md`:377 (FR-008), 667-678 (§7a *Item Identity*), 1425 (§9 *Failure Modes*); story cross-reference US-06 (not a source)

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

**Scope**: negative · **Priority**: High

**Source**: trace-data / M2-FR-11; M2-FR-12; M2-FR-13  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/trace-data/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U4); `inception/requirements/requirements.md` §3; OBS @ `prd-observability-v1.2`, `aiprd-docs/observability/requirements/prd.md`:377 (FR-008), 679-685 (§7a *Item Identity*); story cross-reference US-06 (not a source)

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

**Scope**: negative · **Priority**: Medium

**Source**: trace-data / M2-FR-12; M2-FR-13  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/trace-data/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U4); `inception/requirements/requirements.md` §3; OBS @ `prd-observability-v1.2`, `aiprd-docs/observability/requirements/prd.md`:377 (FR-008, "an item that the sampling rule keeps"), 683-685 (§7a *Item Identity*); story cross-reference US-07 (not a source); setting non-default sampling through an operation is U5's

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

**Scope**: happy-path · **Priority**: High

**Source**: trace-data / M2-FR-17; M2-FR-11; M2-FR-12  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/trace-data/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U4); `inception/requirements/requirements.md` §3; OBS @ `prd-observability-v1.2`, `aiprd-docs/observability/requirements/prd.md`:314 (FR-001), 512 (FR-023), 703 (§7a *Item Identity*); story cross-reference US-25 (not a source)

---
