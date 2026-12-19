# Test Specifications (Narrative): trace-control

**Unit**: `trace-control` (U5, `inception/application-design/unit-of-work.md`)  
**Unit abbreviation**: TC = trace-control  
**Scope**: happy-path-negative (happy path; invalid input, missing data, unauthorized access), as recorded in `aidlc-state.md`  
**Derived from**: `aidlc-docs/platform/m2-self-learning-loop/inception/application-design/unit-of-work.md` and `aidlc-docs/platform/m2-self-learning-loop/inception/requirements/requirements.md` only  
**Generated**: inception pass, 2026-12-19. IDs are permanent  
**Cases**: 13 (6 happy path, 7 negative)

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

### TC-TC-001 — A human sets sampling and capture, effective from a stated time

**Context**: Only a human holding `trace:configure` sets the environment's settings, effective from a stated time. Covers M2-FR-14.

**Scenario**: H, holding `trace:configure`, sets a sampling rule and capture `drop content`, effective from time T.

**Preconditions**:
- H holds `trace:configure` in E

**Steps**:
1. H sets the sampling rule and capture with effective time T
2. H reads the settings

**Expected outcome**: The settings read back as set, with who set each and when, effective from T.

**Scope**: happy-path · **Priority**: High

**Source**: trace-control / M2-FR-14  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/trace-control/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U5); `inception/requirements/requirements.md` §3

---

### TC-TC-002 — Ingest applies the new settings, and the response returns them

**Context**: Sampling and capture are enforced at ingest along the structure/content line, by namespace and role, never by inspecting a value. Covers M2-FR-13.

**Scenario**: After T, A's instance submits a batch with items both inside and outside the sample.

**Preconditions**:
- TC-001 has run, and T has passed

**Steps**:
1. Submit the batch
2. Read the response and the recorded items

**Expected outcome**: Sampled items are recorded with content state `not captured`, keeping their structure. Unsampled roots are counted as dropped. The response carries the new settings.

**Scope**: happy-path · **Priority**: High

**Source**: trace-control / M2-FR-13  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/trace-control/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U5); `inception/requirements/requirements.md` §3

---

### TC-TC-003 — A settings change is never retroactive

**Context**: Settings take effect from their stated time and never change what was recorded before. Covers M2-FR-14.

**Scenario**: Items recorded before T are read after T.

**Preconditions**:
- Items were recorded before T with capture `keep content as submitted`

**Steps**:
1. Read the items recorded before T

**Expected outcome**: Their content is still present, and their content state is unchanged.

**Scope**: happy-path · **Priority**: Medium

**Source**: trace-control / M2-FR-14  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/trace-control/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U5); `inception/requirements/requirements.md` §3

---

### TC-TC-004 — A human reads a run under trace:read

**Context**: A human reads items in E under `trace:read`, with an environment credential and no envelope. Covers M2-FR-15.

**Scenario**: Developer H, holding `trace:read`, reads A's run.

**Preconditions**:
- Items are recorded in E
- H holds `trace:read` in E

**Steps**:
1. H reads A's run with an environment credential issued by E

**Expected outcome**: H receives the items, with structure and content.

**Scope**: happy-path · **Priority**: High

**Source**: trace-control / M2-FR-15  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/trace-control/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U5); `inception/requirements/requirements.md` §3

---

### TC-TC-005 — A pinned span and its ancestors are kept until released

**Context**: A cited span is pinned, with its ancestors to the trace's root, and kept while any pin on it or a descendant holds. Covers M2-FR-16.

**Scenario**: The internal pin is called for a leaf span with a generic citing reference, then released.

**Preconditions**:
- A recorded trace with a root, a child and a leaf

**Steps**:
1. Pin the leaf for citing reference X
2. Read the pin state of the leaf, child and root
3. Release X's pin

**Expected outcome**: While pinned, the leaf, child and root are pinned. After release, X's pin no longer holds. No attribution record is written for either internal call.

**Scope**: happy-path · **Priority**: High

**Source**: trace-control / M2-FR-16  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/trace-control/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U5); `inception/requirements/requirements.md` §3

---

### TC-TC-006 — The reaches answer is yes for a citer whose read reaches the span

**Context**: Memory and Eval accept a citation only under a trace read reaching each cited span. This is the one place that answer is computed. Covers M2-FR-17.

**Scenario**: The reaches answer is asked for a citer holding `trace:read`.

**Preconditions**:
- A recorded span in E
- The citer's effective set includes a trace read reaching it

