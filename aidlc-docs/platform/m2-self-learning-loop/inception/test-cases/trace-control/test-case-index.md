# Test Case Index: trace-control

Unit abbreviation: TC = trace-control

Canonical source: [test-specs-narrative.md](test-specs-narrative.md). 13 test cases, happy-path-negative scope: 6 happy path, 7 negative (inception pass, 2026-12-19).

Forward traceability, every case: `aidlc-docs/platform/m2-self-learning-loop/construction/trace-control/`

| Test Case ID | Title | Source | Scope | Priority |
|---|---|---|---|---|
| TC-TC-001 | A human sets sampling and capture, effective from a stated time | trace-control / M2-FR-14 | happy-path | High |
| TC-TC-002 | Ingest applies the new settings, and the response returns them | trace-control / M2-FR-13 | happy-path | High |
| TC-TC-003 | A settings change is never retroactive | trace-control / M2-FR-14 | happy-path | Medium |
| TC-TC-004 | A human reads a run under trace:read | trace-control / M2-FR-15 | happy-path | High |
| TC-TC-005 | A pinned span and its ancestors are kept until released | trace-control / M2-FR-16 | happy-path | High |
| TC-TC-006 | The reaches answer is yes for a citer whose read reaches the span | trace-control / M2-FR-17 | happy-path | High |
| TC-TC-007 | A human without trace:configure cannot change the settings | trace-control / M2-FR-14 | negative | High |
| TC-TC-008 | No agent can configure trace settings | trace-control / M2-FR-14; M2-FR-05 | negative | High |
| TC-TC-009 | Invalid settings are refused | trace-control / M2-FR-14 | negative | Medium |
| TC-TC-010 | A human without trace:read cannot read runs | trace-control / M2-FR-15 | negative | High |
| TC-TC-011 | The reaches answer is no for a citer without a reaching read | trace-control / M2-FR-17 | negative | High |
| TC-TC-012 | A pin in another environment is refused | trace-control / M2-FR-16; M2-FR-17 | negative | High |
| TC-TC-013 | Another environment's credential reads nothing, and a caller-supplied scope is refused | trace-control / M2-FR-17; M2-FR-04 | negative | High |
