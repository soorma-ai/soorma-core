# Test Case Index: eval-control

Unit abbreviation: EC = eval-control

Canonical source: [test-specs-narrative.md](test-specs-narrative.md). 15 test cases, happy-path-negative scope: 8 happy path, 7 negative (inception pass, 2026-12-19).

Forward traceability, every case: `aidlc-docs/platform/m2-self-learning-loop/construction/eval-control/`

| Test Case ID | Title | Source | Scope | Priority |
|---|---|---|---|---|
| TC-EC-001 | A human records a Memory domain for ground truth | eval-control / M2-FR-30 | happy-path | High |
| TC-EC-002 | The ceiling answer lets eval:reference:{Tax} be granted | eval-control / M2-FR-37; M2-FR-10 | happy-path | High |
| TC-EC-003 | A domain holder creates a dataset, adds items and sets references, with provenance | eval-control / M2-FR-31 | happy-path | High |
| TC-EC-004 | An item drawn from a run cites and pins its spans | eval-control / M2-FR-31 | happy-path | Medium |
| TC-EC-005 | A domain holder freezes a dataset | eval-control / M2-FR-31 | happy-path | High |
| TC-EC-006 | A human defines an evaluation, which is immutable | eval-control / M2-FR-32 | happy-path | High |
| TC-EC-007 | A human compares two closed runs under method v1 | eval-control / M2-FR-35 | happy-path | High |
| TC-EC-008 | A human reads results, references only under eval:reference-read | eval-control / M2-FR-36 | happy-path | Medium |
| TC-EC-009 | Recording a domain is refused without authority, for an inactive domain, or a second time | eval-control / M2-FR-30 | negative | High |
| TC-EC-010 | A grant of eval:reference:{D} is refused when either domain is inactive, or Memory gives no answer | eval-control / M2-FR-37; M2-FR-10 | negative | High |
| TC-EC-011 | Ground truth cannot change after freezing, or without eval:reference:{D} | eval-control / M2-FR-31 | negative | High |
| TC-EC-012 | An evaluation is refused over an open dataset or with no trials, and cannot change | eval-control / M2-FR-32 | negative | High |
| TC-EC-013 | A comparison is refused with too few paired tasks or a run not closed | eval-control / M2-FR-35 | negative | High |
| TC-EC-014 | A reader without eval:reference-read sees no references or rationales | eval-control / M2-FR-36 | negative | High |
| TC-EC-015 | Another environment's credential sees nothing of E's Eval, and a caller-supplied scope is refused | eval-control / M2-FR-38 | negative | High |
