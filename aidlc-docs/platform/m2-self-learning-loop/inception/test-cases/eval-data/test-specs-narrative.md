# Test Specifications (Narrative): eval-data

**Unit**: `eval-data` (U9, `inception/application-design/unit-of-work.md`)  
**Unit abbreviation**: ED = eval-data  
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

### TC-ED-001 — A runner starts an offline run of an evaluation

**Context**: A run evaluates one logical agent offline under one evaluation, its declared version marked asserted. Covers M2-FR-33.

**Scenario**: Runner agent N, holding `eval:run`, starts a run of the evaluation against agent B.

**Preconditions**:
- An evaluation exists (U8)
- N holds `eval:run`

**Steps**:
1. N's instance starts the run, declaring B's version

**Expected outcome**: The run is open, for B, with the declared version marked asserted.

**Scope**: happy-path · **Priority**: High

**Source**: eval-data / M2-FR-33  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/eval-data/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U9); `inception/requirements/requirements.md` §3

---

### TC-ED-002 — A trial binds to a trace rooted in the binder's span

**Context**: Binding is checked against Observability's platform-stamped identifiers, never the binder's claim. Covers M2-FR-33.

**Scenario**: N binds a trial for an item to a trace whose root span N's instance submitted.

**Preconditions**:
- ED-001 has run
- N's instance submitted the trace's root span

**Steps**:
1. N binds the trial
2. Wait for the check
3. Read the trial

**Expected outcome**: The trial is `pending`, then `present` once checked.

**Scope**: happy-path · **Priority**: High

**Source**: eval-data / M2-FR-33  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/eval-data/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U9); `inception/requirements/requirements.md` §3

---

### TC-ED-003 — Closing a run turns pending trials into missing

**Context**: A run is open until closed; every pending trial then becomes missing. Covers M2-FR-33.

**Scenario**: N closes a run with one present and one pending trial.

**Preconditions**:
- A run with one present and one pending trial

**Steps**:
1. N closes the run
2. Read the trials and coverage

**Expected outcome**: The run is closed, one trial is present and one missing, and coverage reflects both.

**Scope**: happy-path · **Priority**: Medium

**Source**: eval-data / M2-FR-33  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/eval-data/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U9); `inception/requirements/requirements.md` §3

---

### TC-ED-004 — A named evaluator scores a trial once

**Context**: Scores come only from evaluators the evaluation names, a number per criterion in range, and are immutable. Covers M2-FR-34.

**Scenario**: Evaluator V scores a present trial with a rationale.

**Preconditions**:
- ED-002 has run
- V is named by the evaluation and holds `eval:score`

**Steps**:
1. V reads what to score
2. V submits a score in range with a rationale

**Expected outcome**: The score is recorded, immutable, with the rationale.

**Scope**: happy-path · **Priority**: High

**Source**: eval-data / M2-FR-34  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/eval-data/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U9); `inception/requirements/requirements.md` §3

---

### TC-ED-005 — An evaluator reads the item and its reference

**Context**: What to score includes the reference, shown only under `eval:reference-read`. Covers M2-FR-36.

**Scenario**: V, holding `eval:reference-read`, reads what to score.

**Preconditions**:
- ED-002 has run
- V holds `eval:reference-read`

**Steps**:
1. V reads the trial's item and reference

**Expected outcome**: V receives the item's input and its reference.

**Scope**: happy-path · **Priority**: Medium

**Source**: eval-data / M2-FR-36  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/eval-data/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U9); `inception/requirements/requirements.md` §3

---

### TC-ED-006 — The same evaluation shows the improvement after a promotion

**Context**: Done when 5: the same evaluation scores agent B before and after the promotion, and the comparison, on real runs, shows the improvement. This also proves U8's human comparison end to end. Covers M2-FR-35.

**Scenario**: A baseline run before the promotion, a candidate run after it, both scored and closed; then the agent's and the human's comparisons.

**Preconditions**:
- The promotion of U7's flow is approved between the runs
- Both runs are closed with every trial scored

**Steps**:
1. Agent N, holding `eval:compare`, requests the comparison
2. Developer H requests the same comparison on S2

**Expected outcome**: Both comparisons report the improvement per criterion, with the promotion listed under what differed, and they agree.

**Scope**: happy-path · **Priority**: High

**Source**: eval-data / M2-FR-35  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/eval-data/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U9); `inception/requirements/requirements.md` §3

---

