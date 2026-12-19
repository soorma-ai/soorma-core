# Invariant Coverage Matrix: U1 `wire-contract`

**Invariants source**: soorma-prd `references/platform/invariants.md`, at each PRD's tag. Its text is
identical at `prd-platform-foundations-v1.4`, `prd-identity-v1.1`, `prd-observability-v1.0`,
`prd-memory-v1.1` and `prd-eval-v1.0` (205 lines), as recorded at Requirements Analysis.
**PRD compliance tables**: PF §15 @ `prd-platform-foundations-v1.4` (U1's requirements are PF's).
I1 to I11 are Addressed there.

| Code | PRD status | Applies to unit | Code-level risk in this unit | Implementation target | Verification target | Status |
|---|---|---|---|---|---|---|
| I1 Isolation | Addressed | Yes, as conventions | A shared primitive letting a caller name an environment | `SpanReferenceInput` without environment (BR-WC2-30); cursors bound to the environment (BR-WC2-32); no caller-supplied scope member anywhere | Fixtures; per face unit, the cross-environment tests | **Implemented** |
| I2 Perimeter enforcement | Addressed | Yes | A rule stated only for the SDK | Every rule is in the contract the server enforces; the check order (`business-logic-model.md` §2) is server-side | Per face unit, raw-call tests (M2-FR-39) | **Implemented** |
| I3 Portable credential | Addressed | Yes | A convention keying on network origin | None introduced: identity remains the presented credential (`credentials.md` unchanged; S5 uses `agentCredential`) | Contract review; U4's tests | **Implemented** |
| I4 Attribution recoverable | Addressed | N/A for this unit | — | — | — | N/A: U1 writes no governed record; each face unit attributes its operations |
| I5 Monotonic authority | Addressed | N/A for this unit | — | — | — | N/A: U1 computes no authority; the draft's stamped fields stay platform-set (BR-WC2-12) |
| I6 Two faces | Addressed | Yes, as surfaces | A surface serving both faces | Separate documents: S5 data (`plane-gateway`), S2 control (`control-gateway`); U1 has no face; NFR-WC2-09 (as amended, CG-WC-A5 A): `checkOneFace` in `contract/scripts/checks/rules.ts`, per-face allowlists (RV27-Q1 A) | Contract rule `checkOneFace` over every surface document; QA TC-WC-014 (`plane-gateway.test.ts`) | **Implemented** |
| I7 Contract compatibility | Addressed | **Yes, primarily** | An M2 change with no version or compatibility test | `0.2.0`; the accepted set; `x-soorma-since`; `CHANGELOG.md`; `fixtures/0.1.0/` kept; the OpenAPI diff (BR-WC2-01 to 09); NFR-WC2-01 to 05: `contract/scripts/checks/diff.ts`, run by `check:contract`, with `ci.yml` fetching the tags; NFR-WC2-06: U1's three schema proofs; NFR-WC2-07: `checkSince`; NFR-WC2-08: carried to U3 (DO-4) | QA TC-WC-009 to 013 (`diff.test.ts`); TC-WC-001, 002 (contract half), 008, 023 (`versions.test.ts`); M1's `compatibility.test.ts`, unchanged; TC-WC-002 runtime half, 006, 007 with U3 | **Implemented** |
| I8 Packaging rule | Addressed | Yes | A commercial capability's shape in core's contract | Only core assignments' operations and records; nothing of the commercial audit product or any *Out* item (BR-WC2-37) | Packaging table at Code Generation | **Implemented** |
| I9 Mechanism, not instance | Addressed | Yes | A tenant schema or name hardcoded | None: `DomainName` is a syntax, not a list; examples (`tax`) live only in fixtures | Review | **Implemented** |
| I10 Runtime-later | Addressed | N/A for this unit | — | — | — | N/A: nothing in U1 depends on a managed runtime |
| I11 No technology selection | Addressed | N/A | — | — | — | N/A: Construction is where technology is selected |

**Code Generation (G4, 2026-12-19)**: the applicable rows (I1, I2, I3, I6, I7, I8, I9) are
`Implemented`, as the invariants extension directs at Code Generation; Build and Test verifies
them. U1's tests for each are green in CI runs 50470943545 (G1), 50522178289 (G2) and
50527592711 (G3). I4, I5, I10 and I11 stay N/A.

### NFR-WC2-01 to 09 as I6 and I7 targets (added at Code Generation)

| NFR | Invariant | Implementation target | Verification target | Group |
|---|---|---|---|---|
| NFR-WC2-01 The diff is an in-repo check | I7 | `contract/scripts/checks/diff.ts`, run by `check:contract` (`scripts/checks/run.ts`); baseline `contract-v0.1.0+core.2` | `diff.test.ts` (TC-WC-009); CI's build log: "OpenAPI diff: baseline contract-v0.1.0+core.2, 29 difference(s)." | G3 |
| NFR-WC2-02 What it detects | I7 | `diff.ts` `RULES`, each citing its `versioning.md` row (CG-WC-A13 A); `pattern` and lengths (CG-WC-A15 A) | `diff.test.ts`: one test per class (TC-WC-009), unclassified (TC-WC-011), the row map | G3 |
| NFR-WC2-03 Every difference recorded | I7 | `diff.ts` `recordFindings`; `CHANGELOG.md` *Diff classifications* and U1's 29 `- diff` lines | `diff.test.ts` (TC-WC-009, 010, 011; stale lines, CG-WC-A14 A) | G3 |
| NFR-WC2-04 The baseline must be present | I7 | `diff.ts` `resolveBaseline`, two tag forms; `ci.yml` build job `fetch-depth: 0` | `diff.test.ts` (TC-WC-012; G3-6; G3-7 reads `ci.yml`) | G3 |
| NFR-WC2-05 Released fixtures are frozen | I7 | `diff.ts` `fixtureFindings` | `diff.test.ts` (TC-WC-013: an edited, an added and a removed released fixture fail) | G3 |
| NFR-WC2-06 `0.2.0` compatible with `0.1.0` clients | I7 | U1's three proofs: the fixture check over `fixtures/0.1.0/`; no breaking difference, each recorded `compatible` (CG-WC-A11 A); M1's operations `x-soorma-since` `0.1.0` | `compatibility.test.ts` (M1's, unchanged); `diff.test.ts` on the real contract; `versions.test.ts` (TC-WC-002, contract half). Each face unit and U9's end-to-end: carried | G1, G3 |
| NFR-WC2-07 `x-soorma-since` on every operation | I7 | Every operation's marker; `rules.ts` `checkSince` | `versions.test.ts` (TC-WC-008, 023) | G1 |
| NFR-WC2-08 The per-operation version gate | I7 | Not U1's: carried to U3 as DO-4 (WC-NFR-Q4 A; CG-WC-A4 A) | U3's tests; TC-WC-002 runtime half, 006, 007 | U3 |
| NFR-WC2-09 One face per document | I6 | `rules.ts` `checkOneFace`, per-face allowlists (CG-WC-A5 A, RV27-Q1 A) | `plane-gateway.test.ts` (TC-WC-014) | G1, G2.0 |

**Invariant findings**: none.
