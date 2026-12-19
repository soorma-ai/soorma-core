# Test Specifications (Narrative): wire-contract

**Unit**: `wire-contract` (U1, `inception/application-design/unit-of-work.md`)  
**Unit abbreviation**: WC = wire-contract  
**Scope**: happy-path-negative (happy path; invalid input, missing data, unauthorized access), as recorded in `aidlc-state.md`  
**Derived from**: `aidlc-docs/platform/m2-self-learning-loop/inception/application-design/unit-of-work.md` and `aidlc-docs/platform/m2-self-learning-loop/inception/requirements/requirements.md` only  
**Generated**: inception pass, 2026-12-19. IDs are permanent  
**Cases**: 7 (5 happy path, 2 negative)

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

### TC-WC-001 — The contract declares 0.2.0 and accepts 0.1.0 and 0.2.0

**Context**: M2's operations are added at contract version 0.2.0, and a version once accepted stays accepted. This case confirms the accepted set. Covers M2-FR-01.

**Scenario**: A reviewer reads the contract's versioning statement after U1 is built.

**Preconditions**:
- U1's `contract/` changes are merged

**Steps**:
1. Open the contract's versioning convention and the contract version it declares
2. Read the accepted set of client contract versions

**Expected outcome**: The contract declares version `0.2.0`, and the accepted set is exactly `{0.1.0, 0.2.0}`.

**Scope**: happy-path · **Priority**: High

**Source**: wire-contract / M2-FR-01  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/wire-contract/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U1); `inception/requirements/requirements.md` §3

---

### TC-WC-002 — A 0.1.0 client reaches M1's operations unchanged

**Context**: Adding 0.2.0 must not change what a 0.1.0 client sees. This is the compatibility guarantee soorma-sdk relies on. Covers M2-FR-01.

**Scenario**: A client declaring `0.1.0` makes raw calls to M1's operations against a server that accepts `0.2.0`.

**Preconditions**:
- The local stack runs with U1 built
- Fixtures as M1's contract tests use them

**Steps**:
1. Run M1's contract tests for its operations, each declaring `0.1.0`
2. Compare each response with M1's recorded expectations

**Expected outcome**: Every M1 operation behaves exactly as at `0.1.0`: same success responses, same refusals, same error codes.

**Scope**: happy-path · **Priority**: High

**Source**: wire-contract / M2-FR-01  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/wire-contract/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U1); `inception/requirements/requirements.md` §3

---

### TC-WC-003 — The changelog records 0.2.0 with every change classified

**Context**: Each change is classified under the contract's change classification so consumers can judge its effect. Covers M2-FR-01.

**Scenario**: A reviewer reads `contract/CHANGELOG.md`.

**Preconditions**:
- U1's changes are merged

**Steps**:
1. Open `contract/CHANGELOG.md`
2. Find the `0.2.0` entry
3. Check each listed change for a classification

**Expected outcome**: A `0.2.0` entry exists, and every change in it carries a classification under the contract's scheme.

**Scope**: happy-path · **Priority**: Medium

**Source**: wire-contract / M2-FR-01  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/wire-contract/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U1); `inception/requirements/requirements.md` §3

---

### TC-WC-004 — The new plane-gateway surface document exists with the agent credential scheme

**Context**: U1 creates the surface document that the data-face units add their operations to. Covers M2-FR-01.

**Scenario**: A reviewer opens the contract's surface documents.

**Preconditions**:
- U1's changes are merged

**Steps**:
1. List the surface documents under `contract/`
2. Open `plane-gateway.openapi.yaml`
3. Read its security schemes

**Expected outcome**: `plane-gateway.openapi.yaml` exists and declares the agent credential security scheme. Its operations are added by later units.

**Scope**: happy-path · **Priority**: Medium

**Source**: wire-contract / M2-FR-01  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/wire-contract/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U1); `inception/requirements/requirements.md` §3

---

### TC-WC-005 — The pre-release statements are extended for span submission and the widened permissions

**Context**: Pre-release statements are extended, never contradicted: statement 3 reaches span submission, and statement 4 reaches the widened permission identifiers. Covers M2-FR-01.

**Scenario**: A reviewer reads the contract's pre-release statements.

**Preconditions**:
- U1's changes are merged

**Steps**:
1. Open the pre-release statements
2. Read statement 3
3. Read statement 4

**Expected outcome**: Statement 3 states that span submission carries no envelope. Statement 4 states the widened accepted permission identifiers. No earlier statement is contradicted.

**Scope**: happy-path · **Priority**: Medium

**Source**: wire-contract / M2-FR-01  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/wire-contract/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U1); `inception/requirements/requirements.md` §3

---

### TC-WC-006 — A client declaring an unaccepted contract version is refused

**Context**: Only accepted versions are served. An unknown version must be refused, never served as the nearest one. Covers M2-FR-01.

**Scenario**: A raw call declares a client contract version outside the accepted set.

**Preconditions**:
- The local stack runs with U1 built

**Steps**:
1. Make a raw call to an M1 operation declaring client contract version `0.3.0`

**Expected outcome**: The call is refused for its contract version, and nothing is performed or recorded beyond the refusal.

**Scope**: negative · **Priority**: High

**Source**: wire-contract / M2-FR-01  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/wire-contract/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U1); `inception/requirements/requirements.md` §3

---

### TC-WC-007 — A 0.1.0 client cannot reach an M2 operation

**Context**: M2's operations require a client declaring `0.2.0` (a working name, final at U1's Functional Design, DO-2). Covers M2-FR-01.

**Scenario**: A raw call to an M2 operation declares `0.1.0`.

**Preconditions**:
- The local stack runs with an M2 operation built (from U3 on)

**Steps**:
1. Make a raw call to an M2 operation declaring client contract version `0.1.0`

**Expected outcome**: The call is refused for its contract version. If U1's Functional Design finalizes a different rule, this case follows it.

**Scope**: negative · **Priority**: Medium

**Source**: wire-contract / M2-FR-01  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/wire-contract/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U1); `inception/requirements/requirements.md` §3

---
