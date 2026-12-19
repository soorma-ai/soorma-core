# Test Specifications (Narrative): eval-control

**Unit**: `eval-control` (U8, `inception/application-design/unit-of-work.md`)  
**Unit abbreviation**: EC = eval-control  
**Scope**: happy-path-negative (happy path; invalid input, missing data, unauthorized access), as recorded in `aidlc-state.md`  
**Derived from**: `aidlc-docs/platform/m2-self-learning-loop/inception/application-design/unit-of-work.md` and `aidlc-docs/platform/m2-self-learning-loop/inception/requirements/requirements.md` only  
**Generated**: inception pass, 2026-12-19. IDs are permanent  
**Cases**: 15 (8 happy path, 7 negative)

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

### TC-EC-001 — A human records a Memory domain for ground truth

**Context**: Eval's domain record names Memory's domain, recorded only while it is registered and active in Memory. Covers M2-FR-30.

**Scenario**: Admin H, holding `eval:domain-manage`, records Tax.

**Preconditions**:
- Tax is registered and active in Memory
- H holds `eval:domain-manage` in E

**Steps**:
1. H records Tax
2. A holder of `eval:read` reads the domain records

**Expected outcome**: Tax's domain record exists and is readable under `eval:read`.

**Scope**: happy-path · **Priority**: High

**Source**: eval-control / M2-FR-30  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/eval-control/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U8); `inception/requirements/requirements.md` §3

---

### TC-EC-002 — The ceiling answer lets eval:reference:{Tax} be granted

**Context**: Eval answers ID's ceiling check yes only if its record of D and Memory's D are both active. This wires the real answer into U3's grant path. Covers M2-FR-37; M2-FR-10.

**Scenario**: H grants S `eval:reference:{Tax}`.

**Preconditions**:
- EC-001 has run
- H holds `grant:human` in E

**Steps**:
1. H grants S `eval:reference:{Tax}`

**Expected outcome**: The grant succeeds and is attributed. The internal answer wrote no attribution record.

**Scope**: happy-path · **Priority**: High

**Source**: eval-control / M2-FR-37; M2-FR-10  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/eval-control/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U8); `inception/requirements/requirements.md` §3

---

### TC-EC-003 — A domain holder creates a dataset, adds items and sets references, with provenance

**Context**: Ground truth is set by humans holding `eval:reference:{D}`, each reference with provenance captured from the grant. Covers M2-FR-31.

**Scenario**: S creates a dataset in Tax, adds two items, and sets their references.

**Preconditions**:
- EC-002 has run

**Steps**:
1. S creates a dataset in Tax
2. S adds two items
3. S sets each item's reference
4. Read the references' provenance

**Expected outcome**: The dataset is open in Tax with two items. Each reference records the grant S acted under, who granted it, when, and whether a self-grant.

**Scope**: happy-path · **Priority**: High

**Source**: eval-control / M2-FR-31  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/eval-control/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U8); `inception/requirements/requirements.md` §3

---

### TC-EC-004 — An item drawn from a run cites and pins its spans

**Context**: An item drawn from a run cites its spans, accepted under a reaching trace read, and pinned while its content stands. Covers M2-FR-31.

**Scenario**: S adds an item drawn from A's run, citing two spans S's read reaches.

**Preconditions**:
- A's run is recorded in E
- S holds `trace:read`

**Steps**:
1. S adds the item with its citations
2. Read the cited spans' pins

**Expected outcome**: The item is recorded with its citations, and each cited span is pinned.

**Scope**: happy-path · **Priority**: Medium

**Source**: eval-control / M2-FR-31  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/eval-control/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U8); `inception/requirements/requirements.md` §3

---

### TC-EC-005 — A domain holder freezes a dataset

**Context**: A dataset is open until frozen, and frozen is terminal. Covers M2-FR-31.

**Scenario**: S freezes the dataset.

**Preconditions**:
- EC-003 has run

**Steps**:
1. S freezes the dataset
2. Read its state

