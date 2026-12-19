# Test Specifications (Narrative): memory-data

**Unit**: `memory-data` (U7, `inception/application-design/unit-of-work.md`)  
**Unit abbreviation**: MD = memory-data  
**Scope**: happy-path-negative (happy path; invalid input, missing data, unauthorized access), as recorded in `aidlc-state.md`  
**Derived from**: `aidlc-docs/platform/m2-self-learning-loop/inception/application-design/unit-of-work.md` and `aidlc-docs/platform/m2-self-learning-loop/inception/requirements/requirements.md` only  
**Generated**: inception pass, 2026-12-19. IDs are permanent  
**Cases**: 14 (6 happy path, 8 negative)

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

### TC-MD-001 — An agent writes an episodic record citing spans it reaches

**Context**: An agent's write under `memory:write`, with citations accepted only under a reaching trace read, is acknowledged once durable. Covers M2-FR-19; M2-FR-18.

**Scenario**: Reflecting agent R writes an episodic record at agent scope citing two of A's spans.

**Preconditions**:
- A's run is recorded in E
- R holds `memory:write` and `trace:read`

**Steps**:
1. R's instance writes the record through S5
2. R's instance reads it back

**Expected outcome**: The record is durable, with provenance from R's credential and each citation recorded as accepted under R's read. R reads its own write.

**Scope**: happy-path · **Priority**: High

**Source**: memory-data / M2-FR-19; M2-FR-18  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/memory-data/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U7); `inception/requirements/requirements.md` §3

---

### TC-MD-002 — An agent writes a working record without citations

**Context**: Citations are optional; working records carry none. Covers M2-FR-19.

**Scenario**: R writes a working record at agent scope.

**Preconditions**:
- R holds `memory:write`

**Steps**:
1. R's instance writes a working record

**Expected outcome**: The record is durable at tier `working`, scope `agent`.

**Scope**: happy-path · **Priority**: Medium

**Source**: memory-data / M2-FR-19  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/memory-data/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U7); `inception/requirements/requirements.md` §3

---

### TC-MD-003 — An agent proposes its record into an active domain, with pins held

**Context**: Propose turns an episodic record into a frozen candidate in D, its pins held atomically. Covers M2-FR-22; M2-FR-23.

**Scenario**: R proposes its record from MD-001 into Tax.

**Preconditions**:
- MD-001 has run
- Tax is registered and active
- R holds `memory:propose`

**Steps**:
1. R's instance proposes the record into Tax
2. Read the record and its cited spans' pins

**Expected outcome**: The record is a frozen candidate in Tax, and each cited span is pinned.

**Scope**: happy-path · **Priority**: High

**Source**: memory-data / M2-FR-22; M2-FR-23  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/memory-data/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U7); `inception/requirements/requirements.md` §3

---

### TC-MD-004 — A proposed candidate is approved end to end

**Context**: Done when 2 and 3: the candidate created by propose is approved by the domain's holder through U6, proving U6's operations end to end. Covers M2-FR-23; M2-FR-22.

**Scenario**: S reviews and approves R's candidate.

**Preconditions**:
- MD-003 has run
- S holds `memory:approve:{Tax}`

**Steps**:
1. S lists Tax's candidates and reviews R's
2. S approves it as semantic

**Expected outcome**: The record is approved, semantic and environment-scoped, with its approval record and grant provenance, and its pins are kept.

**Scope**: happy-path · **Priority**: High

**Source**: memory-data / M2-FR-23; M2-FR-22  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/memory-data/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U7); `inception/requirements/requirements.md` §3

---

### TC-MD-005 — Another agent recalls the approved record with its provenance

**Context**: Done when 4: recall returns what the agent reaches, governance before ranking, each record with its provenance and approval records. Covers M2-FR-20.

**Scenario**: Agent B, holding `memory:read`, recalls with a query matching the approved record.

**Preconditions**:
- MD-004 has run
- B holds `memory:read`

**Steps**:
1. B's instance recalls with the query

**Expected outcome**: The approved record is returned, ranked, with tier, scope, provenance, approval state, writer, domain, citations as references, and its approval record with the captured grant provenance.

**Scope**: happy-path · **Priority**: High

**Source**: memory-data / M2-FR-20  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/memory-data/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U7); `inception/requirements/requirements.md` §3

---

### TC-MD-006 — Eval's internal read returns promotions and answers the domain query

**Context**: Eval reads promoted and approval records between two times, and asks whether D is registered and active, internally with no principal. Covers M2-FR-28.

**Scenario**: The internal read is asked for approvals in a window, and the domain query for Tax.

**Preconditions**:
- MD-004 has run

**Steps**:
1. Read promotions between a time before MD-004 and a time after
2. Ask whether Tax is registered and active

**Expected outcome**: The read returns MD-004's approval record. The domain query answers yes. Neither writes an attribution record.

**Scope**: happy-path · **Priority**: Medium

**Source**: memory-data / M2-FR-28  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/memory-data/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U7); `inception/requirements/requirements.md` §3

---

### TC-MD-007 — A citation of an absent or unreadable span gets one refusal

**Context**: A citation is accepted only if the span exists in E and is reached; absent and unreadable get one answer. Covers M2-FR-19.

