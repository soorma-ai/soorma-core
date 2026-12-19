# Tech Stack Decisions: U1 `wire-contract` (M2)

**Unit**: U1 `wire-contract` (for #61). **Scope**: what M2's U1 adds to the workspace toolchain that
M1's U1 chose (m1-walking-skeleton `construction/wire-contract/nfr-requirements/tech-stack-decisions.md`,
T-01 to T-14). Every M1 decision stands unchanged.

| ID | Area | Choice | Kind | Rationale | Serves |
|---|---|---|---|---|---|
| T2-01 | OpenAPI diff | **In-house check**, `contract/scripts/checks/diff.ts`, in the existing contract-check framework (`run.ts`), TypeScript, using **`yaml`** (T-06, already a development dependency) to parse the documents and **git** (`git show {tag}:{path}`) to read the baseline | Development, CI | No new package or action (prove value first). It reads `versioning.md`'s own classification and reports in `CHANGELOG.md`'s own form | WC-NFR-Q1 A; NFR-WC2-01 to 05 |
| T2-02 | Diff tests | **Vitest** (T-09), in `contract/test/`, over small pairs of fixture documents | Development | The suite already runs every contract test | NFR-WC2-02 to 05 |
| T2-03 | Contract rules | **`contract/scripts/checks/rules.ts`** (T-08), extended with NFR-WC2-07, 09, 10, 11 | Development | Where M1's contract rules live | NFR-WC2-07 to 11 |

**Considered and not chosen**:
- **oasdiff**, a Go binary, through its GitHub Action pinned by SHA: broader detection, but a new
  CI tool. **The npm package named `oasdiff` is `0.0.1-security`, a placeholder: never install
  it.**
- **`openapi-diff`** on npm: 0.24.1, Apache-2.0, 9 dependencies, last modified 2025-08-06. Its
  OpenAPI 3.1 support is unverified.
- **`@useoptic/optic`** on npm: 1.0.9, MIT, 66 dependencies, last modified 2025-08-10.

Each could later replace T2-01 behind the same `check:contract` entry point, with no contract
change, if T2-01's minimal scope proves too narrow. That would be a new dependency, and so a
question for the human.

**Versions**: no new version is pinned. `yaml` 2.9.1, `vitest` 5.0.5 and `typescript` 6.0.3 are as
in the lockfile at `1bfb21d`.
