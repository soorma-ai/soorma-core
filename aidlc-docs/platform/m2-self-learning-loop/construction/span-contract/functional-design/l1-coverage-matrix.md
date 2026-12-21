# L1 Coverage Matrix: U2 `span-contract`

**L1 source**: OBS @ `prd-observability-v1.0` (`3bba87f5e7b390fe8795ca1909fb7e8e6b56e704`), §7a (*Span
Semantics* §1 to §5, the Trace Item record, the Structure/Content Line, the Sampling Setting) and §7b,
read with `git show`, never at HEAD. The rows are the gate's (audit, 2026-12-20T08:23:12Z).
Targets are built at Code Generation, test-first.

**Re-run (run 2), RV54**: OBS @ `prd-observability-v1.1` (tag object `ebf58df`, commit
`f3bc2db7a8254ecefe2151bfef78a0cd69fe84d3`), read with `git show`. In run-2 rows, a bare line number is
a line of `aiprd-docs/observability/requirements/prd.md` at that tag. Re-traced: row 10, as the re-open
note scopes it; the rows whose OBS sources v1.1 amends (1, 2, 3, 5, 7, 8, 11a, 13, 14); and rows 16 to 27,
one per requirement v1.1 adds. Rows 4, 6, 9, 11b, 12 and 15 are unchanged: v1.1 does not amend their
sources. Run-2 verification targets name the run-2 test cases (`inception/test-cases/span-contract/`,
`inception/test-cases/trace-data/`). No bound value is stated here: values are U2's NFR Requirements
(SC-NFR-Q1), published with the version.

