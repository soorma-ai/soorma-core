# Invariant Coverage Matrix: U6 `memory-control`

**Invariants source**: soorma-prd `references/platform/invariants.md`, at each PRD's tag. Its text is identical
at `prd-memory-v1.1`, `prd-identity-v1.1`, `prd-platform-foundations-v1.4`, `prd-eval-v1.0` and
`prd-observability-v1.2` (re-checked 2026-12-29T20:36:18Z; `aidlc-state.md`, *Extension Configuration*).
**PRD compliance tables**: MEM §15 @ `prd-memory-v1.1`, ID §15 @ `prd-identity-v1.1`, PF §15 @
`prd-platform-foundations-v1.4`. I1 to I11 are Addressed in each, none N/A.

| Code | PRD status | Applies to unit | Code-level risk in this unit | Implementation target | Verification target | Status |
|---|---|---|---|---|---|---|
| I1 Isolation | Addressed | Yes | A domain, candidacy, record, citation, approval record or pin read or written outside E; a candidacy id from E2 acting in E; the validity query answering for another environment's D | Every statement keys on the triple (`environmentParams`): `knowledge_domains`, `memory_records`, `memory_citations`, `memory_candidacies`, `approval_records`, `trace_pins` (through U5), the spans `renderSpans` reads (BR-MC-12b); S2 serves one environment; O4; the seam invoked per environment (BR-MC-24, 44) | TC-MC-015, **per access path**: register, read domains, list, review, approve, reject, history, the validity query; an E2 candidacy id answers `forbidden`; a span recorded only in E2 is not rendered in E | Covered |
| I2 Perimeter enforcement | Addressed | Yes | Trusting a client to name a valid tier, to hold `memory:approve:{D}`, or to bound a reason | S2 enforces closed schemas, the tier enum and the reason bound (BR-MC-15), and the authority (BR-MC-17); nothing is decided in the SDK | Raw HTTP, no SDK: a body with an extra member, an invalid tier, an oversize reason, an unheld D | Covered |
| I3 Portable credential | Addressed | Yes | Taking the approver or the environment from the body or the network | The human and E from the verified environment credential only; no network-location input | A body naming another principal or environment: refused | Covered |
| I4 Attribution recoverable | Addressed | **Yes, primarily** | An approval with no captured grant provenance; a proposer's origin and chain unrecoverable at review; an unsettled act unrecorded; a read unattributed | Approval records with grant provenance captured at the act (BR-MC-19, 31; GAP-MC-001's interim list); the proposal's attribution reference on the candidacy, read at review (MC-Q4 A); one attribution record per operation, an unsettled act included (BR-MC-23, 45); none for internal paths (BR-MC-46) | From the approval record alone: approver, outcome, D, every authorizing grant with grantor, time and self-grant; the proposer's origin and chain at zero hops and across a multi-hop chain (from the proposal's attribution record) | Covered |
| I5 Monotonic authority | Addressed | Yes | An agent approving; a routing seam granting what core denied; authority checked at review time, not at the act | `memory:approve:{D}` human-only (PF §8b; U3's list); S2 refuses agent credentials; `evaluateHuman` inside the act's transaction (O3); the seam called only after authority, able to withhold, never to grant (BR-MC-17, 20, 24) | TC-MC-008, 009; a revocation before the act; a seam answering the other direction is not settled | Covered |
| I6 Two faces | Addressed | Yes | A Memory control operation on S5, or a data-face operation on S2 | The seven operations on S2, control; `insertAgentRecord` and `openCandidacy` have no surface (U7 calls them from S5) | U1's `checkOneFace` over `control-gateway.openapi.yaml`; S5 unchanged by U6 | Covered |
| I7 Contract compatibility | Addressed | Yes | New operations without a version; closed enums breaking readers when a value is added (deprecated, withdrawn) | `x-soorma-since` on each new operation; every enumerated value open to readers (domain-entities §2); `ApprovalHistoryEntry` wraps `ApprovalRecord` so the record's type is unchanged by GAP-MC-002 | The contract checks (`check:contract`) at Code Generation | Covered |
| I8 Packaging rule | Addressed | Yes | Multi-actor routing, quorum or separation of duties in core; a disabled routing stub; a configuration selector | Core builds the seam's interface and the single-actor default only; no configuration selection (PI-Q1 B; BR-MC-36 to 38) | The packaging table below, confirmed at Code Generation | Covered |
| I9 Mechanism, not instance | Addressed | Yes | Interpreting record content or a reject reason; the seam receiving content | Content and reason opaque, never interpreted (FR-032); the seam receives references and platform facts only (BR-MC-20) | Review; a test that the settle input carries no content | Covered |
| I10 Runtime-later | Addressed | Yes | Trusting S2 or the seam by where it runs | Trust is the credential's (I3); the seam claims no code identity | Statement at Code Generation | Covered |
| I11 No technology selection | Addressed | N/A | — | — | — | N/A: Construction is where technology is selected |

**Functional Design (RV176)**: I1 to I10 Covered, I11 N/A, Missing 0.

**Packaging table (I8)**:

| Capability | PRD assignment | Repository |
|---|---|---|
| Register and read knowledge domains | Core: MEM §10 *Operations* (Register, Read domains: core); FR-015 | soorma-core |
| The grant-validity query | Core: MEM FR-026; §8a *Validate* | soorma-core |
| List and review candidates | Core: MEM §10 (List, Review: core); FR-017 | soorma-core |
| Approve and reject, with approval records and grant provenance | Core: MEM §10 (core); FR-018, FR-021 | soorma-core |
| The promotion-approval seam's interface and the single-actor default | Core, the interface open: MEM §12 (*Added to core in the open*: yes); FR-030 | soorma-core (`seams/promotion-approval`, `packages/memory`) |
| Multi-actor routing behind the seam | Commercial: MEM §12 | **Not built** |
| A domain's approval history | Core (record): MEM §10 *Read approval records*; the audit product commercial | soorma-core (the read only) |
| Attribution of every operation | Core: PF FR-025 | soorma-core |
