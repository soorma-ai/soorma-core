# L1 Coverage Matrix: U4 `trace-data`

**L1 sources**: OBS @ `prd-observability-v1.1` (commit `f3bc2db`): FR-001 to FR-011, FR-017, FR-020,
FR-023 to FR-026, §6, §7a, §7b with *Submission Bounds*, §8a, §8b *Entry Points*, §9, §17, §22; PF @
`prd-platform-foundations-v1.4` (commit `3bba87f`): §25, §8b O9 and O12, FR-025. Read with `git show`,
never at HEAD. Gate run 2026-12-23T08:04:49Z; this matrix written at Functional Design Part 2 (RV97).

**Result**: Covered 17, Awaiting PRD 1 (row 1b, GAP-TD-001), N/A 2; 20 rows.
**Correction to the gate's entry**: the gate's audit entry (2026-12-23T08:04:49Z) counted 19 rows,
covered 13, N/A 5, missing 1. The table it cites (the plan's *L1 rows*) has 20 rows: 17 covered,
1 missing and 2 N/A, the two N/A rows grouping six items. This matrix carries the table. No row's
coverage changes.

Row 1b blocks Functional Design's completion until GAP-TD-001 is answered (`prd-gap-classification.md`
Step 3). Its store constraint is built either way.

| # | L1 requirement | Source | Status | Implementation target | Verification target |
|---|---|---|---|---|---|
| 1a | An item is identified by (environment, trace, span); the platform allocates no trace identifier; one identifier in two environments names two traces | OBS FR-001; §6; §7a *Trace Item* | Covered | `trace_items` keyed on (environment, trace, span) (`0007`); identifiers taken as submitted (BR-TD-13, 20, 28) | TC-TD-001; the isolation test (one trace identifier in E and E2: two traces, BR-TD-28) |
| 1b | What ingest does with an item whose identity is already recorded, or two items of one submission sharing one | OBS FR-001; FR-008; FR-024; §7a *State transitions* | **Awaiting PRD: GAP-TD-001** (soorma-prd#57) | The unique key, built either way (BR-TD-20); the reported outcome: pending | The key's migration test; the outcome's tests: pending |
| 2 | Environment, logical agent and instance from the credential; recorded at; contract version from the submission's declaration | OBS FR-003; §7a | Covered | `stamp.ts` (BR-TD-13); one recorded at per transaction (BR-TD-17) | TC-TD-001 (each stamp; a resource claiming another instance stamped with the credential's) |
| 3 | The class, `asserted` at ingest, platform-set; readers tolerate unknown values | OBS FR-002; §7a | Covered | `stamp.ts`; the read renders `soorma.class` (BR-TD-13, 27); the open set in the contract | TC-TD-001; a contract check that `soorma.class` is documented open |
| 4 | The reserved namespace: stamped only by the platform; an agent-set reserved attribute rejects the item | OBS FR-003; §7b; §17; SC §Reserved names | Covered | `judge.ts` step 5 (BR-TD-06, 08) | TC-TD-005 (a reserved-attribute item rejected, the rest recorded); a resource-level reserved key rejecting every item under it |
| 5 | The structure/content line by namespace and role; the capture setting enforced at ingest; content state `captured` or `not captured` | OBS FR-010; §7a | Covered (TD-Q4 A) | `capture.ts` over `structure.json` (BR-TD-15) | The `drop_content` test (structure kept, content gone, `not_captured`); an item without content under each setting |
| 6 | The sampling rule over the trace identifier, enforced at ingest whatever the flag | OBS FR-009; §7a §4 | Covered | `sampling.ts` (BR-TD-14) | `fixtures/sampling/vectors.json`; a seeded threshold dropping a flagged trace; TC-TD-002 (the count) |
| 7 | The capture and sampling settings as read: one per environment, the built-in defaults, effective from | OBS §7a *Capture Setting*, *Sampling Setting* | Covered (TD-Q6 A) | `trace_settings` and `settings.ts`, read in ingest's transaction (BR-TD-16); U5 adds writes | The empty-table, future-row and past-row tests (BR-TD-16) |
| 8 | Per-item judgement: malformed (a member beyond its bound included) or reserved, listed with its reason; items beyond the item bound in submission order, *beyond bound* | OBS FR-008; §7b *Submission Bounds* | Covered (TD-Q1 A, TD-Q2 A) | `judge.ts` (BR-TD-05 to 09); `SpanRejectionReason`, `RejectedItem` (BR-TD-07) | U2's invalid and valid fixtures through `ingest`; TC-TD-005; TC-TD-013; the content budget at Bc and Bc + 1 |
| 9 | Refused only on the six grounds; a refusal or an availability failure records nothing | OBS FR-008; §9 | Covered | S5 edge check order (BR-TD-02 to 04); the transaction (BR-TD-17, 19) | TC-TD-006, 007, 008, 012, 014, 015, 018: nothing recorded |
| 10 | Settings, rejected items and the sampling count on an accepted submission only | OBS FR-011 | Covered | `SubmissionResult` (BR-TD-21, 22); refusals and failures carry none (BR-TD-04, 19) | TC-TD-002; TC-TD-007, 008, 012 (no `settings`) |
| 11 | One attribution record per accepted submission, the instance as actor, no origin; none for a refused or failed one | OBS FR-008; §9 *#31*; PF FR-025; PF §25 | Covered | P7's envelope-free list and migration `0008` (BR-TD-18); the one transaction (BR-TD-17) | TC-TD-001 (one record, no chain); TC-TD-006, 007, 008, 012 (none); the `0008` migration test; `{}` accepted with one record |
| 12 | Continuation spans recorded as ordinary child items | OBS §7a §1; SC §Continuation | Covered | `judge.ts` via the schema (BR-TD-12) | TC-TD-016 |
| 13 | Every item, setting and internal path keys on environment; a caller-supplied scope refused | OBS FR-023; §6 | Covered | `environmentParams` on every query; S5 serves one environment (BR-TD-28) | TC-TD-010; TC-TD-018; the isolation test |
| 14 | Submit spans: a valid instance credential alone, no envelope; a delegation credential refused | OBS FR-007; §8a; §8b *Entry Points*; PF §25 O9, O12 | Covered | `submitSpans` credential-only (BR-TD-01); step 2 (BR-TD-02); `checkS5Draft` exemption (DO-5) | TC-TD-001; TC-TD-007; DO-5's test |
| 15 | An agent reads under `trace:read` in its effective authority, out of the request path | OBS FR-017; §8a; §9 | Covered (TD-Q5 A) | `readTraces` (BR-TD-23 to 27, 29); page bound at NFR | TC-TD-003; TC-TD-009 |
| 16 | Eval reads internally, per environment, no principal | OBS FR-025; §8a | Covered | `traceFactsForEval` (BR-TD-30) | TC-TD-004 |
| 17 | A required human-only authority is refused before containment | PF §8b; OBS FR-018 | Covered | P3 `evaluate` (`isHumanOnly` first; U3 G2, `ca9f7fa`) (BR-TD-24) | TC-TD-011 with `memory:approve:tax`, the placeholder `{Tax}` read under CG-IC-A7 A (BR-TD-24) |
| 18 | Derived items and their attribution references | OBS FR-012; FR-020; §7a | N/A | — | — N/A: M2 relies on emitted items only (OBS §7a *Recoverability*); class `observed` is defined and tolerated (row 3) |
| 19 | Citation pins, retention, removal, derived health, the human's read, `trace:read-sponsored` | OBS FR-013 to FR-016, FR-021 | N/A | — | — N/A for U4: pins and the human's read are U5's; retention, removal, derived health and `trace:read-sponsored` are *Out* in M2. Seams: the content state's open set (`removed` later), `trace_settings` for U5, `readItems` reused by the human's read |