**Expected outcome**: The dataset is `frozen`.

**Scope**: happy-path · **Priority**: High

**Source**: eval-control / M2-FR-31  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/eval-control/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U8); `inception/requirements/requirements.md` §3

---

### TC-EC-006 — A human defines an evaluation, which is immutable

**Context**: An evaluation fixes what the same evaluation means: frozen datasets, criteria, named evaluators, trials per task and a method. Covers M2-FR-32.

**Scenario**: Developer H, holding `eval:define`, defines an evaluation.

**Preconditions**:
- EC-005 has run
- H holds `eval:define`

**Steps**:
1. H defines an evaluation over the frozen dataset with one criterion (range and direction), evaluator V named, one trial per task, and method `default-v1`

**Expected outcome**: The evaluation exists exactly as defined.

**Scope**: happy-path · **Priority**: High

**Source**: eval-control / M2-FR-32  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/eval-control/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U8); `inception/requirements/requirements.md` §3

---

### TC-EC-007 — A human compares two closed runs under method v1

**Context**: Comparisons are computed server-side by `default-v1`, deterministically. U8's tests use fixture runs, trials and scores written through U8's own data-access functions into U8's record shape (fixture rule); U9 proves this on real runs. Covers M2-FR-35.

**Scenario**: Developer H, holding `eval:compare`, compares a baseline and a candidate fixture run.

**Preconditions**:
- EC-006 has run
- Two closed fixture runs of the evaluation with at least two paired tasks
- A promotion's approval record falls between the runs' windows (through U7's internal read)

**Steps**:
1. H requests a comparison at a stated confidence
2. H requests the same comparison again

**Expected outcome**: Per criterion, the comparison records the difference, spread, interval and outcome, plus coverage, what was held fixed, what differed (agents, declared versions and the promotion), and the run tally. The second request gives the same result.

**Scope**: happy-path · **Priority**: High

**Source**: eval-control / M2-FR-35  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/eval-control/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U8); `inception/requirements/requirements.md` §3

---

### TC-EC-008 — A human reads results, references only under eval:reference-read

**Context**: Results are read under `eval:read`; references under `eval:reference-read`; rationales under both. Covers M2-FR-36.

**Scenario**: S reads a fixture run's results holding both permissions.

**Preconditions**:
- Fixture runs with scores and rationales
- S holds `eval:read` and `eval:reference-read`

**Steps**:
1. S reads the run's results

**Expected outcome**: S sees the runs, trials and scores, with references and rationales.

**Scope**: happy-path · **Priority**: Medium

**Source**: eval-control / M2-FR-36  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/eval-control/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U8); `inception/requirements/requirements.md` §3

---

### TC-EC-009 — Recording a domain is refused without authority, for an inactive domain, or a second time

**Context**: Recording needs `eval:domain-manage`, an active Memory domain, and a name never recorded in Eval before. Covers M2-FR-30.

**Scenario**: S records a domain without the permission; H records an unregistered name; H records Tax again.

**Preconditions**:
- EC-001 has run
- S lacks `eval:domain-manage`

**Steps**:
1. S records Legal
2. H records `Nope`
3. H records Tax

**Expected outcome**: All three are refused, and no record is added.

**Scope**: negative · **Priority**: High

**Source**: eval-control / M2-FR-30  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/eval-control/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U8); `inception/requirements/requirements.md` §3

---

### TC-EC-010 — A grant of eval:reference:{D} is refused when either domain is inactive, or Memory gives no answer

**Context**: Eval answers yes only if both records are active, and no otherwise or on no answer from Memory (EVAL FR-019, followed literally). Covers M2-FR-37; M2-FR-10.

**Scenario**: H grants a member for a domain with no Eval record, then for Tax while Memory cannot answer.

**Preconditions**:
- H holds `grant:human`
- Legal is active in Memory but not recorded in Eval

