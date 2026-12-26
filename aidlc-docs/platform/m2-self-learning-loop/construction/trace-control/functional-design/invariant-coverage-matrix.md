# Invariant Coverage Matrix: U5 `trace-control`

**Invariants source**: soorma-prd `references/platform/invariants.md`, at each PRD's tag. Its text is identical
at every tag this initiative reads (`aidlc-state.md`, *Extension Configuration*, `soorma-platform-invariants`
row).
**PRD compliance tables**: OBS §15 @ `prd-observability-v1.2` (`prd.md`:2036 to :2052) and PF §15 @
`prd-platform-foundations-v1.4`. I1 to I11 are Addressed in both, none N/A.

| Code | PRD status | Applies to unit | Code-level risk in this unit | Implementation target | Verification target | Status |
|---|---|---|---|---|---|---|
| I1 Isolation | Addressed | Yes | A setting, a pin, the human's read or the *reaches* answer reaching another environment; a pin naming E2's span; a scope supplied beside the credential | Every U5 query keyed on E (`environmentParams`); the pin's foreign key to `trace_items` in its environment; S2 serves one environment; another environment's credential refused (O4); closed bodies refuse a scope (BR-TC-18, 22, 27) | TC-TC-012; TC-TC-013; `spanExists` for E2's span in E: false | Covered |
| I2 Perimeter enforcement | Addressed | Yes | Trusting a client to send a valid setting, to hold `trace:configure`, or to state an honest time | S2 enforces the closed schema, `trace:configure` and `trace:read` on raw calls (BR-TC-05, 06, 10, 14); no time taken from the request (BR-TC-03) | Raw HTTP calls, no SDK: TC-TC-007, 009, 010; an `effectiveFrom` member refused | Covered |
| I3 Portable credential | Addressed | Yes | Taking the human or the environment from the body or from where the call came from | The human and E from the verified environment credential only (P1, P5); no network-location check | A body naming another principal or environment: `unknown_field`; the record names the credential's human | Covered |
| I4 Attribution recoverable | Addressed | **Yes, primarily** | A change with no set-by; "who set each" unrecoverable for one setting; a read unattributed; a pin attributed as a principal's act | One record per change, its id the row's `set_by` (BR-TC-08); `changed` so each setting's author is its own (BR-TC-01, 11); a record per settings read and per human read (BR-TC-12, 15); none for pin or release, as #28 (BR-TC-23) | TC-TC-001 (who set each and when, from the rows alone); a capture-only change keeps sampling's author; TC-TC-005 (no record) | Covered |
| I5 Monotonic authority | Addressed | Yes | An agent configuring through a sponsor's `trace:configure`; `reachesSpan` widening the citer's set | Agent credentials refused at S2 (step 2); `trace:configure` human-only (U3); `reachesSpan` evaluates the effective set the caller computed, by containment only (BR-TC-25) | TC-TC-008; TC-TC-011 | Covered |
| I6 Two faces | Addressed | Yes | A settings or human-read operation on S5; pin or release exposed as an operation | The three operations on S2, control (BR-TC-05, 10, 13); pin, release and the predicate internal, no surface (BR-TC-19 to 26) | U1's `checkOneFace` over `control-gateway.openapi.yaml` in `check:contract`; S5's operations unchanged | Covered |
| I7 Contract compatibility | Addressed | Yes | A new operation without a version; a closed response shape breaking readers when the retention window is added; changing `Settings` and breaking span submission's readers | `x-soorma-since: "0.2.0"` on all three (DO-4's gate); the settings view open, `CaptureValue` open (BR-TC-11); `Settings` unchanged (TC-Q14 A); the agent's read and cursor byte-identical (BR-TC-15) | The OpenAPI diff on U5's change (additions only); M1's `compatibility.test.ts`; `check:contract` (open shapes); U4's read tests unedited | Covered |
| I8 Packaging rule | Addressed | Yes | A commercial capability in core | Every capability U5 builds is core (the packaging table below) | The packaging table, confirmed at Code Generation | Covered |
| I9 Mechanism, not instance | Addressed | Yes | A setting expressed over a data category or a value; a pin decided by what a span says | Capture over the structure/content line (U4's `structure.json`), sampling over the identifier (U4); the request accepts only those two forms (BR-TC-05); pins over identifiers and parent links only (BR-TC-21) | Review; the grep at Code Generation for tenant names outside tests | Covered |
| I10 Runtime-later | Addressed | Yes | Assuming a managed runtime or trusting S2 by where it runs | Nothing depends on a managed runtime; trust is the credential's (I3) | Statement at Code Generation | Covered |
| I11 No technology selection | Addressed | N/A | — | — | — | N/A: Construction is where technology is selected |

**Functional Design (RV137)**: I1 to I10 Covered, I11 N/A, Missing 0.

**Packaging table (I8)**:

| Capability | PRD assignment | Repository |
|---|---|---|
| Set the capture and sampling settings | Core: OBS §10 *Operations* (Set the capture setting, Set the sampling setting, `core`); FR-018 (Edition core) | soorma-core |
| Read this plane's settings | Core: OBS §10 (Read this plane's settings, `core`) | soorma-core |
| The human's trace read | Core: OBS §10 (Read traces — a human, `core`); FR-016 | soorma-core |
| Citation pins, release, the kept rule | Core: OBS §10 (*Internal — pin, release*, `core`); FR-013 | soorma-core |
| The *reaches* answer | Core: OBS FR-022 (Edition core) | soorma-core |
| Attribution of the three operations | Core: PF FR-025 | soorma-core |
