# L1 Coverage Matrix: U2 `span-contract`

**L1 source**: OBS @ `prd-observability-v1.0` (`3bba87f5e7b390fe8795ca1909fb7e8e6b56e704`), §7a (*Span
Semantics* §1 to §5, the Trace Item record, the Structure/Content Line, the Sampling Setting) and §7b,
read with `git show`, never at HEAD. The rows are the gate's (audit, 2026-12-20T08:23:12Z).
Targets are built at Code Generation, test-first.

| # | L1 requirement | Source | Status | Implementation target | Verification target |
|---|---|---|---|---|---|
| 1 | The operations that produce a span, and their kinds | §7a §1; FR-004 | Covered | `span-contract.md` §Kinds; schema `$defs/Span` kind `if`/`then` (BR-SC-02, 04) | One valid fixture per recognised kind; an unrecognised one recorded as asserted |
| 2 | No span for span submission | §7a §1; CF-16 | Covered (advisory) | `span-contract.md` §Kinds (BR-SC-06) | Review: an emitter obligation ingest cannot see |
| 3 | The decision, human override and human feedback events, on the agent-invocation span, reserved, asserted; name and time structure | §7a §1; FR-006 | Covered | `span-contract.md` §Events; `$defs/SpanEvent`; `structure.json` (BR-SC-07, 08, 14) | Valid fixture with each event; invalid `reserved-event-name` |
| 4 | Names, kinds and the conventions' attributes by role, at one pinned version; M1's names kept unless the pin names them otherwise | §7a §2; FR-026 | Covered; the pin at NFR (SC-NFR-Q4); SC-Q5 A stands (SC-FD-A1 A, RV37) | `span-contract.md` §Attributes, §Conventions pin, §Changelog (BR-SC-02, 05, 27) | Fixtures use the pinned keys; required-attribute invalid fixtures |
| 5 | The reserved namespace: seven stamped attributes; an agent-set one rejects its item | §7a §2; §7b; FR-008 | Covered | `span-contract.md` §Reserved names; `$defs/KeyValue` key `not` pattern; resource and scope (BR-SC-09, 10, 11) | Invalid `reserved-attribute` on span, event, link, resource, scope |
| 6 | The class: asserted or observed, platform-set, open values | §7a §2; §7b | Covered | `span-contract.md` §Class (BR-SC-12) | Review; U4 sets it |
| 7 | The span contract version: its own, declared per submission, v1 first, distinct; the transition window | §7a §2; §7b *Versioning*; FR-007 | Covered; the window's length at NFR (SC-NFR-Q5) | `span-contract.md` §Version and window, §Changelog; `CHANGELOG.md`; README index (BR-SC-23 to 26) | Review; U4's refusal tests |
| 8 | Parenting on the received context; links; unparseable a root; batch links | §7a §3; FR-005 | Covered (advisory) | `span-contract.md` §Parenting (BR-SC-15) | Valid fixtures: a forwarded hop, a batch |
| 9 | The sampling rule: root decides, children follow, one deterministic rule over the trace identifier in SDK and ingest, default every trace; a mapping change breaking | §7a §4; FR-009; §7a *Record: Sampling Setting* | Covered (SC-Q3 D) | `span-contract.md` §Sampling; `fixtures/sampling/vectors.json` (BR-SC-20 to 22) | Vectors V1 to V11 test; the protection check freezes them |
| 10 | Where spans go: one submission, one instance, one environment, "any number of them"; no envelope | §7a §5 | N/A for U2 (U1's `spans.md`, BR-WC2-24, 25; U4's operation), **except** "any number of them" constrains U2's schema: **Unresolved, GAP-SC-001** (raised against OBS; route A with D, RV37) | BR-SC-18 (unbuilt under option D) | Unbuilt under option D: `fixtures/invalid/over-bound--submission-count.json` |
| 11a | §7b obligations on the emitter: emit the declared shape; never set a reserved attribute; declare the version; readers tolerate unknown class values, attributes and kinds | §7b *Obligations* | Covered | `span-contract.md` §Obligations (BR-SC-10, 12, 23) | Fixtures; review |
| 11b | §7b obligations owned elsewhere (trace context on every envelope; own credential; Event-plane exposure; pin and release) | §7b *Obligations* | N/A for U2 | — | PF and M1's envelope; U4; derived traces not in M2 (C-5); U6 to U9 |
| 12 | Envelope fields carried: none added | §7b *Envelope Fields Carried* | N/A | — | No envelope change |
| 13 | Namespacing; recognised kinds; derived kinds named; an unrecognised item recorded as asserted | §7b *Namespacing*, *Recognised Kinds* | Covered | `span-contract.md` §Namespaces, §Kinds (BR-SC-02, 13) | Valid unrecognised-kind fixture |
| 14 | The compatibility policy, seven rows | §7b *Compatibility Policy* | Covered (SC-Q1 A) | `span-contract.md` §Compatibility; `checks/span-contract.ts` (BR-SC-28 to 30) | `span-contract.test.ts`, red then green |
| 15 | Recoverability: scope and actor as stamped reserved attributes | §7a *Trace Item*; I4 | Covered as names | `span-contract.md` §Reserved names (BR-SC-09) | U4 stamps and records them |

**Result**: 16 rows. Covered 13 (two advisory, two with a value set at NFR Requirements); N/A 3, of
which row 10 carries one **unresolved** point, GAP-SC-001. Missing 0.

**Gate**: the L1 rule blocks Functional Design completion while an applicable requirement is
unresolved. Row 10's point is a specification gap, so it is classified and routed, not filled in
(`prd-gap-classification.md`). Route chosen (RV37): A with D, so U2 proceeds on everything else and
row 10's point stays unbuilt until OBS answers. The gate stays held while it is unresolved.
