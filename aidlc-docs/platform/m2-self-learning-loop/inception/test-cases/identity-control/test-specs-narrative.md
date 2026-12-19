# Test Specifications (Narrative): identity-control

**Unit**: `identity-control` (U3, `inception/application-design/unit-of-work.md`)  
**Unit abbreviation**: IC = identity-control  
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

### TC-IC-001 — An Admin registers a second human, who holds nothing

**Context**: The loop needs a second human, the domain expert. Registration creates a pending principal holding nothing, with enrollment material, and attributes the act. Covers M2-FR-06; M2-FR-07; M2-FR-09.

**Scenario**: Admin H, holding `human:manage` in E, registers human S.

**Preconditions**:
- H holds `human:manage` in E
- S is not yet a principal

**Steps**:
1. H registers S with an environment credential issued by E
2. Read S's principal state and grants
3. Read the organization-scoped attribution record and E's attribution record

**Expected outcome**: S exists as a `pending` principal holding no grant anywhere. Single-use enrollment material is returned once. An organization-scoped record names H, S, the operation and the environments whose coverage was checked, and E records the effect.

**Scope**: happy-path · **Priority**: High

**Source**: identity-control / M2-FR-06; M2-FR-07; M2-FR-09  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/identity-control/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U3); `inception/requirements/requirements.md` §3

---

### TC-IC-002 — The second human enrolls and signs in through M1's path

**Context**: Registration sets single-use enrollment material. The human replaces it on first authentication, and the registrar never holds a working credential. Covers M2-FR-07.

**Scenario**: S uses the enrollment material, then signs in as M1's humans do.

**Preconditions**:
- IC-001 has run

**Steps**:
1. S authenticates for the first time with the enrollment material and sets their own material
2. S signs in
3. Once granted in E, S obtains an environment credential for E

**Expected outcome**: S becomes `active`, signs in, and obtains an environment credential for E once granted. H never held S's working credential.

**Scope**: happy-path · **Priority**: High

**Source**: identity-control / M2-FR-07  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/identity-control/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U3); `inception/requirements/requirements.md` §3

---

### TC-IC-003 — A grant of a family member succeeds when the declaring plane answers yes

**Context**: Family members are valid exactly while the declaring plane answers yes. In U3 the plane is a test implementation of `FamilyValidity`; U6 and U8 prove the real ones. Covers M2-FR-05; M2-FR-10.

**Scenario**: H, holding `grant:human` in E, grants S `memory:approve:{Tax}`, and grants it to themselves.

**Preconditions**:
- H holds `grant:human` in E
- A test implementation of `FamilyValidity` answers yes for Tax

**Steps**:
1. H grants S `memory:approve:{Tax}`
2. H grants themselves `memory:approve:{Tax}`
3. Read both grants

**Expected outcome**: Both grants exist. The self-grant is recorded as a self-grant.

**Scope**: happy-path · **Priority**: High

**Source**: identity-control / M2-FR-05; M2-FR-10  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/identity-control/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U3); `inception/requirements/requirements.md` §3

---

### TC-IC-004 — An agent registers with M2's agent-holdable permissions

**Context**: Standing sets hold the new planes' agent-holdable permissions under sponsorship. Covers M2-FR-05.

**Scenario**: Developer H registers agent R with a standing set of M2's agent-holdable permissions.

**Preconditions**:
- H holds `agent:register` and the permissions sponsored

**Steps**:
1. H registers R with `trace:read`, `memory:write`, `memory:read`, `memory:propose`, `eval:run`, `eval:score`, `eval:compare`, `eval:read` and `eval:reference-read`

**Expected outcome**: R is registered with exactly that standing set.

**Scope**: happy-path · **Priority**: High

**Source**: identity-control / M2-FR-05  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/identity-control/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U3); `inception/requirements/requirements.md` §3

---

### TC-IC-005 — Registration is denied without human:manage anywhere

**Context**: Registration's authority is `human:manage` in some environment. Coverage that cannot be established is insufficient, and the denial names no environment. Covers M2-FR-06; M2-FR-08.

**Scenario**: Human S2, holding no `human:manage` anywhere, tries to register a human.

**Preconditions**:
- S2 is active and holds no `human:manage`

**Steps**:
1. S2 registers a human with an environment credential issued by E

**Expected outcome**: The registration is denied, no principal is created, and the denial names no environment.

**Scope**: negative · **Priority**: High

**Source**: identity-control / M2-FR-06; M2-FR-08  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/identity-control/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U3); `inception/requirements/requirements.md` §3

---

