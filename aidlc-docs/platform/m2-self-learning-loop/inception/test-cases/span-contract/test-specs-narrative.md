# Test Specifications (Narrative): span-contract

**Unit**: `span-contract` (U2, `inception/application-design/unit-of-work.md`)  
**Unit abbreviation**: SC = span-contract  
**Scope**: happy-path-negative (happy path; invalid input, missing data, unauthorized access), as recorded in `aidlc-state.md`  
**Derived from**: `aidlc-docs/platform/m2-self-learning-loop/inception/application-design/unit-of-work.md` and `aidlc-docs/platform/m2-self-learning-loop/inception/requirements/requirements.md` only  
**Generated**: inception pass, 2026-12-19. IDs are permanent  
**Revised**: 2026-12-21, run 2 (re-opened by PRD re-intake run 2 at OBS @ `prd-observability-v1.1`; RV48, RV52), scoped to what the re-run `requirements.md` (M2-FR-02) changes (prd-intake.md Step 9.6). TC-SC-001 to 007 re-checked and unchanged; TC-SC-008 to 014 added, each marked *(run 2)*. Cases are still derived from the two artifacts above only (qa-test-cases 1.4); each run-2 case's technical references also point at the OBS v1.1 lines requirements.md cites and at the stories that state the same behaviour, as cross-references, not sources. No bound value is stated: each case reads the values span contract v1 publishes  
**Cases**: 14 (10 happy path, 4 negative) *(run 2; was 7: 4 happy path, 3 negative)*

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

### TC-SC-008 — Span contract v1 states and publishes its item, member and body bounds *(run 2)*

**Context**: Ingest enforces bounds that a client, with or without the SDK, can read before it submits. The contract states an item bound (items per submission, counted in submission order), a member bound on every member it defines (each value on its own, and each repeated member's count) and a body bound, and publishes their values with the span contract version; a submission is judged under the bounds of the version it declares. Covers M2-FR-02 (publishing the bounds is the server's part of OBS FR-024, M2-FR-17).

**Scenario**: A reviewer reads span contract v1's bounds as published under the contract tag.

**Preconditions**:
- U2's `contract/` changes are merged and published under the contract tag

**Steps**:
1. Open span contract v1 as published and find its bounds
2. Read the item bound and the body bound, each with its behaviour
3. For every member the contract defines for an item, find its member bound: each value's size bound, and each repeated member's count bound (every attribute collection the contract defines, on the item, on each of its events and links, and on the groups it is submitted in; the item's events; the item's links)
4. Where the encoding bounds its resource or scope groups, read those bounds
5. Read which span contract version the bounds belong to

**Expected outcome**: The item bound, the body bound and a member bound on every defined member are each stated with their behaviour and a value, published with span contract version 1. No defined member lacks a bound. Any group bound admits any submission within the item bound. This spec states no value: the values checked are the ones published.

**Scope**: happy-path · **Priority**: High

**Source**: span-contract / M2-FR-02  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/span-contract/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U2); `inception/requirements/requirements.md` §3, M2-FR-02 *(run 2)*; OBS @ `prd-observability-v1.1`, `aiprd-docs/observability/requirements/prd.md`:961-973, 981 (§7b *Submission Bounds*); story cross-reference US-28 (not a source); the values are set at U2's NFR Requirements

---

### TC-SC-009 — The floor: a maximum-size well-formed item fits within the body bound *(run 2)*

**Context**: Every well-formed item must be submittable alone, so no split loses one. The body bound admits any single maximum-size well-formed item: an item at every member bound, counting only the members the contract defines. Covers M2-FR-02; M2-NFR-09 (the floor).

**Scenario**: A reviewer builds, from the published bounds, a maximum-size well-formed item of each kind the contract defines, and checks each against the body bound.

**Preconditions**:
- As TC-SC-008, with the published values read there

**Steps**:
1. For each kind the contract defines, build a fixture item at every member bound: every defined value at its size bound, and every repeated member holding as many as its count bound allows. Include no member the contract does not define
2. Wrap each fixture alone in its resource and scope groups, their defined members also at their bounds
3. Validate each fixture against span contract v1
4. Measure each fixture's body size against the published body bound

**Expected outcome**: Each fixture validates as well-formed, and each body is within the body bound.

**Scope**: happy-path · **Priority**: High

**Source**: span-contract / M2-FR-02  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/span-contract/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U2); `inception/requirements/requirements.md` §3, M2-FR-02 *(run 2)*; OBS @ `prd-observability-v1.1`, `aiprd-docs/observability/requirements/prd.md`:984-990 (*the floor*), 2083 (glossary, *Body bound*); story cross-reference US-28 (not a source)

---

### TC-SC-010 — Each bound admits one of each member a kind requires or names *(run 2)*

**Context**: Without this, a kind could have no well-formed item at all, and the floor would hold for it only vacuously. Each bound admits one of each member a kind requires or names. Covers M2-FR-02.

**Scenario**: A reviewer validates, for each kind, a fixture carrying one of each member the contract requires or names for it.

**Preconditions**:
- As TC-SC-008

**Steps**:
1. For each kind the contract defines, build a fixture carrying one of each member the contract requires or names for that kind, each at its well-formed size
2. Validate each fixture against span contract v1

**Expected outcome**: Each fixture validates: no required or named member is beyond its bound, and each repeated member's count bound admits one of each member the contract requires or names there.

