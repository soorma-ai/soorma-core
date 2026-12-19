# Test Case Index: identity-control

Unit abbreviation: IC = identity-control

Canonical source: [test-specs-narrative.md](test-specs-narrative.md). 12 test cases, happy-path-negative scope: 4 happy path, 8 negative (inception pass, 2026-12-19).

Forward traceability, every case: `aidlc-docs/platform/m2-self-learning-loop/construction/identity-control/`

| Test Case ID | Title | Source | Scope | Priority |
|---|---|---|---|---|
| TC-IC-001 | An Admin registers a second human, who holds nothing | identity-control / M2-FR-06; M2-FR-07; M2-FR-09 | happy-path | High |
| TC-IC-002 | The second human enrolls and signs in through M1's path | identity-control / M2-FR-07 | happy-path | High |
| TC-IC-003 | A grant of a family member succeeds when the declaring plane answers yes | identity-control / M2-FR-05; M2-FR-10 | happy-path | High |
| TC-IC-004 | An agent registers with M2's agent-holdable permissions | identity-control / M2-FR-05 | happy-path | High |
| TC-IC-005 | Registration is denied without human:manage anywhere | identity-control / M2-FR-06; M2-FR-08 | negative | High |
| TC-IC-006 | An agent cannot register a human | identity-control / M2-FR-06 | negative | High |
| TC-IC-007 | Agent registration naming any human-only permission is refused first | identity-control / M2-FR-05 | negative | High |
| TC-IC-008 | A grant of a family member is refused when the plane answers no, or gives no answer | identity-control / M2-FR-05; M2-FR-10 | negative | High |
| TC-IC-009 | A tenant-defined permission is refused | identity-control / M2-FR-05 | negative | Medium |
| TC-IC-010 | Enrollment material cannot be used twice | identity-control / M2-FR-07 | negative | High |
| TC-IC-011 | A registration missing required data creates nothing | identity-control / M2-FR-06 | negative | Medium |
| TC-IC-012 | A grant of a family member is denied without grant:human | identity-control / M2-FR-10 | negative | High |