**Steps**:
1. H grants S `eval:reference:{Legal}`
2. With Memory unable to answer, H grants S `eval:reference:{Tax}`

**Expected outcome**: Both grants are refused, and nothing is granted.

**Scope**: negative · **Priority**: High

**Source**: eval-control / M2-FR-37; M2-FR-10  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/eval-control/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U8); `inception/requirements/requirements.md` §3

---

### TC-EC-011 — Ground truth cannot change after freezing, or without eval:reference:{D}

**Context**: Items and references change only while open, and only by a holder of `eval:reference:{D}`; never an agent. Covers M2-FR-31.

**Scenario**: S adds an item to the frozen dataset; L, holding only `eval:reference:{Legal}`, adds to an open Tax dataset; an agent does too.

**Preconditions**:
- EC-005 has run
- An open Tax dataset

**Steps**:
1. S adds an item to the frozen dataset
2. L adds an item to the open Tax dataset
3. An agent's instance adds an item

**Expected outcome**: All three are refused, and no item is added.

**Scope**: negative · **Priority**: High

**Source**: eval-control / M2-FR-31  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/eval-control/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U8); `inception/requirements/requirements.md` §3

---

### TC-EC-012 — An evaluation is refused over an open dataset or with no trials, and cannot change

**Context**: Evaluations take frozen datasets and at least one trial per task, and are immutable. Covers M2-FR-32.

**Scenario**: H defines an evaluation over an open dataset, then one with zero trials, then changes EC-006's evaluation.

**Preconditions**:
- H holds `eval:define`

**Steps**:
1. Define over an open dataset
2. Define with zero trials per task
3. Change EC-006's criteria

**Expected outcome**: All three are refused, and EC-006's evaluation is unchanged.

**Scope**: negative · **Priority**: High

**Source**: eval-control / M2-FR-32  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/eval-control/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U8); `inception/requirements/requirements.md` §3

---

### TC-EC-013 — A comparison is refused with too few paired tasks or a run not closed

**Context**: A comparison needs two closed offline runs of the same evaluation with at least two paired tasks. Covers M2-FR-35.

**Scenario**: H compares runs sharing one paired task, then a closed run with an open one.

**Preconditions**:
- Fixture runs as described

**Steps**:
1. Compare runs with one paired task
2. Compare a closed run with an open run

**Expected outcome**: Both are refused, each naming its unmet condition, and nothing is recorded.

**Scope**: negative · **Priority**: High

**Source**: eval-control / M2-FR-35  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/eval-control/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U8); `inception/requirements/requirements.md` §3

---

### TC-EC-014 — A reader without eval:reference-read sees no references or rationales

**Context**: No laundering through results: references need `eval:reference-read`, rationales need both, cited spans need a reaching trace read. Covers M2-FR-36.

**Scenario**: A reader holding only `eval:read` reads results with references, rationales and citations.

**Preconditions**:
- Fixture runs with scores, rationales and citations
- The reader holds `eval:read` only

**Steps**:
1. The reader reads the run's results

**Expected outcome**: The reader sees scores, but no reference, no rationale, and no cited span's structure or content.

**Scope**: negative · **Priority**: High

**Source**: eval-control / M2-FR-36  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/eval-control/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U8); `inception/requirements/requirements.md` §3

---

### TC-EC-015 — Another environment's credential sees nothing of E's Eval, and a caller-supplied scope is refused

**Context**: Every record keys on the presenting credential's environment. Covers M2-FR-38.

**Scenario**: A human of E2 reads E's domain records and datasets; then H adds a scope parameter.

**Preconditions**:
- Eval records exist in E
- A human holds `eval:read` in E2 only

**Steps**:
1. The E2 human reads datasets
2. H reads with a scope parameter naming E2

**Expected outcome**: The E2 human sees nothing of E's. H's request is refused for the caller-supplied scope.

**Scope**: negative · **Priority**: High

**Source**: eval-control / M2-FR-38  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/eval-control/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U8); `inception/requirements/requirements.md` §3

---
