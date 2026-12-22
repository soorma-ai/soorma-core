# Test Case Index: identity-control

Unit abbreviation: IC = identity-control

Canonical source: [test-specs-narrative.md](test-specs-narrative.md). 20 test cases, happy-path-negative scope: 7 happy path, 13 negative. 12 from the inception pass (2026-12-19), refined in place, and 8 added by the construction pass (2026-12-22, RV86).

Forward traceability: TC-IC-001 to 012, `aidlc-docs/platform/m2-self-learning-loop/construction/identity-control/`; TC-IC-013 to 020, `aidlc-docs/platform/m2-self-learning-loop/construction/identity-control/code/`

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
| TC-IC-013 | A second registration of the same human is refused, and nothing is re-issued | identity-control / M2-FR-06; M2-FR-07 | negative | High |
| TC-IC-014 | An old client cannot call registerHuman; M1's operations accept both versions | identity-control / M2-FR-06; M2-FR-01 | negative | High |
| TC-IC-015 | A malformed family member is refused before authority, and no plane is asked | identity-control / M2-FR-05; M2-FR-10 | negative | Medium |
| TC-IC-016 | The grant-provenance read returns every grant holding the permission, in order | identity-control / M2-FR-10 | happy-path | Medium |
| TC-IC-017 | A registration is attributable from its records alone | identity-control / M2-FR-09 | happy-path | High |
| TC-IC-018 | An Admin grants a family member they do not hold | identity-control / M2-FR-10 | happy-path | Medium |
| TC-IC-019 | S1 refuses an internal registration it cannot trust | identity-control / M2-FR-06 | negative | High |
| TC-IC-020 | A replayed internal registration writes nothing | identity-control / M2-FR-06; M2-FR-07 | negative | Medium |
