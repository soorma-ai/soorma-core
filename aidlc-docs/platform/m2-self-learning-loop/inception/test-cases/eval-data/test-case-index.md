# Test Case Index: eval-data

Unit abbreviation: ED = eval-data

Canonical source: [test-specs-narrative.md](test-specs-narrative.md). 13 test cases, happy-path-negative scope: 6 happy path, 7 negative (inception pass, 2026-12-19).

Forward traceability, every case: `aidlc-docs/platform/m2-self-learning-loop/construction/eval-data/`

| Test Case ID | Title | Source | Scope | Priority |
|---|---|---|---|---|
| TC-ED-001 | A runner starts an offline run of an evaluation | eval-data / M2-FR-33 | happy-path | High |
| TC-ED-002 | A trial binds to a trace rooted in the binder's span | eval-data / M2-FR-33 | happy-path | High |
| TC-ED-003 | Closing a run turns pending trials into missing | eval-data / M2-FR-33 | happy-path | Medium |
| TC-ED-004 | A named evaluator scores a trial once | eval-data / M2-FR-34 | happy-path | High |
| TC-ED-005 | An evaluator reads the item and its reference | eval-data / M2-FR-36 | happy-path | Medium |
| TC-ED-006 | The same evaluation shows the improvement after a promotion | eval-data / M2-FR-35 | happy-path | High |
| TC-ED-007 | A trial bound to a trace not rooted in the binder's span is refused | eval-data / M2-FR-33 | negative | High |
| TC-ED-008 | A score is refused from an unnamed evaluator, a second time, or out of range | eval-data / M2-FR-34 | negative | High |
| TC-ED-009 | Running and scoring need their permissions | eval-data / M2-FR-33; M2-FR-34 | negative | High |
| TC-ED-010 | A run of an unknown evaluation, or a binding on a closed run, is refused | eval-data / M2-FR-33 | negative | Medium |
| TC-ED-011 | An agent's comparison of runs from different evaluations is refused | eval-data / M2-FR-35 | negative | Medium |
| TC-ED-012 | Another environment's credential reads no run, trial or score, and a caller-supplied scope is refused | eval-data / M2-FR-38 | negative | High |
| TC-ED-013 | An agent without eval:reference-read sees no reference | eval-data / M2-FR-36 | negative | High |
