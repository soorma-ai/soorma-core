# Test Case Index: trace-data

Unit abbreviation: TD = trace-data

Canonical source: [test-specs-narrative.md](test-specs-narrative.md). 18 test cases, happy-path-negative scope: 6 happy path, 12 negative (inception pass, 2026-12-19; run 2, 2026-12-21: TC-TD-005 to 008 and 012 revised, TC-TD-013 to 018 added, the rest unchanged).

Forward traceability, every case: `aidlc-docs/platform/m2-self-learning-loop/construction/trace-data/`

| Test Case ID | Title | Source | Scope | Priority |
|---|---|---|---|---|
| TC-TD-001 | An instance submits spans on its credential alone, and they are recorded and stamped | trace-data / M2-FR-03; M2-FR-11; M2-FR-12 | happy-path | High |
| TC-TD-002 | An accepted submission returns the current settings and its results | trace-data / M2-FR-13 | happy-path | High |
| TC-TD-003 | An agent reads traces out of the request path under trace:read | trace-data / M2-FR-15 | happy-path | High |
| TC-TD-004 | Eval's internal trace read returns binding facts only | trace-data / M2-FR-17 | happy-path | Medium |
| TC-TD-005 | A batch with a malformed item, an item with a member beyond its bound and a reserved-attribute item records the rest *(run 2)* | trace-data / M2-FR-12; M2-FR-11 | negative | High |
| TC-TD-006 | A submission with a revoked credential is refused whole, with no attribution record *(run 2)* | trace-data / M2-FR-03; M2-FR-12 | negative | High |
| TC-TD-007 | A submission presenting a delegation credential is refused, with no attribution record and no settings *(run 2)* | trace-data / M2-FR-03; M2-FR-12; M2-FR-13 | negative | High |
| TC-TD-008 | A submission declaring an unsupported span contract version is refused, with no attribution record and no settings *(run 2)* | trace-data / M2-FR-12; M2-FR-13 | negative | Medium |
| TC-TD-009 | An agent without trace:read cannot read traces | trace-data / M2-FR-15 | negative | High |
| TC-TD-010 | Another environment's credential reads nothing, and a caller-supplied scope is refused | trace-data / M2-FR-17; M2-FR-04 | negative | High |
| TC-TD-011 | An agent's request needing a human-only permission is refused before containment | trace-data / M2-FR-05 | negative | High |
| TC-TD-012 | Span submission fails as an availability failure when attribution cannot be recorded *(run 2)* | trace-data / M2-FR-04; M2-FR-03; M2-FR-12; M2-FR-13 | negative | High |
| TC-TD-013 | Items beyond the item bound are rejected as beyond bound, in submission order, whatever their form *(run 2)* | trace-data / M2-FR-12; M2-FR-17 | negative | High |
| TC-TD-014 | A body over the body bound is refused whole, checked before the credential, and nothing is recorded *(run 2)* | trace-data / M2-FR-12; M2-FR-13; M2-FR-04 | negative | High |
| TC-TD-015 | A body that cannot be parsed is refused whole, and nothing is recorded *(run 2)* | trace-data / M2-FR-12; M2-FR-13; M2-FR-04 | negative | High |
| TC-TD-016 | Continuation spans are recorded as ordinary child items, and nothing is lost at a bound *(run 2)* | trace-data / M2-FR-12; M2-FR-11 | happy-path | High |
| TC-TD-017 | A maximum-size well-formed item submitted alone is accepted: the floor at ingest *(run 2)* | trace-data / M2-FR-12; M2-FR-17 | happy-path | High |
| TC-TD-018 | A submission into E on another environment's credential is refused, and nothing is recorded in E *(run 2)* | trace-data / M2-FR-17; M2-FR-12; M2-FR-13 | negative | High |