| # | L1 requirement | Source | Status | Implementation target | Verification target |
|---|---|---|---|---|---|
| 1 | The operations that produce a span, and their kinds; *(run 2)* the continuation span among them | §7a §1; FR-004; *(run 2)* 803, 318 | Covered | `span-contract.md` §Kinds; schema `$defs/Span` kind `if`/`then` (BR-SC-02, 04); *(run 2)* the continuation kind, row 16 (BR-SC-33) | One valid fixture per recognised kind; an unrecognised one recorded as asserted; *(run 2)* TC-SC-011 |
| 2 | No span for span submission; *(run 2)* an accepted submission is attributed, a refused one is not | §7a §1; CF-16; *(run 2)* 804 | Covered (advisory); *(run 2)* the attribution half N/A for U2 | `span-contract.md` §Kinds (BR-SC-06); *(run 2)* the attribution record is U4's (M2-FR-03, 04) | Review: an emitter obligation ingest cannot see; *(run 2)* U4: TC-TD-006, 007, 008, 014, 015, 018 |
| 3 | The decision, human override and human feedback events, on the agent-invocation span, reserved, asserted; name and time structure; *(run 2)* beyond its events bound, on its continuation spans; named events take places first | §7a §1; FR-006; *(run 2)* 806-810, 336 | Covered | `span-contract.md` §Events; `$defs/SpanEvent`; `structure.json` (BR-SC-07, 08, 14); *(run 2)* BR-SC-07 extended, BR-SC-33, 34 | Valid fixture with each event; invalid `reserved-event-name`; *(run 2)* TC-SC-011, TC-SC-014 |
| 4 | Names, kinds and the conventions' attributes by role, at one pinned version; M1's names kept unless the pin names them otherwise | §7a §2; FR-026 | Covered; the pin at NFR (SC-NFR-Q4); SC-Q5 A stands (SC-FD-A1 A, RV37) | `span-contract.md` §Attributes, §Conventions pin, §Changelog (BR-SC-02, 05, 27) | Fixtures use the pinned keys; required-attribute invalid fixtures |
| 5 | The reserved namespace: seven stamped attributes; an agent-set one rejects its item; *(run 2)* FR-008's closed list of malformed grounds, a member beyond its bound among them | §7a §2; §7b; FR-008; *(run 2)* 354 | Covered | `span-contract.md` §Reserved names; `$defs/KeyValue` key `not` pattern; resource and scope (BR-SC-09, 10, 11) | Invalid `reserved-attribute` on span, event, link, resource, scope |
| 6 | The class: asserted or observed, platform-set, open values | §7a §2; §7b | Covered | `span-contract.md` §Class (BR-SC-12) | Review; U4 sets it |
| 7 | The span contract version: its own, declared per submission, v1 first, distinct; the transition window; *(run 2)* each version publishes its bounds; a submission is judged under its declared version's bounds | §7a §2; §7b *Versioning*; FR-007; *(run 2)* 345, 1011, 1020-1022 | Covered; the window's length at NFR (SC-NFR-Q5) | `span-contract.md` §Version and window, §Changelog; `CHANGELOG.md`; README index (BR-SC-23 to 26); *(run 2)* §Bounds per version (BR-SC-35) | Review; U4's refusal tests; *(run 2)* TC-SC-008 step 5 |
| 8 | Parenting on the received context; links; unparseable a root; batch links; *(run 2)* a batch's links beyond the links bound, on continuation spans | §7a §3; FR-005; *(run 2)* 845, 327 | Covered (advisory) | `span-contract.md` §Parenting (BR-SC-15); *(run 2)* BR-SC-33 | Valid fixtures: a forwarded hop, a batch; *(run 2)* TC-SC-011 step 4 |
| 9 | The sampling rule: root decides, children follow, one deterministic rule over the trace identifier in SDK and ingest, default every trace; a mapping change breaking | §7a §4; FR-009; §7a *Record: Sampling Setting* | Covered (SC-Q3 D) | `span-contract.md` §Sampling; `fixtures/sampling/vectors.json` (BR-SC-20 to 22) | Vectors V1 to V11 test; the protection check freezes them |
| 10 | Where spans go: one submission, one instance, one environment, "any number of them"; no envelope; *(run 2)* "any number of them across submissions, each submission within the span contract's bounds" | §7a §5; *(run 2)* 885-891, 889-890 | *(run 2)* **Covered**: GAP-SC-001 answered by the PRD amendment (`prd-observability-v1.1`; `prd-gaps/specification-gaps.md`, Resolved — PRD amended). The operation, its credential and its body remain N/A for U2 (U1's `spans.md`, BR-WC2-24, 25; U4's operation) | *(run 2)* the item bound (BR-SC-18, row 17) and the body bound (BR-SC-32, row 19), stated in `span-contract.md` §Bounds; option D's `over-bound--submission-count` fixture is not carried forward as written, since items beyond the item bound are rejected per item "whatever their form" (971), not judged by the per-item schema; *(RV55, SC-FD-A17 A)* it is not built: U4 counts, and U2 ships `fixtures/submission-order/` | *(run 2)* TC-SC-008; U2's check over the order fixtures (BR-SC-29); U4: TC-TD-013, TC-TD-014 |
| 11a | §7b obligations on the emitter: emit the declared shape; never set a reserved attribute; declare the version; readers tolerate unknown class values, attributes and kinds; *(run 2)* every member within its bound; submit within the item bound and the body bound | §7b *Obligations*; *(run 2)* 906, 908 | Covered | `span-contract.md` §Obligations (BR-SC-10, 12, 23); *(run 2)* BR-SC-34 | Fixtures; review; *(run 2)* TC-SC-014 |
| 11b | §7b obligations owned elsewhere (trace context on every envelope; own credential; Event-plane exposure; pin and release) | §7b *Obligations* | N/A for U2 | — | PF and M1's envelope; U4; derived traces not in M2 (C-5); U6 to U9 |
| 12 | Envelope fields carried: none added | §7b *Envelope Fields Carried* | N/A | — | No envelope change |
| 13 | Namespacing; recognised kinds; derived kinds named; an unrecognised item recorded as asserted; *(run 2)* continuation among the recognised kinds | §7b *Namespacing*, *Recognised Kinds*; *(run 2)* 936-940 | Covered; *(run 2)* recognised by kind INTERNAL and the name prefix `continue ` (SC-FD-A19 A, RV55) | `span-contract.md` §Namespaces, §Kinds (BR-SC-02, 13); *(run 2)* BR-SC-33 | Valid unrecognised-kind fixture; *(run 2)* TC-SC-011 |
| 14 | The compatibility policy, seven rows; *(run 2)* nine rows: raising a bound compatible while the floor holds, lowering one breaking; the continuation part of v1, changing what it carries breaking | §7b *Compatibility Policy*; *(run 2)* 954-955, 957-959 | Covered (SC-Q1 A) | `span-contract.md` §Compatibility; `checks/span-contract.ts` (BR-SC-28 to 30); *(run 2)* BR-SC-28 revised | `span-contract.test.ts`, red then green; *(run 2)* TC-SC-013 |
| 15 | Recoverability: scope and actor as stamped reserved attributes | §7a *Trace Item*; I4 | Covered as names | `span-contract.md` §Reserved names (BR-SC-09) | U4 stamps and records them |
| 16 *(run 2)* | The continuation span: Internal, a child of the span it continues, named *continue* then its name; carries in order the contract-named events or links beyond the bound, each within its own bounds; the continued span's start, end and status; no member the contract does not require of it; otherwise an ordinary item; part of v1 | 803, 806-810, 845, 936-940, 957-959; FR-004 318, FR-005 327, FR-006 336 | Covered; *(RV55)* recognised and judged per SC-FD-A19 A (kind and name; parent, no attributes, only the named events; cross-item points advisory); its name bound the span name bound plus 9 (SC-FD-A21 A) | BR-SC-33; `span-contract.md` §Kinds, §Continuation, §Reserved names; schema `$defs/Span` continuation `if`/`then`/`else` | TC-SC-011; invalid `missing-member--continuation-parent`, `continuation-member--attribute`, `continuation-member--unnamed-event`; U4: TC-TD-016 |
| 17 *(run 2)* | The item bound: counted over every item in submission order, whatever its validity; items from the one after the bound onward rejected per item as *beyond bound*, distinct from *malformed* | 971, 975-980; FR-008 354; glossary 2080, 2085, 2086 | Covered; *(RV55)* U4 counts, U2 ships value-free order fixtures (SC-FD-A17 A); wire value `beyond_bound` named by U2, fixture reason `beyond-bound` (SC-FD-A20 A) | BR-SC-18 (run 2); `span-contract.md` §Bounds; `fixtures/submission-order/`; `business-logic-model.md` §1 | TC-SC-008; U2's check over the order fixtures (BR-SC-29); U4: TC-TD-013 |
| 18 *(run 2)* | Member bounds: every defined member, each value on its own; every repeated member's count, on the item, its events and links, and its groups; an item beyond one is malformed | 972; FR-008 354; glossary 2081, 2082 | Covered | BR-SC-16, 17 (run 2): schema `maxLength`, `maxItems`, and the `AnyValue` depth the floor requires | TC-SC-008, TC-SC-012; U4: TC-TD-005 |
| 19 *(run 2)* | The body bound: one submission's body size; beyond it refused whole, nothing recorded | 973; FR-008 354; glossary 2083 | Covered; the value at NFR | BR-SC-32; `span-contract.md` §Bounds states it and publishes it with the version; U4 enforces it first (M2-TECH-10; U1's `payload_too_large`) | TC-SC-008; U4: TC-TD-014 |
| 20 *(run 2)* | Grouping: group bounds admit any submission within the item bound | 981-983 | Covered; *(RV55)* each group array's `maxItems` at least the body bound divided by 2 (SC-FD-A18 A) | BR-SC-18 (run 2), its group clause; schema `ExportTraceServiceRequest`, `ResourceSpans`, `ScopeSpans` | TC-SC-008 step 4 and its expected outcome |
| 21 *(run 2)* | The floor: the body bound admits any single maximum-size well-formed item, counting only defined members; rests on every defined member being bounded | 984-990 | Covered; the values at NFR | BR-SC-35; BR-SC-17 (run 2) bounds every defined member, `AnyValue` depth included | TC-SC-009; U4: TC-TD-017 |
| 22 *(run 2)* | Each bound admits one of each member a kind requires or names; occurrences tenant code decides go on continuations | 991-1000 | Covered; the values at NFR | BR-SC-35; BR-SC-33 | TC-SC-010 |
| 23 *(run 2)* | Members the contract does not define carry no bound of their own; their bytes count against the body bound; a conforming SDK sends none | 1001-1003 | Covered | SC-FD-A2 B (unknown members ignored) unchanged; BR-SC-34 (the SDK sends none) | Review; TC-SC-014 |
| 24 *(run 2)* | An unparseable body is refused whole, nothing recorded; not a bound | 1004-1005; FR-008 354 | N/A for U2 | — (U4's operation; where parsing ends is TD-FD-R1, U4's) | U4: TC-TD-015 |
| 25 *(run 2)* | Evolution: raising a value compatible while the floor and Q13 hold, lowering breaking; a member a later version defines carries a bound from then; judged per declared version; each version publishes its bounds | 954-955, 1006-1011, 1020-1022, 1034 | Covered | BR-SC-28 (run 2), BR-SC-35; `business-logic-model.md` §5 | TC-SC-013; `span-contract.test.ts` |
| 26 *(run 2)* | Derived items are not submitted, so no submission bound applies to them | 1012 | N/A | — | — (U4 derives; no submission) |
| 27 *(run 2)* | What the SDK owes the bounds: shorten content values; leave out tenant attributes and unnamed events beyond a count, never a structure member or a contract-named event, counting what it leaves out; contract-named events and links on continuations; split under the item and body bounds; never retry an over-size body as it was | 972; 806-810; FR-004 318; FR-024 498 | Covered | BR-SC-34; `span-contract.md` §Obligations | TC-SC-014 |

