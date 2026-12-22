# Invariant Coverage Matrix: U2 `span-contract`

**Invariants source**: soorma-prd `references/platform/invariants.md`, identical at each M2 PRD tag
(recorded at Requirements Analysis). **PRD compliance table**: OBS §15 @ `prd-observability-v1.0`;
I1 to I11 are Addressed there. *(run 2)* Re-checked at OBS §15 @ `prd-observability-v1.1` (lines
1943-1944 amend I7 and I8); I1 to I11 are still Addressed. Run-2 changes are marked. U2's NFR source is OBS §7b and I7 (`unit-of-work.md`, U2).

| Code | PRD status | Applies to unit | Code-level risk in this unit | Implementation target | Verification target | Status |
|---|---|---|---|---|---|---|
| I1 Isolation | Addressed | N/A for this unit | — | — | — | N/A: U2 keys nothing on environment; `soorma.environment` is stamped by U4 from the credential, and an agent-set one is rejected (BR-SC-10), which is I2's row |
| I2 Perimeter enforcement | Addressed | Yes | A rule only the SDK honours | Every judgement ingest makes is in the schema it validates against: reserved names (BR-SC-10, 11), identifiers (BR-SC-03), required attributes (BR-SC-02), bounds (BR-SC-17; *(run 2)* the item bound BR-SC-18 and the body bound BR-SC-32, enforced at ingest whatever the client does, M2-FR-17); the sampling rule is applied at ingest by the same mapping (BR-SC-20). Rules ingest cannot check (parenting, no submission span; *(run 2)* a continuation's cross-item points, SC-FD-A19 A) are marked advisory. *(RV55)* U4 counts the item bound at ingest (SC-FD-A17 A) | Invalid fixtures, one per reason; the vectors; U4's raw-call tests | **Implemented** (Code Generation, G5.1; CI run 51104080795 on `75ba3b2`) |
| I3 Portable credential | Addressed | N/A for this unit | — | — | — | N/A: the submission's credential is U4's and U1's (`spans.md`) |
| I4 Attribution recoverable | Addressed | Yes, as names | A stamped attribute missing from the contract | The seven stamped names (BR-SC-09) | U4 stamps and records them | **Implemented** (Code Generation, G5.1; CI run 51104080795 on `75ba3b2`) |
| I5 Monotonic authority | Addressed | N/A for this unit | — | — | — | N/A: U2 computes no authority |
| I6 Two faces | Addressed | N/A for this unit | — | — | — | N/A: U2 has no face; the sampling setting's control face is U5's, its data-face carriage U4's |
| I7 Contract compatibility | Addressed | **Yes, primarily** | A span change with no version, or a silent change to a released fixture, the structure list or the sampling mapping | Span contract version and window (BR-SC-23 to 25); the seven policy rows (BR-SC-28); the protection check `checks/span-contract.ts` (BR-SC-29); the review obligation for meaning (BR-SC-30); the conventions pin (BR-SC-05, 27); *(run 2)* the bounds published per version (BR-SC-35; 1020-1022), the nine rows and the continuation statement (BR-SC-28; 954-959); *(Code Generation, G5.1)* the publication check (NFR-SC-11) and the floor check (NFR-SC-12), `checks/span-contract.ts` | `span-contract.test.ts`, red then green; the fixture test; the vectors test | **Implemented** (Code Generation, G5.1; CI run 51104080795 on `75ba3b2`) |
| I8 Packaging rule | Addressed | Yes | A numeric cap in core (OBS §12 *Enforcement Position*); a commercial shape in core's contract | No quota and no commercial surface in span contract v1. Bounds inside an item are well-formedness (SC-Q13 A). **The submission-level count is held on GAP-SC-001**, because OBS cites "no numeric cap" as I8's evidence. *(run 2)* OBS v1.1 answers it: the item and body bounds pass the splitting test and the member bounds the well-formedness test, so none is a numeric cap (§12 *Enforcement Position*, 1865-1880; §15 I8, 1944). The bounds are the same in every edition (BR-SC-16 to 18, 32) | Review: the contract states no edition-specific bound | **Implemented** (Code Generation, G5.1; CI run 51104080795 on `75ba3b2`). *(run 2)* Covered. Run 1: "Covered, except BR-SC-18: unresolved (GAP-SC-001, raised against OBS)" |
| I9 Mechanism, not instance | Addressed | Yes | Structure drawn by inspecting a value; a tenant's event schema in the contract | The structure list by name and role, never by value (BR-SC-13, 14); the destination name carried as a value, its schema never recorded (OBS §7b); the sampling rule over an identifier, never over what a span says (BR-SC-20) | `structure.json` lists keys only; review | **Implemented** (Code Generation, G5.1; CI run 51104080795 on `75ba3b2`) |
| I10 Runtime-later | Addressed | N/A for this unit | — | — | — | N/A: a managed runtime's spans fit the class as `observed` (OBS §16); nothing in U2 assumes tenant compute |
| I11 No technology selection | Addressed | N/A | — | — | — | N/A: Construction is where technology is selected (OTLP JSON, JSON Schema, OpenTelemetry's `th`) |

**Result**: Covered 4 (I2, I4, I7, I9), Covered except one held rule 1 (I8), N/A 6. Missing 0. I8's
held rule is the same point as GAP-SC-001, so it is routed, not decided (route A with D, RV37).

**Result** *(run 2)*: Covered 5 (I2, I4, I7, I8, I9), N/A 6. Missing 0. I8 is Covered: GAP-SC-001 is
answered by OBS v1.1.

**Code Generation (G5.1, 2026-12-22, RV81)**: the applicable rows (I2, I4, I7, I8, I9) are `Implemented`,
as the invariants extension directs at Code Generation; Build and Test verifies. NFR-SC-11 and NFR-SC-12
join I7's targets. N/A 6. Missing 0.