**Scope**: happy-path · **Priority**: Medium

**Source**: span-contract / M2-FR-02  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/span-contract/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U2); `inception/requirements/requirements.md` §3, M2-FR-02 *(run 2)*; OBS @ `prd-observability-v1.1`, `aiprd-docs/observability/requirements/prd.md`:991-1000 (Q13 A)

---

### TC-SC-011 — A continuation span is a well-formed v1 item *(run 2)*

**Context**: Contract-named events and links beyond a span's count bound are carried on continuation spans, so no decision, override, feedback or link is lost at a bound. A continuation is an Internal child of the span it continues, named *continue* then that span's name, carrying in order the contract-named events or links beyond its bound, with the continued span's start, end and status and no member the contract does not require of it; it is part of v1. Covers M2-FR-02.

**Scenario**: A reviewer validates two pairs of fixtures: an agent-invocation span with its contract-named events beyond its events count bound carried on a continuation, and a span with its links beyond its links count bound carried on a continuation.

**Preconditions**:
- As TC-SC-008

**Steps**:
1. Build an agent-invocation span holding decision and human-feedback events up to its events count bound
2. Build its continuation: an Internal child of that span, named *continue* then the span's name, carrying in order the contract-named events beyond the bound, with the continued span's start, end and status, and no member the contract does not require of it
3. Validate both against span contract v1
4. Repeat steps 1 to 3 for a span whose links exceed its links count bound

**Expected outcome**: In each pair, the continued span and its continuation validate as v1 items.

**Scope**: happy-path · **Priority**: High

**Source**: span-contract / M2-FR-02  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/span-contract/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U2); `inception/requirements/requirements.md` §3, M2-FR-02 *(run 2)*; OBS @ `prd-observability-v1.1`, `aiprd-docs/observability/requirements/prd.md`:803 (§7a §1), 957-959 (part of v1); how a continuation is recognised is U2's Functional Design (SC-FD-A19); story cross-reference US-06 (not a source)

---

### TC-SC-012 — An item with a member beyond its bound is invalid *(run 2)*

**Context**: A member beyond its bound makes the item malformed, so ingest rejects that item alone. Every defined member carries a bound: each value on its own, and each repeated member's count. Covers M2-FR-02.

**Scenario**: A reviewer validates fixtures with one value, or one repeated member's count, just beyond its bound.

**Preconditions**:
- As TC-SC-008

**Steps**:
1. Take TC-SC-001's well-formed fixture; set one defined value just beyond its size bound; validate
2. Take it again; make one repeated member hold one more than its count bound; validate
3. Take TC-SC-009's maximum-size fixture; set one value just beyond its bound; validate

**Expected outcome**: Each validation fails as malformed, and the reason names the member beyond its bound.

**Scope**: negative · **Priority**: High

**Source**: span-contract / M2-FR-02  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/span-contract/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U2); `inception/requirements/requirements.md` §3, M2-FR-02 *(run 2)*; OBS @ `prd-observability-v1.1`, `aiprd-docs/observability/requirements/prd.md`:972 (*Member bounds*); story cross-reference US-06 (not a source)

---

### TC-SC-013 — Span contract v1 states how its bounds may change *(run 2)*

**Context**: An SDK splitting under an old value must stay within a new one. Raising a published bound's value is compatible while the floor holds; lowering one is breaking, a new span contract version; changing what a continuation carries is breaking. Covers M2-FR-02; M2-NFR-09.

**Scenario**: A reviewer reads the span contract's compatibility statement for its bounds and continuation spans.

**Preconditions**:
- As TC-SC-008

**Steps**:
1. Open span contract v1's compatibility section
2. Read what it says of raising and of lowering a published bound's value
3. Read what it says of changing what a continuation span carries

**Expected outcome**: Raising a bound's value is stated compatible only while the floor holds; lowering one is stated breaking, a new span contract version; changing what a continuation span carries is stated breaking.

**Scope**: happy-path · **Priority**: Medium

**Source**: span-contract / M2-FR-02  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/span-contract/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U2); `inception/requirements/requirements.md` §3, M2-FR-02 *(run 2)*; OBS @ `prd-observability-v1.1`, `aiprd-docs/observability/requirements/prd.md`:954-955, 957-959 (*Compatibility Policy*)

---

### TC-SC-014 — Span contract v1 states what the SDK owes the bounds *(run 2)*

**Context**: `soorma-sdk` builds its export under the bounds; the contract states its duty, so a conforming SDK never meets enforcement. Covers M2-FR-02 (the SDK's part of OBS FR-024, M2-FR-17).

**Scenario**: A reviewer reads the contract's statement for `soorma-sdk` on the bounds.

**Preconditions**:
- As TC-SC-008

**Steps**:
1. Open span contract v1's statement of what the SDK owes the bounds

**Expected outcome**: It states that the SDK brings a content value within its bound before submitting; leaves out tenant attributes and unnamed events beyond a count, never a structure member or a contract-named event; puts contract-named events and links beyond a bound on continuation spans; and splits each export under the item and body bounds.

**Scope**: happy-path · **Priority**: Medium

**Source**: span-contract / M2-FR-02  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/span-contract/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U2); `inception/requirements/requirements.md` §3, M2-FR-02 *(run 2)*; OBS @ `prd-observability-v1.1`, `aiprd-docs/observability/requirements/prd.md`:972, 498 (FR-024)

---