### TC-ED-007 — A trial bound to a trace not rooted in the binder's span is refused

**Context**: A binder cannot claim another's run. Covers M2-FR-33.

**Scenario**: N binds a trial to a trace whose root another instance submitted.

**Preconditions**:
- ED-001 has run

**Steps**:
1. N binds the trial to the other instance's trace

**Expected outcome**: The binding is refused, and no trial becomes present.

**Scope**: negative · **Priority**: High

**Source**: eval-data / M2-FR-33  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/eval-data/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U9); `inception/requirements/requirements.md` §3

---

### TC-ED-008 — A score is refused from an unnamed evaluator, a second time, or out of range

**Context**: Only named evaluators score, at most once per trial, within each criterion's range. Covers M2-FR-34.

**Scenario**: Evaluator W, not named, scores; V scores the same trial twice; V scores out of range.

**Preconditions**:
- ED-004 has run
- W holds `eval:score` but is not named

**Steps**:
1. W scores the trial
2. V scores the same trial again
3. V scores another trial outside the criterion's range

**Expected outcome**: All three are refused, each naming its condition, and the recorded score is unchanged.

**Scope**: negative · **Priority**: High

**Source**: eval-data / M2-FR-34  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/eval-data/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U9); `inception/requirements/requirements.md` §3

---

### TC-ED-009 — Running and scoring need their permissions

**Context**: Runs need `eval:run`; scores need `eval:score`. Covers M2-FR-33; M2-FR-34.

**Scenario**: Agent C, holding neither, starts a run and scores a trial.

**Preconditions**:
- C lacks `eval:run` and `eval:score`

**Steps**:
1. C's instance starts a run
2. C's instance scores a trial

**Expected outcome**: Both are denied.

**Scope**: negative · **Priority**: High

**Source**: eval-data / M2-FR-33; M2-FR-34  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/eval-data/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U9); `inception/requirements/requirements.md` §3

---

### TC-ED-010 — A run of an unknown evaluation, or a binding on a closed run, is refused

**Context**: Runs need an existing evaluation, and binding needs an open run. Covers M2-FR-33.

**Scenario**: N starts a run naming an unknown evaluation, then binds on a closed run.

**Preconditions**:
- A closed run exists

**Steps**:
1. N starts a run naming an unknown evaluation
2. N binds a trial on the closed run

**Expected outcome**: Both are refused, and nothing is recorded.

**Scope**: negative · **Priority**: Medium

**Source**: eval-data / M2-FR-33  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/eval-data/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U9); `inception/requirements/requirements.md` §3

---

### TC-ED-011 — An agent's comparison of runs from different evaluations is refused

**Context**: Comparisons need both runs to be of the same evaluation. Covers M2-FR-35.

**Scenario**: N compares runs of two different evaluations.

**Preconditions**:
- Two closed runs of different evaluations

**Steps**:
1. N requests the comparison

**Expected outcome**: The comparison is refused, naming the condition.

**Scope**: negative · **Priority**: Medium

**Source**: eval-data / M2-FR-35  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/eval-data/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U9); `inception/requirements/requirements.md` §3

---

### TC-ED-012 — Another environment's credential reads no run, trial or score, and a caller-supplied scope is refused

**Context**: Done when 8 and 9 for Eval: every record keys on the presenting credential's environment. Covers M2-FR-38.

**Scenario**: An agent of E2 reads E's runs; N adds a scope parameter.

**Preconditions**:
- Runs exist in E
- An agent holds `eval:read` in E2

**Steps**:
1. E2's agent reads E's run identifiers
2. N reads with a scope parameter naming E2

**Expected outcome**: E2's agent receives nothing of E's. N's request is refused for the caller-supplied scope.

**Scope**: negative · **Priority**: High

**Source**: eval-data / M2-FR-38  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/eval-data/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U9); `inception/requirements/requirements.md` §3

---

### TC-ED-013 — An agent without eval:reference-read sees no reference

**Context**: References need `eval:reference-read`. Covers M2-FR-36.

**Scenario**: Runner N, holding `eval:read` only, reads a run's tasks.

**Preconditions**:
- N lacks `eval:reference-read`

**Steps**:
1. N reads the run's tasks

**Expected outcome**: N receives the items' inputs, never their references.

**Scope**: negative · **Priority**: High

**Source**: eval-data / M2-FR-36  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/eval-data/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U9); `inception/requirements/requirements.md` §3

---
