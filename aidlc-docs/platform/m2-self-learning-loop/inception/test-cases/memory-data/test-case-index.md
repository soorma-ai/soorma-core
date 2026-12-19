# Test Case Index: memory-data

Unit abbreviation: MD = memory-data

Canonical source: [test-specs-narrative.md](test-specs-narrative.md). 14 test cases, happy-path-negative scope: 6 happy path, 8 negative (inception pass, 2026-12-19).

Forward traceability, every case: `aidlc-docs/platform/m2-self-learning-loop/construction/memory-data/`

| Test Case ID | Title | Source | Scope | Priority |
|---|---|---|---|---|
| TC-MD-001 | An agent writes an episodic record citing spans it reaches | memory-data / M2-FR-19; M2-FR-18 | happy-path | High |
| TC-MD-002 | An agent writes a working record without citations | memory-data / M2-FR-19 | happy-path | Medium |
| TC-MD-003 | An agent proposes its record into an active domain, with pins held | memory-data / M2-FR-22; M2-FR-23 | happy-path | High |
| TC-MD-004 | A proposed candidate is approved end to end | memory-data / M2-FR-23; M2-FR-22 | happy-path | High |
| TC-MD-005 | Another agent recalls the approved record with its provenance | memory-data / M2-FR-20 | happy-path | High |
| TC-MD-006 | Eval's internal read returns promotions and answers the domain query | memory-data / M2-FR-28 | happy-path | Medium |
| TC-MD-007 | A citation of an absent or unreadable span gets one refusal | memory-data / M2-FR-19 | negative | High |
| TC-MD-008 | A write supplying a platform-set attribute, or a session scope, is refused | memory-data / M2-FR-18 | negative | High |
| TC-MD-009 | Writing and recall need their permissions | memory-data / M2-FR-19; M2-FR-20 | negative | High |
| TC-MD-010 | A proposal is refused, naming the unmet condition | memory-data / M2-FR-22 | negative | High |
| TC-MD-011 | A failed pin refuses the proposal | memory-data / M2-FR-22 | negative | High |
| TC-MD-012 | An empty recall looks the same whether nothing exists or nothing is reachable | memory-data / M2-FR-20 | negative | Medium |
| TC-MD-013 | Another environment's credential recalls nothing, and a caller-supplied scope is refused | memory-data / M2-FR-29 | negative | High |
| TC-MD-014 | A write fails closed when attribution cannot be recorded | memory-data / M2-FR-04 | negative | High |
