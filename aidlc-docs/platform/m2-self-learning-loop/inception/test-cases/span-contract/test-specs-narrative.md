# Test Specifications (Narrative): span-contract

**Unit**: `span-contract` (U2, `inception/application-design/unit-of-work.md`)  
**Unit abbreviation**: SC = span-contract  
**Scope**: happy-path-negative (happy path; invalid input, missing data, unauthorized access), as recorded in `aidlc-state.md`  
**Derived from**: `aidlc-docs/platform/m2-self-learning-loop/inception/application-design/unit-of-work.md` and `aidlc-docs/platform/m2-self-learning-loop/inception/requirements/requirements.md` only  
**Generated**: inception pass, 2026-12-19. IDs are permanent  
**Cases**: 7 (4 happy path, 3 negative)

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

### TC-SC-001 — Span contract v1 declares its version and validates a well-formed item

**Context**: Ingest validates every item against span contract v1, so the contract must accept a well-formed item. Covers M2-FR-02.

**Scenario**: A reviewer validates a conformance fixture against span contract v1.

**Preconditions**:
- U2's `contract/` changes are merged

**Steps**:
1. Open span contract v1 and read its declared version
2. Validate the well-formed conformance fixture

**Expected outcome**: The contract declares `spanContractVersion: 1`, and the well-formed fixture validates.

**Scope**: happy-path · **Priority**: High

**Source**: span-contract / M2-FR-02  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/span-contract/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U2); `inception/requirements/requirements.md` §3

---

### TC-SC-002 — Span contract v1 defines the decision, human override and human feedback span events

**Context**: The loop starts from a captured run that can record a human override or feedback, so these events must be defined. Covers M2-FR-02.

**Scenario**: A reviewer reads the span events the contract defines.

**Preconditions**:
- U2's changes are merged

**Steps**:
1. Open span contract v1
2. Find the span event definitions

**Expected outcome**: The decision, human override and human feedback span events are defined, with which operations produce a span and how a span parents on the received context.

**Scope**: happy-path · **Priority**: High

**Source**: span-contract / M2-FR-02  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/span-contract/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U2); `inception/requirements/requirements.md` §3

---

### TC-SC-003 — Span contract v1 names the OpenTelemetry conventions version it pins

**Context**: A pinned conventions version keeps M1's names stable unless a rename is listed as breaking. Covers M2-FR-02.

**Scenario**: A reviewer reads the conventions version.

**Preconditions**:
- U2's changes are merged

**Steps**:
1. Open span contract v1
2. Read the pinned OpenTelemetry GenAI and messaging conventions version

**Expected outcome**: A specific conventions version is named, and any rename from M1's names is listed as breaking.

**Scope**: happy-path · **Priority**: Medium

**Source**: span-contract / M2-FR-02  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/span-contract/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U2); `inception/requirements/requirements.md` §3

---

### TC-SC-004 — Span contract v1 states its transition window

**Context**: Ingest accepts the current and the previous span contract version through a published transition window. Covers M2-FR-02.

**Scenario**: A reviewer reads the compatibility statement.

**Preconditions**:
- U2's changes are merged

**Steps**:
1. Open span contract v1's compatibility section

**Expected outcome**: The contract states that the current and the previous version are accepted through a published transition window, whose length is named by reference to NFR Requirements.

**Scope**: happy-path · **Priority**: Medium

**Source**: span-contract / M2-FR-02  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/span-contract/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U2); `inception/requirements/requirements.md` §3

---

### TC-SC-005 — An item setting a reserved-namespace attribute is invalid

**Context**: Platform-stamped identifiers live in a reserved namespace. An item that sets one would forge them. Covers M2-FR-02.

**Scenario**: A reviewer validates a conformance fixture that sets an attribute in the reserved namespace.

**Preconditions**:
- U2's changes are merged

**Steps**:
1. Validate the fixture that sets a reserved-namespace attribute

**Expected outcome**: Validation fails, and the reason names the reserved attribute.

**Scope**: negative · **Priority**: High

**Source**: span-contract / M2-FR-02  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/span-contract/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U2); `inception/requirements/requirements.md` §3

---

### TC-SC-006 — An item missing a required field is invalid

**Context**: Missing required data must fail validation with a reason, so ingest can reject that item alone. Covers M2-FR-02.

**Scenario**: A reviewer validates a conformance fixture with a required field removed.

**Preconditions**:
- U2's changes are merged

**Steps**:
1. Validate the fixture with its span identifier removed

**Expected outcome**: Validation fails, and the reason names the missing field.

**Scope**: negative · **Priority**: Medium

**Source**: span-contract / M2-FR-02  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/span-contract/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U2); `inception/requirements/requirements.md` §3

---

### TC-SC-007 — A fixture declaring an unknown span contract version is outside the contract

**Context**: Only the current and previous versions are accepted. An unknown version is outside the contract. Covers M2-FR-02.

**Scenario**: A reviewer validates a fixture declaring a span contract version the contract does not define.

**Preconditions**:
- U2's changes are merged

**Steps**:
1. Validate a fixture declaring `spanContractVersion: 9`

**Expected outcome**: Validation fails for the declared version.

**Scope**: negative · **Priority**: Medium

**Source**: span-contract / M2-FR-02  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/span-contract/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U2); `inception/requirements/requirements.md` §3

---
