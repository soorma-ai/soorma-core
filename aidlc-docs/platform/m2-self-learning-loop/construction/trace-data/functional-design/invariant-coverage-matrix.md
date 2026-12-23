# Invariant Coverage Matrix: U4 `trace-data`

**Invariants source**: soorma-prd `references/platform/invariants.md`, at each PRD's tag. Its text is
identical at every tag this initiative reads (`aidlc-state.md`, *Extension Configuration*,
`soorma-platform-invariants` row).
**PRD compliance tables**: OBS §15 @ `prd-observability-v1.1` and PF §15 @
`prd-platform-foundations-v1.4`. I1 to I11 are Addressed in both, none N/A.

| Code | PRD status | Applies to unit | Code-level risk in this unit | Implementation target | Verification target | Status |
|---|---|---|---|---|---|---|
| I1 Isolation | Addressed | Yes | An item, a setting, a read or the facts Eval reads reaching another environment; a trace identifier joined across environments; a scope supplied beside the credential | Every `packages/trace` query keyed on E (`environmentParams`); identity (E, trace, span) (BR-TD-20); S5 serves one environment; another environment's credential refused (O4); a supplied scope refused (BR-TD-28, 30) | TC-TD-010; TC-TD-018; the isolation test (one identifier in E and E2: two traces, nothing of E read in E2); `traceFactsForEval` in E for E2's trace: absent | Covered |
| I2 Perimeter enforcement | Addressed | Yes | Trusting the SDK to sample, to drop content, to keep members within bounds, or not to set the class | Ingest enforces the bounds, the reserved namespace, sampling by the rule and capture by the line, whatever the client sent (BR-TD-02, 05 to 09, 14, 15); the class platform-set (BR-TD-13) | Raw OTLP requests, no SDK: a flagged trace below the threshold dropped; content removed under `drop_content`; a `soorma.class` key rejected; TC-TD-005, 013, 014 | Covered |
| I3 Portable credential | Addressed | Yes | Taking the submitter or the environment from resource attributes (`service.instance.id`) or from where the call came from | Environment, logical agent and instance from the verified credential only (BR-TD-13); no network-location check | TC-TD-001's resource-claims test: stamped with the credential's instance | Covered |
| I4 Attribution recoverable | Addressed | **Yes, primarily** | A submission recorded with no attribution record, or a refused one with one; the actor not recoverable from the record alone; a stamp without its source | One record per accepted submission in the items' transaction, none on refusal or failure (BR-TD-04, 17 to 19); actor agent with registration, instance, sponsor and credential (BR-TD-18); stamps on every item (BR-TD-13); `readTraces` attributed with chain and origin (BR-TD-29) | TC-TD-001 (the actor from the row alone); TC-TD-006, 007, 008, 012 (none); `0008`'s migration test | Covered |
| I5 Monotonic authority | Addressed | Yes | A credential-only submission conferring authority over a chain; a human-only permission reaching containment; a read widened by delegation | `submitSpans` carries no envelope and grants nothing (PF §25, BR-TD-01); `isHumanOnly` before containment (BR-TD-24); P3's intersection under delegated origin, unchanged | TC-TD-011 (`memory:approve:tax`); TC-TD-009; M1's delegation tests, unchanged | Covered |
| I6 Two faces | Addressed | Yes | A control operation (setting settings, the human's read) on S5, or a data operation on S2 | S5 carries only `submitSpans` and `readTraces` from U4; settings writes and the human's read are S2's (U5) | U1's `checkOneFace` over `plane-gateway.openapi.yaml` in `check:contract` | Covered |
| I7 Contract compatibility | Addressed | Yes | Breaking M1's clients; a new operation with no version; a closed reason set breaking readers when a reason is added; bounds read from constants drifting from the published ones | `x-soorma-since: "0.2.0"` on both operations (DO-4's gate); `SpanRejectionReason`, `CaptureValue` and content state as open sets (BR-TD-07, 22, 27); the span contract version declared and checked (BR-TD-02); bounds read from `bounds.json` (BR-TD-02, 05, 09) | The OpenAPI diff on U4's change (additions only); M1's `compatibility.test.ts`; TC-TD-008; `check:contract` (open shapes) | Covered |
| I8 Packaging rule | Addressed | Yes | A commercial capability in core: hosted volume quotas, cross-environment aggregation views; or a numeric cap beyond the published bounds | Every capability U4 builds is core (the packaging table below); no quota, no aggregation; the bounds are the span contract's, not caps (OBS §12 *Enforcement Position*) | The packaging table, confirmed at Code Generation | Covered |
| I9 Mechanism, not instance | Addressed | Yes | Inspecting a value to decide content; a tenant's attribute or domain hardcoded; sampling by what a span says | The structure/content line by name and role from `structure.json` (BR-TD-15); sampling over the identifier only (BR-TD-14); no payload read; tenant names only in test fixtures | Review; a grep at Code Generation for tenant-specific names outside tests | Covered |
| I10 Runtime-later | Addressed | Yes | Assuming tenant compute or a managed runtime, or trusting S5 by where it runs | Nothing depends on a managed runtime; the class's open set admits `observed` later (BR-TD-13); trust is the credential's (I3) | Statement at Code Generation | Covered |
| I11 No technology selection | Addressed | N/A | — | — | — | N/A: Construction is where technology is selected |

**Functional Design (RV97, draft)**: I1 to I10 Covered, I11 N/A, Missing 0. GAP-TD-001 touches I4 (whose
span the record holds under a recorded identity): its rows stay Covered for what U4 designs, and the
outcome joins I4's verification when the gap is answered.

**Packaging table (I8)**:

| Capability | PRD assignment | Repository |
|---|---|---|
| Span submission and validation at ingest, with the bounds | Core: OBS §9 *Operations* (Submit spans, `core`); FR-007, FR-008 (Edition core) | soorma-core |
| Stamping, the class, sampling and capture at ingest | Core: OBS FR-002, FR-003, FR-009, FR-010 (Edition core) | soorma-core |
| Settings returned on submission; the settings' store (read) | Core: OBS FR-011; §7a *Capture Setting*, *Sampling Setting* (Edition core) | soorma-core |
| The agent's trace read | Core: OBS §9 *Operations* (Read traces — an agent, `core`); FR-017 | soorma-core |
| Eval's internal read | Core: OBS §9 (*Eval's internal read*, `core`); FR-025 | soorma-core |
| Attribution of span submission | Core: PF FR-025; PF §25 | soorma-core |
| Volume quotas at the hosted edge; cross-environment aggregation | Commercial: OBS §9 *Volume (CF-23)*; FR-023 | Not built |
