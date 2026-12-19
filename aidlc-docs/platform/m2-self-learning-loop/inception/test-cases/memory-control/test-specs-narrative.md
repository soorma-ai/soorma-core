# Test Specifications (Narrative): memory-control

**Unit**: `memory-control` (U6, `inception/application-design/unit-of-work.md`)  
**Unit abbreviation**: MC = memory-control  
**Scope**: happy-path-negative (happy path; invalid input, missing data, unauthorized access), as recorded in `aidlc-state.md`  
**Derived from**: `aidlc-docs/platform/m2-self-learning-loop/inception/application-design/unit-of-work.md` and `aidlc-docs/platform/m2-self-learning-loop/inception/requirements/requirements.md` only  
**Generated**: inception pass, 2026-12-19. IDs are permanent  
**Cases**: 15 (7 happy path, 8 negative)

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

### TC-MC-001 — A human registers a knowledge domain and reads it

**Context**: Knowledge domains scope approval authority. A holder of `memory:domain-manage` registers one under a name never registered before in E. Covers M2-FR-21.

**Scenario**: Admin H, holding `memory:domain-manage`, registers Tax and lists domains.

**Preconditions**:
- H holds `memory:domain-manage` in E

**Steps**:
1. H registers Tax
2. H lists the domains

**Expected outcome**: Tax exists and is active, and the list shows it.

**Scope**: happy-path · **Priority**: High

**Source**: memory-control / M2-FR-21  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/memory-control/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U6); `inception/requirements/requirements.md` §3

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

**Scope**: happy-path · **Priority**: Medium

**Source**: memory-control / M2-FR-21  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/memory-control/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U6); `inception/requirements/requirements.md` §3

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

**Scope**: happy-path · **Priority**: High

**Source**: memory-control / M2-FR-28; M2-FR-10  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/memory-control/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U6); `inception/requirements/requirements.md` §3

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

**Scope**: happy-path · **Priority**: High

**Source**: memory-control / M2-FR-24  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/memory-control/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U6); `inception/requirements/requirements.md` §3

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

**Scope**: happy-path · **Priority**: High

**Source**: memory-control / M2-FR-25; M2-FR-23; M2-FR-27  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/memory-control/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U6); `inception/requirements/requirements.md` §3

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

**Scope**: happy-path · **Priority**: High

**Source**: memory-control / M2-FR-25; M2-FR-23; M2-FR-27  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/memory-control/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U6); `inception/requirements/requirements.md` §3

---

### TC-MC-007 — A domain holder reads the domain's approval history

**Context**: A domain's whole approval history is read under `memory:approve:{D}`. Covers M2-FR-27.

**Scenario**: S reads Tax's history.

**Preconditions**:
- MC-005 and MC-006 have run

**Steps**:
1. S reads Tax's approval history

**Expected outcome**: Both approval records are returned, unchanged.

**Scope**: happy-path · **Priority**: Medium

**Source**: memory-control / M2-FR-27  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/memory-control/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U6); `inception/requirements/requirements.md` §3

---

### TC-MC-008 — An agent cannot approve

**Context**: Done when 6: an agent's attempt to approve is denied, decided before the seam is called. Covers M2-FR-26.

**Scenario**: An agent's instance attempts to approve a Tax candidate.

**Preconditions**:
- A fixture candidate in Tax

**Steps**:
1. The agent's instance calls approve for the candidate

**Expected outcome**: The attempt is denied. The seam is not called, and the candidate is unchanged.

**Scope**: negative · **Priority**: High

**Source**: memory-control / M2-FR-26  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/memory-control/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U6); `inception/requirements/requirements.md` §3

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

**Scope**: negative · **Priority**: High

**Source**: memory-control / M2-FR-26  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/memory-control/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U6); `inception/requirements/requirements.md` §3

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

**Scope**: negative · **Priority**: Medium

**Source**: memory-control / M2-FR-21  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/memory-control/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U6); `inception/requirements/requirements.md` §3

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

**Scope**: negative · **Priority**: High

**Source**: memory-control / M2-FR-21  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/memory-control/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U6); `inception/requirements/requirements.md` §3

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

**Scope**: negative · **Priority**: High

**Source**: memory-control / M2-FR-28; M2-FR-10  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/memory-control/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U6); `inception/requirements/requirements.md` §3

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

**Scope**: negative · **Priority**: High

**Source**: memory-control / M2-FR-25  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/memory-control/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U6); `inception/requirements/requirements.md` §3

---

### TC-MC-014 — Only a candidate can be approved

**Context**: Approve moves candidate to approved, and transitions on one record are serialised. Covers M2-FR-23.

**Scenario**: S approves a record already approved.

**Preconditions**:
- MC-005 has run

**Steps**:
1. S approves the same record again

**Expected outcome**: The second approval is refused, naming the condition, and no second approval record is written.

**Scope**: negative · **Priority**: Medium

**Source**: memory-control / M2-FR-23  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/memory-control/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U6); `inception/requirements/requirements.md` §3

---

### TC-MC-015 — Another environment's credential sees nothing of E's memory control face

**Context**: Every record, domain and approval record keys on environment, and a caller-supplied scope is refused. Covers M2-FR-28; M2-FR-04.

**Scenario**: A human of E2 lists Tax's candidates in E; then S adds a scope parameter.

**Preconditions**:
- Candidates exist in E's Tax
- A human holds `memory:approve:{Tax}` in E2 only

**Steps**:
1. The E2 human lists Tax's candidates
2. S lists with a scope parameter naming E2

**Expected outcome**: The E2 human sees nothing of E's. S's request is refused for the caller-supplied scope.

**Scope**: negative · **Priority**: High

**Source**: memory-control / M2-FR-28; M2-FR-04  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/memory-control/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U6); `inception/requirements/requirements.md` §3

---
