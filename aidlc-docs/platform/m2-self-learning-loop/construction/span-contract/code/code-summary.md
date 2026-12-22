# Code Summary: U2 `span-contract`

**Unit**: U2 `span-contract` (for #62). A shape contract with no face and no deployable: span contract
v1 in `contract/span-contract/v1/`, published with the wire contract `0.2.0` under `contract-v0.2.0`
(WP-Q1 A; the tag is the human's).
**Built against**: OBS @ `prd-observability-v1.1` (`f3bc2db`); U1 as merged at `6f591cc`
**Design**: Functional Design, NFR Requirements and QA enrichment, merged in soorma-core PR 80
(`080bb49`)
**Plan**: `construction/working/span-contract-code-generation-plan.md` (git-ignored), groups G1 to G5.
Decisions: CG-SC-A1 to A20 (RV67 to RV80); cadence RV66-Q1 A (stop after each group).

Application code is in the repository root, never under `aidlc-docs/`.

## Groups

Each group is one commit, pushed to `dev`, with its CI run on that commit. The SHAs and run IDs are
copied from `git log 080bb49..75ba3b2` and `gh run list --branch dev`.

| Group | Commit | CI run (push) |
|---|---|---|
| G1: the fit proofs and F3 | `f36a8b856976004b28bb462bb1593fe4f7c99b1f` | 50984473068, success |
| G2: the item schema with general bounds, F1, F2, F4 and the per-item fixtures | `dcfd7143e4a15c49cec85415f200f8bc86f0dd17` | 50998077840, success |
| G2.7: `boolValue` and `doubleValue` forms, the key-value list key bound, undefined OTLP members (CG-SC-A11 to A14) | `b2760b48f27897b50b75036257f730984a31ad23` | 51006057805, success |
| G3: content, `bounds.json`, the publication and floor checks | `88aceb969c0a6eb42a064aa82a4d97c3e2747606` | 51086755967, success |
| G4: the text, structure, vectors, order and protection | `75ba3b24b72578c0ffd82278d952e8634252d848` | 51104080795, success |
| G5: these records, then the code PR | this commit | — |

**Gates.** G1 to G4 each passed the plan's §4 gate, every command in the foreground with its exit code
recorded: the frozen install with `pnpm-lock.yaml` unchanged; `check:deps`, `check:workflows`, `build`,
`lint`, `format:check`, `check:code`, `check:secrets`, `check:breached`, `check:generated`,
`check:contract`; `pnpm test` against `pnpm db:test` (CG-SC-A1 A); `pnpm audit --audit-level moderate`.
At G4 the local suite was 142 files passed, 9 skipped; 1949 tests passed, 32 skipped. No image was built
locally: U2 changes no file an image copies. CI's image job ran on every group, because each change
reaches outside `aidlc-docs/`. Red gate runs were fixed as plan steps before the fix (G1.5a, G2.6a:
formatting; G4.6a: the test database's variables not exported to `pnpm test`).

**Stops for the human**: CG-SC-A8 and A9 (G1, strict Ajv and `contains`); CG-SC-A10 (G2, U1's
TC-WC-037 and the components `$ref`, F4); CG-SC-A11 to A14 (G2.7); CG-SC-A15 to A17 (G3, the floor's
figure, the checks' wiring, a content attribute with no value); CG-SC-A18 (TC-SC-013's figure);
CG-SC-A19 and A20 (G4, `structure.json`'s keys, the §Bounds table's rows); after each group, the planned
review (RV66-Q1 A).

## Files

Created and modified files are in the commits above (`git diff --stat 080bb49 75ba3b2`). In summary:
- **New**, `contract/span-contract/v1/`: `span-contract.md` (the normative text, 21 sections),
  `span-item.schema.json` (JSON Schema 2020-12 of an OTLP JSON `ExportTraceServiceRequest`),
  `bounds.json` (every bound value), `structure.json` (the structure list), `fixtures/valid/` (59),
  `fixtures/invalid/` (97), `fixtures/sampling/vectors.json` (V1 to V11), `fixtures/submission-order/` (3)
- **New**: `contract/scripts/checks/span-contract.ts` (the fixture judge with the content budget, the
  publication check with its table half, the floor check, the vectors check, the order check and the
  freeze; one entry, `spanContractFindings`)
- **New tests**: `contract/test/span-contract-fit.test.ts`, `contract/test/span-contract.test.ts`
- **Modified**: `contract/CHANGELOG.md` and `contract/conventions/README.md` (BR-SC-26); U1's
  `scripts/validator.ts` (F3, and F4's `export`), `scripts/checks/sides.ts` (F1), `scripts/checks/run.ts`
  (CG-SC-A2 A wiring) and `test/checks.test.ts` (F4); M1's `REUSE.toml` (F2)

There is no new dependency (NFR-SC-20): `pnpm-lock.yaml` is unchanged at every gate, and the budget
judge does not import `@soorma/jcs` (NFR-SC-13).

## Changes to Earlier Units' Code, Tests and Configuration

Every change to a U1 or M1 file, with the design item or decision that allowed it. No other U1 or M1
file changed.

**F1** (`contract/scripts/checks/sides.ts`, U1; SC-Q11 A): one `requestSide` entry per `$defs` entry of
`span-item.schema.json`, 31 lines added, no line removed. Its red test was U1's `checks.test.ts` "the
unchanged contract passes every check", unedited.

**F2** (`REUSE.toml`, M1; SC-Q11 A): one annotation.

```diff
+[[annotations]]
+path = "contract/span-contract/v1/fixtures/**"
+precedence = "aggregate"
+SPDX-FileCopyrightText = "soorma.ai"
+SPDX-License-Identifier = "Apache-2.0"
```

**F3** (`contract/scripts/validator.ts`, U1; SC-Q12 B): each `*.schema.json` goes through the existing
`toDefsRefs` before `addSchema`. Red: `span-contract-fit.test.ts` TC-SC-023 (a schema referring to a
component failed to compile). F4 adds the `export` keyword.

```diff
-function toDefsRefs(value: unknown): unknown {
+export function toDefsRefs(value: unknown): unknown {
-      ajv.addSchema(doc.data as object);
+      ajv.addSchema(toDefsRefs(doc.data) as object);
```

**F4** (`contract/test/checks.test.ts` `compileEveryDefinition`, U1; CG-SC-A10 A): **the one change to an
earlier unit's test, a helper, with no assertion changed**. It adds the shared components document and
applies `toDefsRefs` to each `.schema.json`, as `createValidator` does. Red: TC-WC-037 failed to resolve
the span schema's `$ref` to the components; green after the change.

```diff
-/** Adds every contract schema file to `ajv`, then compiles each file and each of its `$defs`. */
+/**
+ * Adds the shared components and every contract schema file to `ajv`, as `createValidator` does
+ * (F4), then compiles each file and each of its `$defs`.
+ */
 function compileEveryDefinition(ajv: Ajv2020, c: Contract): void {
   const files = c.documents.filter((d) => d.path.endsWith('.schema.json'));
-  for (const doc of files) ajv.addSchema(doc.data as object);
+  const components = (
+    documentAt(c, 'conventions/components.openapi.yaml').data as {
+      components: { schemas: unknown };
+    }
+  ).components.schemas;
+  ajv.addSchema({ $id: COMPONENTS_ID, $defs: toDefsRefs(components) });
+  for (const doc of files) ajv.addSchema(toDefsRefs(doc.data) as object);
```

**The wiring** (`contract/scripts/checks/run.ts`, U1; CG-SC-A2 A, one entry under CG-SC-A16 C): the
import and the spread, two lines.

```diff
+import { spanContractFindings } from './span-contract.ts';
+    ...spanContractFindings(),
```

## Where the Rules Are

| Rule | Where |
|---|---|
| Kinds, platform calls, events, the continuation (BR-SC-02, 04, 06 to 08, 33; CG-SC-A3 B, A8 D) | `span-contract.md` §Kinds, §Platform calls, §Events, §Continuation; `span-item.schema.json` `$defs/Span` (the `allOf` on `attributes`; the continuation `if`/`then`/`else`), `$defs/SpanEvent` |
| Attributes by role at the pins, the caps, the empty key, the content keys and their top-level form (BR-SC-05, 11a, 11b, 19; CG-SC-A19 A) | `span-contract.md` §Attributes, §Conventions pin; the content `$defs`; `structure.json` |
| Identifiers and encodings (BR-SC-01, 03, 19; CG-SC-A11 B) | `span-contract.md` §Encodings, §Departures; the encoding `$defs` (`Fixed64`, `Int64`, `Fixed32`, `Uint32`, `Int32`, `Double`) |
| Reserved names, the class, structure and content (BR-SC-09 to 14) | `span-contract.md` §Reserved names, §Class, §Structure and content; `structure.json` |
| Bounds, the measure, the three constraints (BR-SC-16 to 18, 32, 35; NFR-SC-01 to 12; CG-SC-A15 A, A20 A) | `span-contract.md` §Bounds; `bounds.json`; the publication check (both halves) and the floor check |
| Sampling (BR-SC-20 to 22; CG-SC-A7 A) | `span-contract.md` §Sampling; `fixtures/sampling/vectors.json`; the vectors check |
| Version, window, compatibility, changelog (BR-SC-23 to 30) | `span-contract.md` §Version and window, §Compatibility, §Changelog; `CHANGELOG.md`; the freeze |
| What the SDK owes (BR-SC-34; NFR-SC-10, 14) | `span-contract.md` §Obligations |

## Test Cases (QA traceability)

No TC is renumbered. Each test is titled by its TC-SC ID. "Fixtures" means the fixture judge over a named
set in `span-contract.test.ts`, every file judged for the reason its name states.

| TC | Automated in | Group | Left for a later unit |
|---|---|---|---|
| TC-SC-001 | `span-contract.test.ts`: fixtures (well-formed items, unknown members, `entityRefs`, `Span.type`); the text tests (sections, §Version and window, §Kinds, §Departures) | G2, G2.7, G4 | — |
| TC-SC-002 | fixtures (the three events, a forwarded hop, a batch); the §Events and §Parenting text test | G2, G4 | — |
| TC-SC-003 | the §Conventions pin and §Changelog text test; the fixtures use the pinned keys | G2, G4 | — |
| TC-SC-004 | the §Version and window text test | G4 | — |
| TC-SC-005 | fixtures (`reserved-event-name`, `reserved-attribute` on span, event, link, resource, scope) | G2 | — |
| TC-SC-006 | fixtures (`missing-member`, present defaults) | G2 | — |
| TC-SC-007 | the §Version and window text test | G4 | The refusal at ingest: U4, TC-TD-008 |
| TC-SC-008 | the publication check (schema half, G3; table half, G4); the §Bounds text test; the order check | G3, G4 | U4: TC-TD-013, 014 |
| TC-SC-009 | the floor check: 16,273,652 bytes, headroom 503,564 | G3 | U4: TC-TD-017 |
| TC-SC-010 | fixtures at each count bound; the floor check's one-of-each | G2, G3 | — |
| TC-SC-011 | fixtures (continuation pairs at 1097); the §Continuation text test | G2, G4 | U4: TC-TD-016 |
| TC-SC-012 | fixtures (`member-over-bound--*`) | G2, G2.7, G3 | U4: TC-TD-005 |
| TC-SC-013 | the §Compatibility text test (nine rows; 154,255) | G4 | — |
| TC-SC-014 | the §Obligations text test | G4 | soorma-sdk's own tests |
| TC-SC-015 to 018 | fixtures | G2, G2.7, G3 | — |
| TC-SC-019 | the vectors tests (V1 to V11 against a reference computation; `SamplingThreshold`) | G4 | — |
| TC-SC-020 | the `structure.json` tests; the §Reserved names, §Class, §Attributes, §Structure and content text test | G4 | U4 stamps the names |
| TC-SC-021 | `span-contract-fit.test.ts` (U1's checks accept the caps); `checks.test.ts` unedited; the freeze on the real tree; the CHANGELOG and README tests; `check:contract` and `check:deps` at every gate | G1 to G4 | — |
| TC-SC-022 to 028 | fixtures; TC-SC-023 also `span-contract-fit.test.ts` (F3); TC-SC-025 also the cap proof | G1 to G3 | — |
| TC-SC-029 | the freeze (edit, addition, removal, `structure.json`, vectors, order fixtures, no baseline); a changed vector; an order list differing or short; the fixture judge's wrong-reason test | G2, G4 | — |
| TC-SC-030 | the publication check (schema half and table half) and the floor check failing closed | G3, G4 | — |

## L1 and Invariant Coverage

- `functional-design/l1-coverage-matrix.md`: 13 rows `Verified` (1, 3, 4, 5, 8, 9, 11a, 13, 14, 20,
  22, 23, 25); 11 rows `Implemented` (2, 6, 7, 10, 15 to 19, 21, 27), U2's part green and the rest of
  each row's target a named later unit's (U4, or soorma-sdk for row 27); 4 N/A (11b, 12, 24, 26);
  Missing 0.
- `functional-design/invariant-coverage-matrix.md`: the applicable rows (I2, I4, I7, I8, I9) are
  `Implemented`, as the invariants extension directs at Code Generation; NFR-SC-11 (publication) and
  NFR-SC-12 (the floor) join I7's targets.

## Security Compliance

| Rule | Status | Evidence |
|---|---|---|
| SECURITY-01 to 04, 06, 07, 09, 10, 12, 14 | N/A | No store, log, header, IAM policy, network, deployment, dependency, credential or alerting in U2. No new dependency; the lockfile unchanged at every gate |
| SECURITY-05 | Compliant | Every request-side string and array is bounded (U1's `checkBounds`; the publication check); the item and body bounds stated and published (`bounds.json`, §Bounds); types and ranges in the schema; TC-SC-008, 012, 016, 023, 024, 028 |
| SECURITY-08 | N/A | No endpoint; reserved names are rejected per item (TC-SC-005), applied by U4 |
| SECURITY-11 | Compliant | The contract states each rule once for ingest to enforce; the misuse cases of `business-rules.md` each have an invalid fixture |
| SECURITY-13 | Compliant | Untrusted OTLP JSON is judged against an allowlist schema; released fixtures, `structure.json`, the vectors and the order fixtures are frozen (TC-SC-029) |
| SECURITY-15 | Compliant | The freeze, the publication check, the floor check, the vectors check and the order check each fail closed (TC-SC-029, 030) |

## Invariant Compliance

| Code | Status |
|---|---|
| I2 Perimeter enforcement | Compliant: every judgement ingest makes is in the schema and `bounds.json`; the advisory rules are marked advisory |
| I4 Attribution recoverable | Compliant: the seven stamped names in §Reserved names and `structure.json` |
| I7 Contract compatibility | Compliant: span contract version `1`, the window, the nine rows, the freeze, the publication check (NFR-SC-11) and the floor check (NFR-SC-12) |
| I8 Packaging rule | Compliant: no edition-specific bound; `contract/` stays Apache-2.0, SPDX headers on every new file |
| I9 Mechanism, not instance | Compliant: `structure.json` lists keys only; the sampling rule reads an identifier |
| I1, I3, I5, I6, I10, I11 | N/A for this unit |

No blocking security or invariant finding.
