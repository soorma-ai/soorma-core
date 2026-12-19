# Test Case Index: wire-contract

Unit abbreviation: WC = wire-contract

Canonical source: [test-specs-narrative.md](test-specs-narrative.md). 7 test cases, happy-path-negative scope: 5 happy path, 2 negative (inception pass, 2026-12-19).

Forward traceability, every case: `aidlc-docs/platform/m2-self-learning-loop/construction/wire-contract/`

| Test Case ID | Title | Source | Scope | Priority |
|---|---|---|---|---|
| TC-WC-001 | The contract declares 0.2.0 and accepts 0.1.0 and 0.2.0 | wire-contract / M2-FR-01 | happy-path | High |
| TC-WC-002 | A 0.1.0 client reaches M1's operations unchanged | wire-contract / M2-FR-01 | happy-path | High |
| TC-WC-003 | The changelog records 0.2.0 with every change classified | wire-contract / M2-FR-01 | happy-path | Medium |
| TC-WC-004 | The new plane-gateway surface document exists with the agent credential scheme | wire-contract / M2-FR-01 | happy-path | Medium |
| TC-WC-005 | The pre-release statements are extended for span submission and the widened permissions | wire-contract / M2-FR-01 | happy-path | Medium |
| TC-WC-006 | A client declaring an unaccepted contract version is refused | wire-contract / M2-FR-01 | negative | High |
| TC-WC-007 | A 0.1.0 client cannot reach an M2 operation | wire-contract / M2-FR-01 | negative | Medium |
