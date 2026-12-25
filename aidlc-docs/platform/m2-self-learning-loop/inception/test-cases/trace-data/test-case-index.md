# Test Case Index: trace-data

Unit abbreviation: TD = trace-data

Canonical source: [test-specs-narrative.md](test-specs-narrative.md). 33 test cases, happy-path-negative scope: 12 happy path, 21 negative (construction pass, 2026-12-25, RV109: TC-TD-001 to 023 refined in place, TC-TD-024 to 033 added; inception pass, 2026-12-19; run 2, 2026-12-21: TC-TD-005 to 008 and 012 revised, TC-TD-013 to 018 added, the rest unchanged; run 3, 2026-12-24: TC-TD-002 and 013 revised, TC-TD-019 to 023 added, the rest unchanged).

Forward traceability: TC-TD-001 to 023, `aidlc-docs/platform/m2-self-learning-loop/construction/trace-data/`; TC-TD-024 to 033, `aidlc-docs/platform/m2-self-learning-loop/construction/trace-data/code/`

| Test Case ID | Title | Source | Scope | Priority |
|---|---|---|---|---|
| TC-TD-001 | An instance submits spans on its credential alone, and they are recorded and stamped | trace-data / M2-FR-03; M2-FR-11; M2-FR-12 | happy-path | High |
| TC-TD-002 | An accepted submission returns the current settings and its results, the already-recorded count included *(run 3)* | trace-data / M2-FR-13 | happy-path | High |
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
| TC-TD-013 | Items beyond the item bound are rejected as beyond bound, in submission order, whatever their form *(run 2)*, and spend no identity *(run 3)* | trace-data / M2-FR-12; M2-FR-17 | negative | High |
| TC-TD-014 | A body over the body bound is refused whole, checked before the credential, and nothing is recorded *(run 2)* | trace-data / M2-FR-12; M2-FR-13; M2-FR-04 | negative | High |
| TC-TD-015 | A body that cannot be parsed is refused whole, and nothing is recorded *(run 2)* | trace-data / M2-FR-12; M2-FR-13; M2-FR-04 | negative | High |
| TC-TD-016 | Continuation spans are recorded as ordinary child items, and nothing is lost at a bound *(run 2)* | trace-data / M2-FR-12; M2-FR-11 | happy-path | High |
| TC-TD-017 | A maximum-size well-formed item submitted alone is accepted: the floor at ingest *(run 2)* | trace-data / M2-FR-12; M2-FR-17 | happy-path | High |
| TC-TD-018 | A submission into E on another environment's credential is refused, and nothing is recorded in E *(run 2)* | trace-data / M2-FR-17; M2-FR-12; M2-FR-13 | negative | High |
| TC-TD-019 | A retry of a recorded item by the same logical agent, from either of its instances, is counted already recorded and writes nothing *(run 3)* | trace-data / M2-FR-11; M2-FR-12; M2-FR-13; M2-NFR-01 | happy-path | High |
| TC-TD-020 | An item under a recorded identity from another logical agent, or with different structure, is rejected duplicate and the record is unchanged *(run 3)* | trace-data / M2-FR-11; M2-FR-12 | negative | High |
| TC-TD-021 | Within one submission the identity rule applies in submission order, and a rejected earlier item spends no identity *(run 3)* | trace-data / M2-FR-11; M2-FR-12; M2-FR-13 | negative | High |
| TC-TD-022 | An item the sampling rule drops spends no identity *(run 3)* | trace-data / M2-FR-12; M2-FR-13 | negative | Medium |
| TC-TD-023 | The same trace and span identifiers in another environment are another identity *(run 3)* | trace-data / M2-FR-17; M2-FR-11; M2-FR-12 | happy-path | High |
| TC-TD-024 | A reflection run pages a window of items in order, each item once *(construction pass)* | trace-data / M2-FR-15; M2-FR-17 | happy-path | High |
| TC-TD-025 | A read outside the read's bounds is refused, and nothing is returned *(construction pass)* | trace-data / M2-FR-15 | negative | High |
| TC-TD-026 | A cursor used with another selection, by another caller, or altered is refused *(construction pass)* | trace-data / M2-FR-15; M2-FR-17 | negative | High |
| TC-TD-027 | A read with no draft, or with a member the read does not define, is refused *(construction pass)* | trace-data / M2-FR-15; M2-FR-04 | negative | Medium |
| TC-TD-028 | A read triggered by an event forwards its context, and S5 verifies the seal *(construction pass)* | trace-data / M2-FR-15; M2-FR-04 | happy-path | High |
| TC-TD-029 | A read forwarding an altered seal, or another environment's envelope, is refused *(construction pass)* | trace-data / M2-FR-04; M2-FR-17 | negative | High |
| TC-TD-030 | S5's database role cannot rewrite or remove a recorded item or identity *(construction pass)* | trace-data / M2-FR-11; M2-FR-12 | negative | High |
| TC-TD-031 | A submission of zero items is accepted, attributed, and returns the settings *(construction pass)* | trace-data / M2-FR-12; M2-FR-13 | happy-path | Medium |
| TC-TD-032 | A body whose containers are of the wrong form, or of another media type, is refused whole *(construction pass)* | trace-data / M2-FR-12; M2-FR-13 | negative | Medium |
| TC-TD-033 | Under a seeded `drop_content` setting, content is removed at ingest and structure is kept *(construction pass)* | trace-data / M2-FR-13; M2-FR-11 | happy-path | Medium |