**Result (run 1)**: 16 rows. Covered 13 (two advisory, two with a value set at NFR Requirements); N/A 3, of
which row 10 carries one **unresolved** point, GAP-SC-001. Missing 0.

**Gate (run 1)**: the L1 rule blocks Functional Design completion while an applicable requirement is
unresolved. Row 10's point is a specification gap, so it is classified and routed, not filled in
(`prd-gap-classification.md`). Route chosen (RV37): A with D, so U2 proceeds on everything else and
row 10's point stays unbuilt until OBS answers. The gate stays held while it is unresolved.

**Result (run 2, RV54)**: 28 rows. **Covered 24** (rows 2 and 8 advisory; row 2's attribution half is
U4's; rows 4, 7, 19, 21, 22 with values set at NFR Requirements); **N/A 4** (rows 11b, 12, 24, 26);
**Missing 0**. Row 10 is Covered: GAP-SC-001
is answered by OBS v1.1. Every v1.1 requirement has an implementation target and a verification target.

**Gate (run 2)**: no row is Missing or unresolved against the PRD, so no specification gap is raised. Five
points are **build-time choices** v1.1 leaves to technical design, classified technology under
`prd-gap-classification.md` (the PRD states the behaviour; it names no mechanism, I11): where the item
count is made (SC-FD-A17), how the group bounds are expressed (SC-FD-A18), how a continuation is
recognised (SC-FD-A19), the fixture reasons' names (SC-FD-A20), and a continuation's name against the
name bound (SC-FD-A21). They are raised as Functional Design questions with recommendations, and no
answer is applied. The gate does not block on them; the Functional Design gate does, until they are
answered.

**Re-confirmed (RV55, audit 2026-12-21T07:21:41Z)**: SC-FD-A17 to A21 answered A. Rows they reach: 10,
13, 16, 17, 20, and 21 and 22 (the floor and one-of-each are computed with a continuation's name bound,
SC-FD-A21 A). Each keeps an implementation target and a verification target, updated above; none is
Missing or unresolved. Result unchanged: covered 24, N/A 4, missing 0.
