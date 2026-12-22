# Test Case Index: span-contract

Unit abbreviation: SC = span-contract

Canonical source: [test-specs-narrative.md](test-specs-narrative.md). 30 test cases, happy-path-negative scope: 17 happy path, 13 negative. 14 from the inception pass (2026-12-19) and run 2 (2026-12-21: TC-SC-008 to 014 added), refined in place, and 16 added by the construction pass (2026-12-22, RV64).

Forward traceability: TC-SC-001 to 014, `aidlc-docs/platform/m2-self-learning-loop/construction/span-contract/`; TC-SC-015 to 030, `aidlc-docs/platform/m2-self-learning-loop/construction/span-contract/code/`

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
| TC-SC-015 | Each recognised kind, each platform-call name and an unrecognised span are well-formed v1 items *(construction pass)* | span-contract / M2-FR-02 (BR-SC-02, 04) | happy-path | High |
| TC-SC-016 | The OTLP encodings are accepted in both forms, up to their limits *(construction pass)* | span-contract / M2-FR-02 (BR-SC-19; NFR-SC-07) | happy-path | Medium |
| TC-SC-017 | Attribute keys the contract does not judge are accepted *(construction pass)* | span-contract / M2-FR-02 (BR-SC-11a, 11b) | happy-path | Medium |
| TC-SC-018 | Structured content on a span is accepted within its budget and depth *(construction pass)* | span-contract / M2-FR-02 (BR-SC-05, 17, 19; NFR-SC-08, 13) | happy-path | High |
| TC-SC-019 | The sampling rule's test vectors give the published decisions *(construction pass)* | span-contract / M2-FR-02 (BR-SC-20, 21) | happy-path | High |
| TC-SC-020 | Span contract v1 lists its structure as data and states its reserved names and class *(construction pass)* | span-contract / M2-FR-02 (BR-SC-09, 12, 13, 14) | happy-path | Medium |
| TC-SC-021 | U2's contract passes U1's checks and its own, with no new dependency *(construction pass)* | span-contract / M2-FR-02 (BR-SC-16, 26, 29, 31; NFR-SC-11, 12, 20) | happy-path | High |
| TC-SC-022 | An item of a recognised kind missing a required attribute is invalid *(construction pass)* | span-contract / M2-FR-02 (BR-SC-02) | negative | High |
| TC-SC-023 | An item with a malformed or zero identifier is invalid *(construction pass)* | span-contract / M2-FR-02 (BR-SC-03) | negative | High |
| TC-SC-024 | A value outside its type's range or form is invalid *(construction pass)* | span-contract / M2-FR-02 (BR-SC-19; NFR-SC-07) | negative | High |
| TC-SC-025 | A key the contract caps, repeated on a span, is invalid *(construction pass)* | span-contract / M2-FR-02 (BR-SC-11b; NFR-SC-08) | negative | High |
| TC-SC-026 | A continuation without its parent, or carrying a member it may not, is invalid *(construction pass)* | span-contract / M2-FR-02 (BR-SC-33) | negative | High |
| TC-SC-027 | A content key whose top level is not the container its schema names is invalid *(construction pass)* | span-contract / M2-FR-02 (BR-SC-19; NFR-SC-08) | negative | High |
| TC-SC-028 | A content value over its budget or depth, or a general value deeper than one container, is invalid *(construction pass)* | span-contract / M2-FR-02 (BR-SC-17; NFR-SC-07, 08, 13) | negative | High |
| TC-SC-029 | The protection check fails a change to a released file, and fails closed without a baseline *(construction pass)* | span-contract / M2-FR-02 (BR-SC-14, 21, 29) | negative | High |
| TC-SC-030 | The publication and floor checks fail closed *(construction pass)* | span-contract / M2-FR-02 (NFR-SC-11, 12) | negative | High |
