# Test Case Index: memory-control

Unit abbreviation: MC = memory-control

Canonical source: [test-specs-narrative.md](test-specs-narrative.md). 15 test cases, happy-path-negative scope: 7 happy path, 8 negative (inception pass, 2026-12-19).

Forward traceability, every case: `aidlc-docs/platform/m2-self-learning-loop/construction/memory-control/`

| Test Case ID | Title | Source | Scope | Priority |
|---|---|---|---|---|
| TC-MC-001 | A human registers a knowledge domain and reads it | memory-control / M2-FR-21 | happy-path | High |
| TC-MC-002 | A holder of memory:approve:{D} reads D's record | memory-control / M2-FR-21 | happy-path | Medium |
| TC-MC-003 | The grant-validity query lets memory:approve:{Tax} be granted | memory-control / M2-FR-28; M2-FR-10 | happy-path | High |
| TC-MC-004 | A domain holder lists and reviews a candidate | memory-control / M2-FR-24 | happy-path | High |
| TC-MC-005 | A domain holder approves a candidate, with grant provenance captured | memory-control / M2-FR-25; M2-FR-23; M2-FR-27 | happy-path | High |
| TC-MC-006 | A domain holder rejects a candidate, and its pins are released | memory-control / M2-FR-25; M2-FR-23; M2-FR-27 | happy-path | High |
| TC-MC-007 | A domain holder reads the domain's approval history | memory-control / M2-FR-27 | happy-path | Medium |
| TC-MC-008 | An agent cannot approve | memory-control / M2-FR-26 | negative | High |
| TC-MC-009 | A human holding another domain's authority cannot approve | memory-control / M2-FR-26 | negative | High |
| TC-MC-010 | A domain name registered before, or malformed, is refused | memory-control / M2-FR-21 | negative | Medium |
| TC-MC-011 | Registering a domain needs memory:domain-manage, and no agent registers one | memory-control / M2-FR-21 | negative | High |
| TC-MC-012 | A grant of memory:approve:{D} is refused for an unregistered D, or when Memory gives no answer | memory-control / M2-FR-28; M2-FR-10 | negative | High |
| TC-MC-013 | An unsettled act makes no transition | memory-control / M2-FR-25 | negative | High |
| TC-MC-014 | Only a candidate can be approved | memory-control / M2-FR-23 | negative | Medium |
| TC-MC-015 | Another environment's credential sees nothing of E's memory control face | memory-control / M2-FR-28; M2-FR-04 | negative | High |
