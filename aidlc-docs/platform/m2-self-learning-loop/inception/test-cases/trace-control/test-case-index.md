# Test Case Index: trace-control

Unit abbreviation: TC = trace-control

Canonical source: [test-specs-narrative.md](test-specs-narrative.md). 30 test cases, happy-path-negative scope: 13 happy path, 17 negative (construction pass, 2026-12-26, RV142: TC-TC-001 to 013 refined in place, TC-TC-014 to 030 added; inception pass, 2026-12-19: 13 cases, 6 happy path, 7 negative).

Forward traceability: TC-TC-001 to 013, `aidlc-docs/platform/m2-self-learning-loop/construction/trace-control/`; TC-TC-014 to 030, `aidlc-docs/platform/m2-self-learning-loop/construction/trace-control/code/`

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
| TC-TC-014 | A holder of trace:read or of trace:configure reads the settings, the defaults with no author *(construction pass)* | trace-control / M2-FR-13; M2-FR-14 | happy-path | High |
| TC-TC-015 | A human holding neither trace:read nor trace:configure cannot read the settings *(construction pass)* | trace-control / M2-FR-14 | negative | High |
| TC-TC-016 | A change of one setting carries the other, and each setting names the change that set it *(construction pass)* | trace-control / M2-FR-14 | happy-path | High |
| TC-TC-017 | Setting the value already in effect is recorded as a change *(construction pass)* | trace-control / M2-FR-14 | happy-path | Medium |
| TC-TC-018 | A settings request outside its form is refused, and nothing is written *(construction pass)* | trace-control / M2-FR-14; M2-FR-04 | negative | High |
| TC-TC-019 | A change whose time is not later than the latest change is refused *(construction pass)* | trace-control / M2-FR-14 | negative | Medium |
| TC-TC-020 | A human pages through a trace on S2, each item once *(construction pass)* | trace-control / M2-FR-15 | happy-path | High |
| TC-TC-021 | A human read carrying a draft is refused *(construction pass)* | trace-control / M2-FR-15; M2-FR-04 | negative | Medium |
| TC-TC-022 | A cursor presented by another reader is refused *(construction pass)* | trace-control / M2-FR-15; M2-FR-17 | negative | High |
| TC-TC-023 | A pin naming an unrecorded span creates nothing *(construction pass)* | trace-control / M2-FR-16 | negative | High |
| TC-TC-024 | A repeated pin is one pin, a release with nothing held succeeds, and a new citation pins anew *(construction pass)* | trace-control / M2-FR-16 | happy-path | Medium |
| TC-TC-025 | An ancestor recorded after the pin is kept *(construction pass)* | trace-control / M2-FR-16 | happy-path | Medium |
| TC-TC-026 | A cycle in agent-asserted parent links does not hang the kept rule *(construction pass)* | trace-control / M2-FR-16 | negative | Medium |
| TC-TC-027 | A span not recorded in the environment does not exist for a citation *(construction pass)* | trace-control / M2-FR-17 | negative | High |
| TC-TC-028 | S2's database role only reads and appends settings and reads items, and no role touches the pins *(construction pass)* | trace-control / M2-FR-14; M2-FR-16 | negative | High |
| TC-TC-029 | A settings row written before U5 reads as a change of both settings *(construction pass)* | trace-control / M2-FR-14 | happy-path | Medium |
| TC-TC-030 | A body over S2's bound is refused, and the largest valid read body is accepted *(construction pass)* | trace-control / M2-FR-14; M2-FR-15 | negative | Medium |
