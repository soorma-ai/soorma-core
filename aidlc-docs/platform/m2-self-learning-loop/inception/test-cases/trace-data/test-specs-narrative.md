# Test Specifications (Narrative): trace-data

**Unit**: `trace-data` (U4, `inception/application-design/unit-of-work.md`)  
**Unit abbreviation**: TD = trace-data  
**Scope**: happy-path-negative (happy path; invalid input, missing data, unauthorized access), as recorded in `aidlc-state.md`  
**Derived from**: `aidlc-docs/platform/m2-self-learning-loop/inception/application-design/unit-of-work.md` and `aidlc-docs/platform/m2-self-learning-loop/inception/requirements/requirements.md` only  
**Generated**: inception pass, 2026-12-19. IDs are permanent  
**Cases**: 12 (4 happy path, 8 negative)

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

**Context**: Every accepted submission's response carries the current settings, the rejected items and the count dropped. U4 runs at the defaults; U5 proves non-default settings. Covers M2-FR-13.

**Scenario**: A's instance submits a valid batch with the settings at their defaults.

**Preconditions**:
- As TD-001

**Steps**:
1. Submit a valid batch
2. Read the response

**Expected outcome**: The response shows sampling of every trace and capture `keep content as submitted`, no rejected items, and zero dropped.

**Scope**: happy-path · **Priority**: High

**Source**: trace-data / M2-FR-13  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/trace-data/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U4); `inception/requirements/requirements.md` §3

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

### TC-TD-005 — A batch with a malformed item and a reserved-attribute item records the rest

**Context**: Validation is per item: a bad item is rejected with its reason while the rest are recorded. Covers M2-FR-12; M2-FR-11.

**Scenario**: A's instance submits a batch of one valid item, one malformed item and one item setting a reserved attribute.

**Preconditions**:
- As TD-001

**Steps**:
1. Submit the mixed batch
2. Read the response and the recorded items

**Expected outcome**: The valid item is recorded. The other two are rejected, each listed with its reason.

**Scope**: negative · **Priority**: High

**Source**: trace-data / M2-FR-12; M2-FR-11  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/trace-data/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U4); `inception/requirements/requirements.md` §3

---

### TC-TD-006 — A submission with a revoked credential is refused whole

**Context**: A submission is refused only for its credential, declared version, environment or a delegation credential. A refused submission carries no settings. Covers M2-FR-03; M2-FR-12.

**Scenario**: A's instance submits after its credential is revoked.

**Preconditions**:
- A's instance credential is revoked, and the revocation bound has elapsed

**Steps**:
1. Submit a valid batch with the revoked credential

**Expected outcome**: The submission is refused whole: nothing is recorded, and the response carries no settings.

**Scope**: negative · **Priority**: High

**Source**: trace-data / M2-FR-03; M2-FR-12  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/trace-data/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U4); `inception/requirements/requirements.md` §3

---

### TC-TD-007 — A submission presenting a delegation credential is refused

**Context**: Span submission is evaluated under no origin; a delegation credential has no place in it. Covers M2-FR-03.

**Scenario**: A's instance submits with a delegation credential beside its agent credential.

**Preconditions**:
- As TD-001

**Steps**:
1. Submit a valid batch presenting a delegation credential

**Expected outcome**: The submission is refused whole, and nothing is recorded.

**Scope**: negative · **Priority**: High

**Source**: trace-data / M2-FR-03  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/trace-data/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U4); `inception/requirements/requirements.md` §3

---

### TC-TD-008 — A submission declaring an unsupported span contract version is refused

**Context**: Ingest accepts only the current and previous versions. Covers M2-FR-12.

**Scenario**: A's instance submits declaring an undefined version, then declaring none.

**Preconditions**:
- As TD-001

**Steps**:
1. Submit a batch declaring `spanContractVersion: 9`
2. Submit a batch declaring no version

**Expected outcome**: Both submissions are refused whole, and nothing is recorded.

**Scope**: negative · **Priority**: Medium

**Source**: trace-data / M2-FR-12  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/trace-data/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U4); `inception/requirements/requirements.md` §3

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

### TC-TD-012 — Span submission fails closed when attribution cannot be recorded

**Context**: Attribution is recorded synchronously, and the operation fails closed when it cannot be (#31's work-around). Covers M2-FR-04; M2-FR-03.

**Scenario**: A's instance submits while E's attribution store is unavailable.

**Preconditions**:
- As TD-001
- The attribution store is made unavailable

**Steps**:
1. Submit a valid batch

**Expected outcome**: The submission is refused as unavailable, and no item is recorded.

**Scope**: negative · **Priority**: High

**Source**: trace-data / M2-FR-04; M2-FR-03  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/trace-data/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U4); `inception/requirements/requirements.md` §3

---
