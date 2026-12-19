# Invariant Coverage Matrix: U1 `wire-contract`

**Invariants source**: soorma-prd `references/platform/invariants.md`, at each PRD's tag. Its text is
identical at `prd-platform-foundations-v1.4`, `prd-identity-v1.1`, `prd-observability-v1.0`,
`prd-memory-v1.1` and `prd-eval-v1.0` (205 lines), as recorded at Requirements Analysis.
**PRD compliance tables**: PF §15 @ `prd-platform-foundations-v1.4` (U1's requirements are PF's).
I1 to I11 are Addressed there.

| Code | PRD status | Applies to unit | Code-level risk in this unit | Implementation target | Verification target | Status |
|---|---|---|---|---|---|---|
| I1 Isolation | Addressed | Yes, as conventions | A shared primitive letting a caller name an environment | `SpanReferenceInput` without environment (BR-WC2-30); cursors bound to the environment (BR-WC2-32); no caller-supplied scope member anywhere | Fixtures; per face unit, the cross-environment tests | Covered |
| I2 Perimeter enforcement | Addressed | Yes | A rule stated only for the SDK | Every rule is in the contract the server enforces; the check order (`business-logic-model.md` §2) is server-side | Per face unit, raw-call tests (M2-FR-39) | Covered |
| I3 Portable credential | Addressed | Yes | A convention keying on network origin | None introduced: identity remains the presented credential (`credentials.md` unchanged; S5 uses `agentCredential`) | Contract review; U4's tests | Covered |
| I4 Attribution recoverable | Addressed | N/A for this unit | — | — | — | N/A: U1 writes no governed record; each face unit attributes its operations |
| I5 Monotonic authority | Addressed | N/A for this unit | — | — | — | N/A: U1 computes no authority; the draft's stamped fields stay platform-set (BR-WC2-12) |
| I6 Two faces | Addressed | Yes, as surfaces | A surface serving both faces | Separate documents: S5 data (`plane-gateway`), S2 control (`control-gateway`); U1 has no face | Contract lint: no operation on two documents | Covered |
| I7 Contract compatibility | Addressed | **Yes, primarily** | An M2 change with no version or compatibility test | `0.2.0`; the accepted set; `x-soorma-since`; `CHANGELOG.md`; `fixtures/0.1.0/` kept; the OpenAPI diff (BR-WC2-01 to 09) | The compatibility test and the diff in CI; a `0.1.0` client against `0.2.0` (QA TC-WC-002) | Covered |
| I8 Packaging rule | Addressed | Yes | A commercial capability's shape in core's contract | Only core assignments' operations and records; nothing of the commercial audit product or any *Out* item (BR-WC2-37) | Packaging table at Code Generation | Covered |
| I9 Mechanism, not instance | Addressed | Yes | A tenant schema or name hardcoded | None: `DomainName` is a syntax, not a list; examples (`tax`) live only in fixtures | Review | Covered |
| I10 Runtime-later | Addressed | N/A for this unit | — | — | — | N/A: nothing in U1 depends on a managed runtime |
| I11 No technology selection | Addressed | N/A | — | — | — | N/A: Construction is where technology is selected |

**Invariant findings**: none.
