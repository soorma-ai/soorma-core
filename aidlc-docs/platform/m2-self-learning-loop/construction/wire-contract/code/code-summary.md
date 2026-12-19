# Code Summary: U1 `wire-contract`

**Unit**: U1 `wire-contract` (soorma-core#61). A contract unit, with no face: the wire contract's
cross-surface parts at `0.2.0` (BR-WC2-37). It adds no operation, no record schema, and no runtime
behaviour.
**Built against**: PF @ `prd-platform-foundations-v1.4`
**Design**: Functional Design, NFR Requirements and QA enrichment, merged in soorma-core PR 71
(`17f2c19`)
**Plan**: `construction/working/wire-contract-code-generation-plan.md` (git-ignored), groups G1 to
G4. Decisions: CG-WC-A1 to A15, RV25 to RV33.

Application code is in the repository root, never under `aidlc-docs/`.

## Groups

Each group is a records commit followed by its code commit, pushed together. CI ran once on the
code commit. The SHAs and run IDs below are copied from `git log origin/main..dev` and
`gh run list --branch dev`. The test totals are from each run's build log.

| Group | Records commit | Code commit | CI run (push) | Tests in CI |
|---|---|---|---|---|
| G1: versions and the new surface document | `cff9184d3c58585e67c20375fca79ef097cafe2b` | `8bd4dc3ddb14ce05e73e0ddcaa5b2ef5eba4e626` | 50470943545, success | 1737 passed, 32 skipped; e2e 27 passed, 1 skipped |
| G2: errors, the check order, the shared primitives, the conventions | `dea2ab7dcd223e5853e7471bc451514ad141a27a` | `7cb245dd1de02ec784aca6e02870416573812d6c` | 50522178289, success | 1806 passed, 32 skipped; e2e 27 passed, 1 skipped |
| G3: the OpenAPI diff, frozen fixtures, CI's tags | `4c0fcc10bd1c8996aed5d10de8ec23d47050516a` | `0ac0d188a5cf5549ac7c1489fcf4fd6ee3399532` | 50527592711, success | 1862 passed, 32 skipped; e2e 27 passed, 1 skipped |
| G4: these records, then the code PR | this commit | — | — | — |

**Gates.** Every group passed the plan's §4 shared gate, every step in the foreground with its exit
code recorded:
- frozen install with the lockfile unchanged
- `check:deps`, `check:workflows`, `build`, `lint`, `format:check`, `check:code`, `check:secrets`,
  `check:breached`, `check:generated`, `check:contract`
- `pnpm test` against `pnpm db:test`

G1 and G2 change files every image ships, so their gates also ran CI's image job steps locally
with Docker (CG-WC-A3 A):
- image builds for S1 to S4, with the image secret scans and checks
- `stack:smoke`, `stack:outage` and `test:e2e`

Under RV26-Q1 A, M1's backup-and-restore proof (TC-AR-059) timed out locally at 30000 ms. CI's
image job gates it, and it passed in each run above. G3's gate is the shared list. CI's image job
ran for G3 as well, because the change reaches outside `aidlc-docs/`.

**Stops for the user**:
- before G1: CG-WC-A5 (the one-face rule against M1's `control-gateway`) and CG-WC-A6 (which
  README carries the version)
- between G1 and G2: RV27-Q1 (`checkOneFace` as per-face allowlists)
- before G2: CG-WC-A7 (`sides.ts`) and CG-WC-A8 (the `Problem` members)
- building G2: CG-WC-A9 (M1's 7-member count)
- at G2's gate: CG-WC-A10 (M1's `PROBLEM_TABLE`)
- before G3: G3-1 to G3-8 (RV31) and CG-WC-A11 to A15 (RV32)
- after each group: the planned review (RV22-Q1 A); G3's details were accepted as built under
  RV33-Q1 A

## Where the Rules Are

| Rule | Where |
|---|---|
| The version, the accepted set `{0.1.0, 0.2.0}`, the per-operation minimum and its refusal, the server's version on every response (BR-WC2-01 to 06) | `contract/conventions/versioning.md`; both READMEs; `info.version` in every OpenAPI document |
| `x-soorma-since` on every operation (NFR-WC2-07) | Every operation in the four M1 surface documents (`0.1.0`); `contract/scripts/checks/rules.ts` `checkSince` |
| One face per document (NFR-WC2-09, CG-WC-A5 A, RV27-Q1 A) | `rules.ts` `checkOneFace`: per-face allowlists. A data face (`data-gateway`, `event-ingest`, `plane-gateway`) allows only `agentCredential`; a control face (`org-gateway`, `control-gateway`) allows only `environmentCredential` and `signIn`. An unclassified scheme or document is a finding |
| S5's surface (BR-WC2-10) | `contract/plane-gateway.openapi.yaml`: empty `paths`, `agentCredential` only; `validator.ts` `SURFACES`, `generate-types.ts`, `package.json` `exports` |
| The five codes and check-order step 11 (BR-WC2-16 to 22) | `contract/conventions/errors.md`; `ProblemCode` in `conventions/components.openapi.yaml`; `packages/service-kit/src/http/problems.ts` `PROBLEM_TABLE` (CG-WC-A10 A) |
| The shared primitives (BR-WC2-18, 27 to 33) | `components.openapi.yaml`: `UnmetCondition` (an open string, CG-WC-A1 A), `DomainName`, `TraceIdentifier`, `SpanIdentifier`, `SpanReferenceInput`, `SpanReference`, `Cursor`, `NextCursor`; sides in `scripts/checks/sides.ts` (CG-WC-A7 A) |
| `Problem.supportedSpanContractVersions`, `supportedVersions`' description (BR-WC2-03, 25; CG-WC-A8 A) | `components.openapi.yaml` `Problem` |
| The S5 draft rule (NFR-WC2-10, RV28-Q1 A) and the family fit (NFR-WC2-11) | `rules.ts` `checkS5Draft` (its exemption list is empty in U1; U4 adds span submission's, DO-5), `checkFamilyFits` |
| Spans, paths, lists, closed bodies, pre-release statements (BR-WC2-12 to 15, 23 to 26, 31 to 36) | `conventions/spans.md` (new), `conventions/README.md`, `envelope.md`, `identifiers.md`, `pre-release.md` |
| The OpenAPI diff (NFR-WC2-01 to 05) | `contract/scripts/checks/diff.ts`, run by `check:contract` through `scripts/checks/run.ts`. The baseline is the highest `contract-v*` tag reachable from `HEAD`. Two tag forms are accepted. The rules cite `versioning.md` rows. `- diff` lines are read under headings later than the baseline. Released fixtures are frozen |
| CI's tags (NFR-WC2-04) | `.github/workflows/ci.yml`: the build job's checkout `fetch-depth: 0` |

## The OpenAPI Diff on the Real Contract

The baseline is `contract-v0.1.0+core.2`, with 29 differences. Run 50527592711's build log reads
"OpenAPI diff: baseline contract-v0.1.0+core.2, 29 difference(s)." Each difference is recorded
`compatible` in `contract/CHANGELOG.md` under `### Added by M2 U1 wire-contract`. None is breaking
(NFR-WC2-06, CG-WC-A11 A).

| Difference | Count | The diff's class | Recorded, citing |
|---|---|---|---|
| `plane-gateway.openapi.yaml` added | 1 | compatible | `versioning.md` row 1 |
| `Problem.supportedSpanContractVersions` added | 1 | compatible | row 1 |
| `ProblemCode`'s open enumeration widened | 1 | compatible | row 2 |
| `x-soorma-since` added on M1's operations | 15 | unclassified | *The version each operation was added in* (CG-WC-A12 A) |
| Definitions (8) and a parameter (1) added | 9 | unclassified | row 1 |
| `ProblemFieldError.reason`: `$ref` removed, `anyOf` added | 2 | unclassified | row 2 |

**A clone without the `contract-v*` tags now fails** `check:contract` and `pnpm test`
(NFR-WC2-04: the diff never skips). Fetch the tags (`git fetch --tags`) or clone in full. CI's
build job fetches them.

## Files

Created and modified files are in the commits above (`git diff --stat 17f2c19 0ac0d18`). In
summary:
- **New**: `contract/plane-gateway.openapi.yaml`, `contract/generated/plane-gateway.ts`,
  `contract/conventions/spans.md`, `contract/fixtures/0.2.0/problem/valid/` (6),
  `contract/scripts/checks/diff.ts`
- **New tests**: `contract/test/` `versions`, `plane-gateway`, `primitives`, `errors-m2`,
  `conventions-m2`, `rules-m2`, `diff`
- **Modified**: the five existing OpenAPI documents, the conventions, `CHANGELOG.md`, both
  READMEs, `generated/*.ts` (regenerated), `package.json` (`exports`), `scripts/validator.ts`,
  `scripts/generate-types.ts`, `scripts/checks/rules.ts`, `run.ts`, `sides.ts`, `ci.yml`, and
  M1's `problems.ts` and two M1 tests (below)

There is no new dependency (NFR-WC2-15). The diff uses `yaml` and git, which the repository
already has.

## Changes to Earlier Units' Code, Tests and CI (M1's)

Every change to an M1 test, to M1's runtime code, and to CI since `17f2c19`, with its class and the
decision that allowed it. Every other M1 test and all other runtime code are unchanged. M1's contract
scripts (`validator.ts`, `generate-types.ts`, `scripts/checks/rules.ts`, `run.ts`, `sides.ts`)
gained what the plan's G1 to G3 file tables state.

### `contract/test/conventions.test.ts`: C3-1, C3-2, C3-3

**Class 3, approved before they were made** (CG-WC-A2 A). The after-values are the approved
design's text (BR-WC2-01, 17).

```diff
-    expect(readme).toContain('Contract version: `0.1.0` · Status: pre-release');
+    expect(readme).toContain('Contract version: `0.2.0` · Status: pre-release');
-  it('states the ten-step check order, stamped fields first and the envelope size last', () => {
+  it('states the eleven-step check order, stamped fields first and the envelope size after authority', () => {
-    for (let step = 1; step <= 10; step++) expect(order).toContain(`${step}. `);
+    for (let step = 1; step <= 11; step++) expect(order).toContain(`${step}. `);
-    expect(order).toContain('The size of the envelope to be stamped, last');
+    expect(order).toContain('The size of the envelope to be stamped, after authority');
+    expect(order).toContain('11. Operation rules');
-    expect(versioning).toContain('The accepted set in this version is `{0.1.0}`');
+    expect(versioning).toContain('The accepted set in this version is `{0.1.0, 0.2.0}`');
```

### `contract/test/generation.test.ts:119`: C1-1

**Class 1** (CG-WC-A9 A): CG-WC-A8 A adds one optional `Problem` member. The next line, which
checks that every member is optional, is unchanged.

```diff
-    expect(members.length).toBe(7);
+    expect(members.length).toBe(8);
```

### `packages/service-kit/src/http/problems.ts`

**A foreseen change to M1 code, data only** (CG-WC-A10 A). M1's BR-PE-01
(`packages/perimeter/test/problems.test.ts`, unchanged) holds the table equal to `errors.md`. It
was red at G2's gate, then green. No server emits these codes until the face units do.

```diff
+  | 'citation_refused'
+  | 'record_rule_violated'
+  | 'condition_not_met'
+  | 'name_taken'
+  | 'not_settled'
+  citation_refused: { status: 400, title: 'Citation refused' },
+  record_rule_violated: { status: 400, title: 'Record rule violated' },
+  condition_not_met: { status: 409, title: 'Condition not met' },
+  name_taken: { status: 409, title: 'Name taken' },
+  not_settled: { status: 409, title: 'Not settled' },
```

### `.github/workflows/ci.yml`

The build job's checkout fetches every tag the diff needs (NFR-WC2-04). One checkout option is
added, with its comment; the `changes` job already used `fetch-depth: 0`.

```diff
           persist-credentials: false
+          # The OpenAPI diff needs its baseline: every contract-v* tag (NFR-WC2-04).
+          fetch-depth: 0
```

## Test Cases (QA traceability)

No TC is renumbered.

| TC | Automated in | Group | Left for a later unit |
|---|---|---|---|
| TC-WC-001 | `contract/test/versions.test.ts` | G1 | — |
| TC-WC-002 | `versions.test.ts` (the contract half) | G1 | The runtime half: U3 (DO-4) |
| TC-WC-003 | A reviewer's read of `CHANGELOG.md`'s `## 0.2.0` (its rows, G1 and G2). Its `- diff` lines are enforced by `check:contract` and by `diff.test.ts` on the real contract (every difference recorded, with its class) | G1 to G3 | — |
| TC-WC-004 | `plane-gateway.test.ts` | G1 | — |
| TC-WC-005 | `conventions-m2.test.ts` | G2 | — |
| TC-WC-006, 007 | — | — | U3: the server's version gate (DO-4; CG-WC-A4 A) |
| TC-WC-008 | `versions.test.ts` | G1 | — |
| TC-WC-009 to 013 | `diff.test.ts` (small document pairs, and a temporary git repository) | G3 | — |
| TC-WC-014 | `plane-gateway.test.ts` | G1, G2.0 | — |
| TC-WC-015, 016, 019, 020, 021 | `primitives.test.ts` | G2 | — |
| TC-WC-017, 018 | `errors-m2.test.ts` | G2 | — |
| TC-WC-022 | `rules-m2.test.ts` (on a fixture document) | G2 | On real S5 operations: U4 |
| TC-WC-023 | `versions.test.ts` | G1 | — |

## L1 and Invariant Coverage

- `functional-design/l1-coverage-matrix.md`: rows 4, 5 and 8 are `Verified`. Rows 1, 2, 3, 6 and
  7 are `Implemented`: U1's part is green in CI, and the rest of each row's verification target
  belongs to a named later unit. Row 9 is N/A.
- `functional-design/invariant-coverage-matrix.md`: the applicable rows are `Implemented`
  (the invariants extension: "Code Generation: implement and mark rows `Implemented`"; Build and
  Test verifies). NFR-WC2-01 to 09 are added as I6's and I7's targets.

## Security Compliance

| Rule | Status | Evidence |
|---|---|---|
| SECURITY-01 to 04, 06, 07, 12, 14 | N/A | No store, intermediary, deployed component, HTML, IAM or network configuration, or authentication in U1 |
| SECURITY-05 | Compliant | Every new request-side string is bounded and patterned (`DomainName`, `TraceIdentifier`, `SpanIdentifier`, `Cursor`; NFR-WC2-12), and `SpanReferenceInput` is closed. TC-WC-015, 016, 019 to 021 |
| SECURITY-08 | Compliant | Step 11 after authorization in the check order (BR-WC2-17; TC-WC-018) |
| SECURITY-09 | Compliant | `citation_refused` does not tell absent from unreadable (BR-WC2-19); generic errors |
| SECURITY-10 | Compliant; the SBOM clause *(hosted)* is N/A for the milestone, carried | No new dependency; frozen install and lockfile unchanged at every gate; CI's pinned actions unchanged |
| SECURITY-11 | Compliant | The diff guards the contract against an unrecorded or breaking change |
| SECURITY-13 | Compliant | Every contract change is recorded and checked (`CHANGELOG.md` and the diff, NFR-WC2-03); released fixtures are frozen (NFR-WC2-05) |
| SECURITY-15 | Compliant | The diff fails closed: an unclassified difference, a stale line, an unaccepted tag form or a missing baseline fails (NFR-WC2-03, 04; TC-WC-011, 012) |

## Invariant Compliance

| Code | Status |
|---|---|
| I1 Isolation | Compliant: `SpanReferenceInput` carries no environment (TC-WC-021); per face unit, the cross-environment tests |
| I2 Perimeter enforcement | Compliant: every rule is in the contract the server enforces |
| I3 Portable credential | Compliant: no convention keys on network origin |
| I4, I5, I10 | N/A for this unit |
| I6 Two faces | Compliant: `checkOneFace` over every surface document (NFR-WC2-09; TC-WC-014) |
| I7 Contract compatibility | Compliant: `0.2.0`, the accepted set, `x-soorma-since`, the diff, frozen released fixtures (NFR-WC2-01 to 07; TC-WC-001, 002, 008 to 013, 023) |
| I8 Packaging rule | Compliant: only core assignments' cross-surface parts; `contract/` stays Apache 2.0 with SPDX headers |
| I9 Mechanism, not instance | Compliant: `DomainName` is a syntax, not a list; examples only in fixtures |
| I11 | N/A: Construction is where technology is selected |

No blocking security or invariant finding.