**Steps**:
1. Ask whether the citer reaches the span

**Expected outcome**: The answer is yes.

**Scope**: happy-path · **Priority**: High

**Source**: trace-control / M2-FR-17  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/trace-control/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U5); `inception/requirements/requirements.md` §3

---

### TC-TC-007 — A human without trace:configure cannot change the settings

**Context**: Configuration is human-only and needs `trace:configure`. Covers M2-FR-14.

**Scenario**: S, holding no `trace:configure`, tries to change capture.

**Preconditions**:
- S is active in E without `trace:configure`

**Steps**:
1. S sets capture to `drop content`

**Expected outcome**: The change is denied, and the settings are unchanged.

**Scope**: negative · **Priority**: High

**Source**: trace-control / M2-FR-14  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/trace-control/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U5); `inception/requirements/requirements.md` §3

---

### TC-TC-008 — No agent can configure trace settings

**Context**: `trace:configure` is human-only. Covers M2-FR-14; M2-FR-05.

**Scenario**: An agent registration names `trace:configure`; an agent credential calls the settings operation.

**Preconditions**:
- H holds `agent:register`

**Steps**:
1. Register an agent naming `trace:configure`
2. An agent's instance calls the settings operation

**Expected outcome**: The registration is refused as human-only, and the agent's call is refused.

**Scope**: negative · **Priority**: High

**Source**: trace-control / M2-FR-14; M2-FR-05  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/trace-control/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U5); `inception/requirements/requirements.md` §3

---

### TC-TC-009 — Invalid settings are refused

**Context**: Capture has exactly two values, and a sampling rule must be well formed. Covers M2-FR-14.

**Scenario**: H submits an unknown capture value, then a malformed sampling rule.

**Preconditions**:
- H holds `trace:configure`

**Steps**:
1. Set capture to `keep half`
2. Set a malformed sampling rule

**Expected outcome**: Both are refused as invalid, and the settings are unchanged.

**Scope**: negative · **Priority**: Medium

**Source**: trace-control / M2-FR-14  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/trace-control/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U5); `inception/requirements/requirements.md` §3

---

### TC-TC-010 — A human without trace:read cannot read runs

**Context**: Reads require `trace:read`. Covers M2-FR-15.

**Scenario**: S, holding no `trace:read`, reads A's run.

**Preconditions**:
- S lacks `trace:read` in E

**Steps**:
1. S reads A's run

**Expected outcome**: The read is denied, and no item is returned.

**Scope**: negative · **Priority**: High

**Source**: trace-control / M2-FR-15  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/trace-control/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U5); `inception/requirements/requirements.md` §3

---

### TC-TC-011 — The reaches answer is no for a citer without a reaching read

**Context**: A citation must never launder a span the citer cannot read. Covers M2-FR-17.

**Scenario**: The reaches answer is asked for a citer holding no trace read.

**Preconditions**:
- A recorded span in E
- The citer holds no `trace:read`

**Steps**:
1. Ask whether the citer reaches the span

**Expected outcome**: The answer is no.

**Scope**: negative · **Priority**: High

**Source**: trace-control / M2-FR-17  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/trace-control/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U5); `inception/requirements/requirements.md` §3

---

### TC-TC-012 — A pin in another environment is refused

**Context**: Pins key on environment, and no citation crosses one. Covers M2-FR-16; M2-FR-17.

**Scenario**: A pin in E names a span recorded in E2.

**Preconditions**:
- A span is recorded in E2

**Steps**:
1. Call the internal pin in E naming E2's span

**Expected outcome**: No pin is created in either environment.

**Scope**: negative · **Priority**: High

**Source**: trace-control / M2-FR-16; M2-FR-17  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/trace-control/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U5); `inception/requirements/requirements.md` §3

---

### TC-TC-013 — Another environment's credential reads nothing, and a caller-supplied scope is refused

**Context**: No read crosses an environment, and a caller-supplied scope is refused. Covers M2-FR-17; M2-FR-04.

**Scenario**: A human of E2 reads E's traces; then H adds a scope parameter.

**Preconditions**:
- Items are recorded in E
- A human holds `trace:read` in E2 only

**Steps**:
1. The E2 human reads, naming A's trace identifier
2. H reads with a scope parameter naming E2

**Expected outcome**: The E2 human receives nothing of E's. H's request is refused for the caller-supplied scope.

**Scope**: negative · **Priority**: High

**Source**: trace-control / M2-FR-17; M2-FR-04  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/trace-control/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U5); `inception/requirements/requirements.md` §3

---