**Scenario**: R writes citing a span that does not exist, then a span its read does not reach.

**Preconditions**:
- R holds `memory:write`; R's read does not reach span Z

**Steps**:
1. Write citing a nonexistent span
2. Write citing span Z

**Expected outcome**: Both writes are refused with the same answer, which does not reveal whether the span exists.

**Scope**: negative · **Priority**: High

**Source**: memory-data / M2-FR-19  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/memory-data/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U7); `inception/requirements/requirements.md` §3

---

### TC-MD-008 — A write supplying a platform-set attribute, or a session scope, is refused

**Context**: Platform-set attributes are rejected if supplied, and session scope is Out in M2. Covers M2-FR-18.

**Scenario**: R writes a record supplying its own provenance, then one with session scope.

**Preconditions**:
- R holds `memory:write`

**Steps**:
1. Write a record setting provenance
2. Write a record with scope `session`

**Expected outcome**: Both are refused, and nothing is written.

**Scope**: negative · **Priority**: High

**Source**: memory-data / M2-FR-18  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/memory-data/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U7); `inception/requirements/requirements.md` §3

---

### TC-MD-009 — Writing and recall need their permissions

**Context**: Writes need `memory:write`; recall needs `memory:read`. Covers M2-FR-19; M2-FR-20.

**Scenario**: Agent C, holding neither, writes and then recalls.

**Preconditions**:
- C lacks `memory:write` and `memory:read`

**Steps**:
1. C's instance writes a record
2. C's instance recalls

**Expected outcome**: Both are denied.

**Scope**: negative · **Priority**: High

**Source**: memory-data / M2-FR-19; M2-FR-20  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/memory-data/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U7); `inception/requirements/requirements.md` §3

---

### TC-MD-010 — A proposal is refused, naming the unmet condition

**Context**: Propose needs at least one cited span, an active domain and the writing agent. Covers M2-FR-22.

**Scenario**: R proposes a record citing nothing; then into an unregistered domain; then agent B proposes R's record.

**Preconditions**:
- R holds `memory:propose`
- R has an episodic record with no citations

**Steps**:
1. R proposes the record with no citations into Tax
2. R proposes a cited record into `Nope`
3. B proposes R's record

**Expected outcome**: Each proposal is refused, naming its unmet condition, and no candidate is created.

**Scope**: negative · **Priority**: High

**Source**: memory-data / M2-FR-22  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/memory-data/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U7); `inception/requirements/requirements.md` §3

---

### TC-MD-011 — A failed pin refuses the proposal

**Context**: No candidate exists without its pins; a failed pin refuses the proposal, which may be retried. Covers M2-FR-22.

**Scenario**: R proposes while the pin cannot be taken.

**Preconditions**:
- As MD-003
- The pin is made to fail

**Steps**:
1. R proposes the record into Tax

**Expected outcome**: The proposal is refused as retryable. The record stays at approval state `none`, and no pin is held.

**Scope**: negative · **Priority**: High

**Source**: memory-data / M2-FR-22  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/memory-data/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U7); `inception/requirements/requirements.md` §3

---

### TC-MD-012 — An empty recall looks the same whether nothing exists or nothing is reachable

**Context**: Recall must not reveal what an agent cannot reach. Covers M2-FR-20.

**Scenario**: Agent B recalls with a query matching only records it cannot reach, then one matching nothing.

**Preconditions**:
- Only records B cannot reach match the first query

**Steps**:
1. B recalls with the first query
2. B recalls with a query matching nothing

**Expected outcome**: Both results are empty and identical in form.

**Scope**: negative · **Priority**: Medium

**Source**: memory-data / M2-FR-20  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/memory-data/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U7); `inception/requirements/requirements.md` §3

---

### TC-MD-013 — Another environment's credential recalls nothing, and a caller-supplied scope is refused

**Context**: Done when 8 and 9: no recall crosses an environment, a caller-supplied scope is refused, and a citation naming another environment is refused. Covers M2-FR-29.

**Scenario**: An agent of E2 recalls; B adds a scope parameter; R cites a span in E2.

**Preconditions**:
- MD-004 has run
- An agent in E2 holds `memory:read` in E2

**Steps**:
1. E2's agent recalls with the approved record's query
2. B recalls with a scope parameter naming E2
3. R writes citing a span recorded in E2

**Expected outcome**: E2's agent receives nothing of E's. B's request is refused for the caller-supplied scope. R's write is refused.

**Scope**: negative · **Priority**: High

**Source**: memory-data / M2-FR-29  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/memory-data/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U7); `inception/requirements/requirements.md` §3

---

### TC-MD-014 — A write fails closed when attribution cannot be recorded

**Context**: A write in the agent's request path is refused when its attribution record cannot be written (#31's work-around). Covers M2-FR-04.

**Scenario**: R writes while E's attribution store is unavailable.

**Preconditions**:
- R holds `memory:write`
- The attribution store is made unavailable

**Steps**:
1. R's instance writes a record

**Expected outcome**: The write is refused as unavailable, and nothing is written.

**Scope**: negative · **Priority**: High

**Source**: memory-data / M2-FR-04  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/memory-data/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U7); `inception/requirements/requirements.md` §3

---