### TC-IC-006 — An agent cannot register a human

**Context**: Registration is a human act on the control face; never an agent's. Covers M2-FR-06.

**Scenario**: An instance of agent A presents its agent credential to the registration operation.

**Preconditions**:
- A is registered in E

**Steps**:
1. A's instance calls the registration operation with its agent credential

**Expected outcome**: The call is refused, and no principal is created.

**Scope**: negative · **Priority**: High

**Source**: identity-control / M2-FR-06  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/identity-control/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U3); `inception/requirements/requirements.md` §3

---

### TC-IC-007 — Agent registration naming any human-only permission is refused first

**Context**: The human-only class is decided by shape, including every family member whatever its parameter, and is refused before acceptance is asked. Covers M2-FR-05.

**Scenario**: H registers agents whose standing sets each name one human-only permission.

**Preconditions**:
- H holds `agent:register`

**Steps**:
1. Register an agent naming `memory:approve:{Tax}`
2. Repeat with `memory:approve:{Never-Registered}`, `eval:reference:{Tax}`, `trace:configure`, `memory:domain-manage`, `eval:domain-manage`, `eval:define` and `memory:inspect`

**Expected outcome**: Every registration is refused as a human-only permission, and none reaches the accepted-set check.

**Scope**: negative · **Priority**: High

**Source**: identity-control / M2-FR-05  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/identity-control/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U3); `inception/requirements/requirements.md` §3

---

### TC-IC-008 — A grant of a family member is refused when the plane answers no, or gives no answer

**Context**: The ceiling check refuses on no or no answer. A grant must never succeed because a plane could not be asked. Covers M2-FR-05; M2-FR-10.

**Scenario**: H grants S a family member while the test implementation answers no, then while it gives no answer.

**Preconditions**:
- H holds `grant:human` in E

**Steps**:
1. With the test implementation answering no, H grants S `memory:approve:{Gone}`
2. With it giving no answer, H grants S `memory:approve:{Tax}`

**Expected outcome**: Both grants are refused and nothing is granted. The no-answer refusal says the service is unavailable to retry.

**Scope**: negative · **Priority**: High

**Source**: identity-control / M2-FR-05; M2-FR-10  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/identity-control/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U3); `inception/requirements/requirements.md` §3

---

### TC-IC-009 — A tenant-defined permission is refused

**Context**: Only plane-declared identifiers are accepted; tenant-defined permissions stay refused (#24 open). Covers M2-FR-05.

**Scenario**: H names a permission no plane declares.

**Preconditions**:
- H holds `grant:human` and `agent:register` in E

**Steps**:
1. H grants S `invoice:approve`
2. H registers an agent naming `invoice:approve`

**Expected outcome**: Both are refused as an unknown permission.

**Scope**: negative · **Priority**: Medium

**Source**: identity-control / M2-FR-05  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/identity-control/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U3); `inception/requirements/requirements.md` §3

---

### TC-IC-010 — Enrollment material cannot be used twice

**Context**: Enrollment material is single-use. Covers M2-FR-07.

**Scenario**: Someone presents S's enrollment material after S's first authentication.

**Preconditions**:
- IC-002 has run

**Steps**:
1. Present S's original enrollment material again

**Expected outcome**: The attempt is refused, and S's material is unchanged.

**Scope**: negative · **Priority**: High

**Source**: identity-control / M2-FR-07  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/identity-control/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U3); `inception/requirements/requirements.md` §3

---

### TC-IC-011 — A registration missing required data creates nothing

**Context**: Invalid input must be refused without a partial principal. Covers M2-FR-06.

**Scenario**: H registers a human with the required identifying data missing.

**Preconditions**:
- H holds `human:manage` in E

**Steps**:
1. H calls registration with the human's identifier omitted

**Expected outcome**: The request is refused as malformed, and no principal or attribution record is created.

**Scope**: negative · **Priority**: Medium

**Source**: identity-control / M2-FR-06  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/identity-control/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U3); `inception/requirements/requirements.md` §3

---

### TC-IC-012 — A grant of a family member is denied without grant:human

**Context**: Only a holder of `grant:human` in E grants. Covers M2-FR-10.

**Scenario**: S, holding no `grant:human`, tries to grant a family member.

**Preconditions**:
- S is active in E without `grant:human`

**Steps**:
1. S grants themselves `memory:approve:{Tax}`

**Expected outcome**: The grant is denied, and nothing is granted.

**Scope**: negative · **Priority**: High

**Source**: identity-control / M2-FR-10  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/identity-control/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U3); `inception/requirements/requirements.md` §3

---
