# Test Case Index: span-contract

Unit abbreviation: SC = span-contract

Canonical source: [test-specs-narrative.md](test-specs-narrative.md). 14 test cases, happy-path-negative scope: 10 happy path, 4 negative (inception pass, 2026-12-19; run 2, 2026-12-21: TC-SC-008 to 014 added, TC-SC-001 to 007 unchanged).

Forward traceability, every case: `aidlc-docs/platform/m2-self-learning-loop/construction/span-contract/`

| Test Case ID | Title | Source | Scope | Priority |
|---|---|---|---|---|
| TC-SC-001 | Span contract v1 declares its version and validates a well-formed item | span-contract / M2-FR-02 | happy-path | High |
| TC-SC-002 | Span contract v1 defines the decision, human override and human feedback span events | span-contract / M2-FR-02 | happy-path | High |
| TC-SC-003 | Span contract v1 names the OpenTelemetry conventions version it pins | span-contract / M2-FR-02 | happy-path | Medium |
| TC-SC-004 | Span contract v1 states its transition window | span-contract / M2-FR-02 | happy-path | Medium |
| TC-SC-005 | An item setting a reserved-namespace attribute is invalid | span-contract / M2-FR-02 | negative | High |
| TC-SC-006 | An item missing a required field is invalid | span-contract / M2-FR-02 | negative | Medium |
| TC-SC-007 | A fixture declaring an unknown span contract version is outside the contract | span-contract / M2-FR-02 | negative | Medium |
| TC-SC-008 | Span contract v1 states and publishes its item, member and body bounds *(run 2)* | span-contract / M2-FR-02 | happy-path | High |
| TC-SC-009 | The floor: a maximum-size well-formed item fits within the body bound *(run 2)* | span-contract / M2-FR-02 | happy-path | High |
| TC-SC-010 | Each bound admits one of each member a kind requires or names *(run 2)* | span-contract / M2-FR-02 | happy-path | Medium |
| TC-SC-011 | A continuation span is a well-formed v1 item *(run 2)* | span-contract / M2-FR-02 | happy-path | High |
| TC-SC-012 | An item with a member beyond its bound is invalid *(run 2)* | span-contract / M2-FR-02 | negative | High |
| TC-SC-013 | Span contract v1 states how its bounds may change *(run 2)* | span-contract / M2-FR-02 | happy-path | Medium |
| TC-SC-014 | Span contract v1 states what the SDK owes the bounds *(run 2)* | span-contract / M2-FR-02 | happy-path | Medium |
