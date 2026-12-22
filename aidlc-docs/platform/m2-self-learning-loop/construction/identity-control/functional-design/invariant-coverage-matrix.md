# Invariant Coverage Matrix: U3 `identity-control`

**Invariants source**: soorma-prd `references/platform/invariants.md`, at each PRD's tag. Its text is
identical at every tag this initiative reads (`aidlc-state.md`, *Extension Configuration*,
`soorma-platform-invariants` row).
**PRD compliance tables**: ID §15 @ `prd-identity-v1.1` and PF §15 @
`prd-platform-foundations-v1.4`. I1 to I11 are Addressed in both, none N/A.

| Code | PRD status | Applies to unit | Code-level risk in this unit | Implementation target | Verification target | Status |
|---|---|---|---|---|---|---|
| I1 Isolation | Addressed | Yes | A grant, a provenance read or a validity question reaching another environment; an organization-level record leaking E's grants | Every grant and provenance query keyed on E (`environmentParams`, M1); `FamilyValidity` asked for E only (BR-IC-12); the organization-level record lists the environments checked and holds no grant (BR-IC-28) | `isolation.test.ts` extended: a grant in E2 not returned by `grantProvenance` in E; a family check in E never asks for E2 | Covered |
| I2 Perimeter enforcement | Addressed | Yes | Accepting a registration because S2 sent it, with no check at S1; a ceiling decided in the SDK | S2 enforces authority, the version gate and the ceiling (BR-IC-11, 20); S1 checks the signature and the registrar independently (BR-IC-22) | Raw calls without the SDK: an agent credential, a `0.1.0` client, a family grant on *no*, each refused (TC-IC-006, 008); `internal.test.ts` (an unsigned write refused) | Covered |
| I3 Portable credential | Addressed | Yes | S1 trusting a write because it arrived on its internal network | S1 verifies the signed request; network location is never the check (BR-IC-31, M1) | `internal.test.ts`: a correctly routed but unsigned call refused | Covered |
| I4 Attribution recoverable | Addressed | **Yes, primarily** | A registration with no organization-level record; scope and actor conflated in one column | Organization-level record: scope, actor (environment, principal, credential), target, operation, environments checked (BR-IC-28); E's record (BR-IC-26); grants as M1 | A test reconstructing scope, actor and target from each record alone; the failure test (E fails after S1: the organization-level record still attributes it) | Covered |
| I5 Monotonic authority | Addressed | Yes | A family member reaching an agent's standing set, giving it approval authority; a grant reading the Admin's held set as the ceiling | `isHumanOnly` first on registration (BR-IC-07); the human ceiling is validity, never holding (BR-IC-11; ID FR-015) | TC-IC-007; a test that an Admin grants a member they do not hold | Covered |
| I6 Two faces | Addressed | Yes | A control operation on a data surface | `registerHuman` on S2 only; the internal paths are internal (BR-IC-17) | Contract rule `checkOneFace` (U1) over `control-gateway.openapi.yaml` | Covered |
| I7 Contract compatibility | Addressed | Yes | A new operation with no version; M1's clients broken | `x-soorma-since: "0.2.0"`; the per-operation gate; `0.1.0` accepted on M1's operations (BR-IC-17, 32); `UnmetCondition` grows in an open set (BR-IC-24); `EnrollmentMaterial` moved, shape unchanged (business rules, *Departures* 2) | TC-WC-002 runtime half, 006, 007; the OpenAPI diff on U3's change (additions only); M1's `compatibility.test.ts` | Covered |
| I8 Packaging rule | Addressed | Yes | A commercial capability in core: separation of duties on self-grant, identity sources, grant mappings, the audit product | Every capability U3 builds is core (ID §12: registration, the ceiling, family validity, recording); none of the commercial ones is present, enabled or not | Packaging table at Code Generation | Covered |
| I9 Mechanism, not instance | Addressed | Yes | A tenant domain hardcoded in the family table or a test outside fixtures | Families by prefix and `DomainName` syntax only (BR-IC-02, 03); `tax` and `legal` only in tests | Review; a grep at Code Generation | Covered |
| I10 Runtime-later | Addressed | Yes | Trusting S2 because of where it runs | Nothing depends on a managed runtime: S1 trusts a signature, never topology (BR-IC-22, 31) | Statement at Code Generation | Covered |
| I11 No technology selection | Addressed | N/A | — | — | — | N/A: Construction is where technology is selected |

**Packaging table (I8)**:

| Capability | PRD assignment | Repository |
|---|---|---|
| Registering a human, with enrollment material | Core: ID §12 *Records* (Human Principal, Human Authentication Material), *Operations* (O-1 to O-19, §8a), *Mechanisms* (enrollment single-use, coverage) | soorma-core |
| The `grant:human` ceiling with family validity | Core: ID §12 *Mechanisms* (the ceiling; M-3, amended at v1.1, §22) | soorma-core |
| The human-only class | Core: PF §12 (sponsorship ceiling with the human-only class); ID §12 *Contracts* (`human:manage`, `agent:delegate` human-only) | soorma-core |
| Organization-level attribution (the record) | Core: ID §12 *Records* (Organization-Level Attribution). The *Lifecycle audit* surface is commercial and is not built | soorma-core |
| Grant provenance (internal read) | Core: PF FR-025 (attribution in core); consumed by MEM FR-021 (core) | soorma-core |
