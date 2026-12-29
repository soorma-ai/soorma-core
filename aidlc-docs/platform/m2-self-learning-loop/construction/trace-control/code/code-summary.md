# Code Summary: U5 `trace-control`

**Unit**: U5 `trace-control` (for #65; it builds on U4's work for #64). The control face of Observability on S2
(`services/control-gateway`):
- `setTraceSettings` (`POST /trace-settings`): a human holding `trace:configure` changes the environment's sampling
  or capture, effective from the platform's time, set by the change's attribution record;
- `readTraceSettings` (`GET /trace-settings`): the settings with who set each and when, under `trace:read` or
  `trace:configure`;
- `readTraces` (`POST /trace-reads`): the human's trace read under `trace:read`, through U4's `readItems`.

Also in this unit:
- the internal citation pins, release, the kept rule and the *reaches* answer in `packages/trace`, with no surface;
- migration `0009` (`trace_settings.changed`, `trace_pins`, S2's grants);
- S2's read permit, write deadline and `JSON.rawJSON` self-check;
- S2's monitoring, README and smoke section.

**No new deployable.**

**Built against**: OBS @ `prd-observability-v1.2` (`fbf7be3`); PF @ `prd-platform-foundations-v1.4`
(`3bba87f`); U4 as merged at `910aaaf`.
**Design**: Functional Design, NFR Requirements, Infrastructure Design and QA enrichment, merged in soorma-core
PR 90 (`223a9d5`). NFR Design skipped (TC-Q8 A).
**Plan**: `construction/working/trace-control-code-generation-plan.md` (git-ignored), groups G1 to G6:
- Part 1 decisions CG-TC-A1 to A8, all A, with RV144-Q1 A (RV144);
- cadence RV143-Q1 A: stop for review after each group;
- test-first, strict (RV123-Q1 A, carried).

Application code is in the repository root, never under `aidlc-docs/`.

## Groups

Each group is one commit on `dev`, pushed with its CI run on that commit. Each commit also carries the records of
the group before it. The SHAs are copied from `git log c960ddd..2099548`, the run IDs from `gh run list --branch dev`.

| Group | Commit | CI run (push) |
|---|---|---|
| G1: S2's three operations in the contract (`control-gateway.openapi.yaml`, `UnmetCondition`'s `settings_not_later`, `errors.md`) | `1ffecf16c2bc8b5281da26938097818d3946c824` | 52068838621, success |
| G2: migration `0009` (`trace_settings.changed`, `trace_pins`, S2's grants) | `6c41f3f9726ce311cc2271517206e88b873c833d` | 52170641994, success |
| G3: `packages/trace`'s control functions (the settings write and view, the human read, pins, the *reaches* answer) | `2e9c47eb36fc336b58af910d286ae5077c3d6ad3` | 52187936372, success |
| G4: S2's three operations, its read permit and deadline, the self-check, its image and CI step, its memory measurement | `3c8be9fb36b9be24d1c4c961d901fbf056e5ed24` | 52450954773, success |
| G5: S2's trace monitoring rules, README and smoke section | `2099548e0201c0df67bd95b92ca70c13b5429eb3` | 52464700812, success |
| G6: `e2e/trace-control.test.ts`, this summary, the matrices, G5's records; then the code PR | this commit | its gate and CI run are recorded in `aidlc-state.md` and `audit.md` |

**Gates.** Every group passed the plan's §4 gate. Every command ran in the foreground with its exit code
recorded, into `/tmp/gen-69e9931b/u5/<group>/gate-<n>/`. The gate's steps:
- the frozen install with `pnpm-lock.yaml` unchanged (in G4, two link entries in `services/control-gateway`'s
  importer, `@soorma/trace` and `@soorma/jcs`, under CG-TC-A5 A and CG-TC-E2 A);
- `check:deps`, `check:workflows`, `build`, `lint`, `format:check`, `check:code`, `check:secrets`,
  `check:breached`, `check:generated` and `check:contract`;
- `pnpm test` against `pnpm db:test`, with the database URL never written to disk;
- `pnpm audit --audit-level moderate`;
- all five images with CI's checks: `image-packages`, no migrations in S3, S4 and S5, and the `JSON.rawJSON`
  self-check and its negative in S4 and S5, and in S2 from G4;
- the stack: `stack:init`, `stack:up` and `stack:smoke`;
- a fresh stack for `stack:outage` (step 15a, RV147-Q1 A);
- a fresh stack with `build` and `test:e2e`;
- `compose down -v`.

Red gate runs were fixed or answered before the commit, and never rerun until they passed:
- **G1**: gate-3 step 12 failed on TC-AR-046 (CG-TC-C1 A, C-2) and on two files that passed alone. Gate-4
  repeated the two. The baseline on `c960ddd` passed (CG-TC-C3 A), and the timed rerun of G1's suite passed
  within its bound, so gates 3 and 4 were recorded as unexplained (CG-TC-C4 A).
- **G2**: step 16 failed on TC-AR-059's 30 s timeout. It was timed on both trees (CG-TC-C5, C6 A), then given its
  own 60 s timeout (CG-TC-C7 A, E-1).
- **G3**: step 5 (lint) failed on nine unnecessary type assertions in a new test file (CG-TC-D8 A).
- **G4**: G4.8's memory stop (CG-TC-F1 to F3). Gate 1 failed at step 12 on `monitoring.test.ts` and
  `code-checks.test.ts` (CG-TC-G1 A, G2 A, K-1).
- **G5**: gate 1 failed at step 5 (lint: a dead ternary in `docs.test.ts`, RV167). Gate 2 failed at step 12 on
  TC-AC-073 (CG-TC-H4 A, K-2).

**Stops for the human**, each answered before the work it held:
- CG-TC-A1 to A8 and RV144-Q1 (Part 1);
- CG-TC-B1 to B4 and RV145-Q1 (G1);
- CG-TC-C1 to C7, RV147-Q1 and RV149-Q1 (G1, G2);
- CG-TC-D1 to D8 (G3);
- CG-TC-E1 to E5, F1 to F3, G1 and G2 (G4);
- CG-TC-H1 to H4 (G5);
- CG-TC-I1 (G6);
- after each group, the planned review (RV143-Q1 A).

## Files

Created and modified files are in the commits above: `git diff --name-status c960ddd 2099548`, 86 files outside
`aidlc-docs/`, 37 added and 49 modified. G6 adds one more, `e2e/trace-control.test.ts`. In summary:
- **Contract** (G1): `control-gateway.openapi.yaml` (`setTraceSettings`, `readTraceSettings`, `readTraces`,
  `x-soorma-since: 0.2.0`); `conventions/components.openapi.yaml` (`UnmetCondition` gains `settings_not_later`,
  CG-TC-A4 A); `conventions/errors.md` (CG-TC-B1 A); `scripts/checks/sides.ts` (S-2); `CHANGELOG.md`; the
  generated types; fixtures.
- **Store** (G2): `packages/env-store/migrations/0009_trace_control.sql`.
- **`packages/trace`** (G3): new `pins.ts` and `reach.ts`; additions to `settings.ts`, `sql.ts` (`CONTROL_SQL`,
  CG-TC-D2 A), `read.ts` (`HumanReadRequest`, F-1, CG-TC-D1 A) and `index.ts`.
- **S2 `services/control-gateway`** (G4):
  - `edge/edge-handlers.ts` and `edge.module.ts` (the three operations in the check order);
  - new `read-permits.ts`, `deadline.ts`, `closed-body.ts` and `raw-json-check.ts`;
  - `settings.ts` (`TRACE_READ_PERMITS = 1`, CG-TC-F1 A), `security-log.ts`, `contract-validator.ts`, `main.ts`,
    `Dockerfile`, `package.json` and `tsconfig.build.json`;
  - `packages/service-kit`'s `ContractValidator` gains `references` (CG-TC-E1 A);
  - `.github/workflows/ci.yml` (S2's self-check step, CG-TC-E5 A).
- **Measurement** (G4.8): `deploy/local/scripts/control-memory.ts`; the root `package.json`'s
  `stack:control-memory` (S-7).
- **Monitoring** (G4, G5): `deploy/monitoring/alerts.yaml` (S2's four events, CG-TC-G1 A; the three rules; S-6) and
  `dashboard.yaml` (a panel per new event).
- **The local stack and docs** (G5): `deploy/local/scripts/stack-client.ts` (S-5), `smoke.ts` (section 13's S2
  checks) and S2's `README.md` (R-1).
- **New tests**:
  - contract `control-gateway-trace.test.ts`;
  - `packages/env-store/test/trace-control.test.ts`;
  - `packages/trace/test/` `settings-write`, `read-human`, `pins`, `reach` and `control-grants` (with
    `control-support.ts`);
  - `packages/service-kit/test/contract-validator.test.ts`;
  - S2's `trace-settings`, `trace-reads`, `trace-isolation`, `trace-limits`, `closed-body` and `raw-json-check`
    (with `trace-support.ts`);
  - `e2e/trace-control.test.ts` (G6).
- **Modified tests**: §3's rows below.

There is no new external dependency: no registry package was added, removed or upgraded (NFR-TC-14). The frozen
install left `pnpm-lock.yaml` unchanged at every gate but G4's link entries above.

## Changes to Earlier Units' Code, Tests and Configuration

This table lists every change to an M1, U1, U3 or U4 test, helper or script, with its class (code-generation.md,
*Changes to an Earlier Unit's Tests*):
- class 1: an exact list gains an entry, or a count follows its list;
- class 2: more is checked, and nothing is removed;
- class 3: a value replaced, removed or relaxed, each approved before it was made.

The class 3 changes and their approvals: T-1 and C-1 under CG-TC-A2 A, C-2 under CG-TC-C1 A, and E-1 under
CG-TC-C7 A. T-6 was named for the human under CG-TC-A2. K-1, K-2 and R-1 were found in Part 2 and answered
(CG-TC-G2 A, H4 A, H1 A). No other earlier assertion changed. G6 changes none:
`e2e/trace-data.test.ts` runs unedited, under CG-TC-I1 A.

| # | Group | File | Before | After | Class |
|---|---|---|---|---|---|
| C-1 | G1 | `contract/test/control-gateway.test.ts`:50 to :69 | every S2 operation a POST | a POST, but `readTraceSettings`' GET on `/trace-settings`; the list gains U5's three | 3 (relaxed) |
| P-1 | G1 | `contract/test/primitives.test.ts`:28 | `enum: ['principal_exists']` | `['principal_exists', 'settings_not_later']` | 1 |
| C-2 | G1 | `services/control-gateway/test/registration-structure.test.ts`:46, :47 (TC-AR-046) | no `get:` in S2's contract | S2's GETs are exactly `readTraceSettings` on `/trace-settings` | 3 (relaxed; CG-TC-C1 A) |
| S-1 | G1, G4 | `services/control-gateway/test/isolation.test.ts`:64 to :80 | the contract paths and routes of M1 and U3 | gain `/trace-reads`, `/trace-settings` and their three routes | 1 |
| S-2 | G1 | `contract/scripts/checks/sides.ts` | — | the three new definitions, each on one side | script addition |
| T-1 | G2 | `packages/env-store/test/plane-role.test.ts`:79, :237, :270 | no role but S5's on the trace tables: `[]` | S2's three privileges; `TRACE_TABLES` gains `trace_pins` | 3 (expected set replaced); the table list 2 |
| T-2 | G2 | `plane-role.test.ts`:134 to :148 | eight migrations | nine, `0009` added | 1 |
| T-3 | G2 | `packages/env-store/test/ingest-role.test.ts`:57 to :72 | eight migrations | nine | 1 |
| T-4 | G2 | `packages/env-store/test/store.test.ts`:116 to :125 | the migration list | gains `0009` | 1 |
| T-5 | G2 | `packages/env-store/test/agent-credentials.test.ts`:95 to :104 | the migration list | gains `0009` | 1 |
| T-6 | G2 | `packages/env-store/test/restore.test.ts` | the seed, `TABLES`, `checkPrivileges`; counts `[2, 2, 1]` | a single-setting row and its record, a held and a released pin; `trace_pins`; S2's grants; counts `[2, 2, 2, 2]` | 1 (named for the human, CG-TC-A2) |
| E-1 | G2 | `e2e/agent-registration.test.ts`:382 (TC-AR-059) | the 30 s default timeout | `}, 60_000);`, no assertion changed | 3 (relaxed bound; CG-TC-C7 A) |
| S-3 | G3 | `packages/trace/src/index.ts`:3 to :7, `package.json` | "S5's one package" | names S2's U5 operations | comment only |
| T-7 | G4 | `services/control-gateway/test/logs.test.ts`:188 to :212 | S2's exact event list | gains U5's four events | 1 |
| T-8 | G4 | `logs.test.ts`:157 to :160 | the set-up's flows | gain U5's operations, so each new event is emitted | 1 |
| K-1 | G4 | `tools/test/code-checks.test.ts`:224 to :234 (TC-AR-047, 071) | the accepted set | gains `trace:read`, `trace:configure` | 1 (CG-TC-G2 A) |
| S-4 | G4 | S2's `edge-handlers.ts`, `edge.module.ts`, `contract-validator.ts`, `security-log.ts` headers | M1's and U3's operations | name U5's three | comments only |
| S-7 | G4 | root `package.json` | — | `stack:control-memory` | script line |
| T-9 | G5 | `deploy/test/monitoring.test.ts` | — | a describe for the three rules | 1 |
| T-10 | G5 | `deploy/test/docs.test.ts`:52 to :64 | the headings list | gains "Trace settings and human reads"; Infra §11's values checked against the code | 1 |
| K-2 | G5 | `deploy/test/data-gateway-monitoring.test.ts`:3 to :9, :84 to :91 (TC-AC-073) | `['revoked-agent-bootstrap', 'revoked-credential-renewal']` | gains `'trace-settings-refused'`; the assertion stays exact | 1 (CG-TC-H4 A) |
| R-1 | G5 | `services/control-gateway/README.md`:12 to :19, :150 | no `registerHuman` row; "The six operations" | the row from the contract's description; "The ten operations" | documentation (CG-TC-H1 A) |
| S-5 | G5 | `deploy/local/scripts/stack-client.ts`:50 to :69 | `call` POST only | an optional `method`, default `'POST'`; S2's trace helpers | 1 (helpers added) |
| S-6 | G5 | `deploy/monitoring/alerts.yaml`:144 | `throttle-refused`'s description | names S2's trace limits | wording |

**Earlier units' code** changed, each with its red test:
- U4's `packages/trace`: `read.ts` (F-1: `HumanReadRequest` beside the unchanged `ReadRequest`; the digest and the
  record follow the reader), and additions to `settings.ts`, `sql.ts` and `index.ts`;
- M1's `packages/service-kit/src/http/contract-validator.ts` (`references`, CG-TC-E1 A);
- M1's and U3's S2: `edge-handlers.ts`, `edge.module.ts`, `settings.ts`, `security-log.ts`, `contract-validator.ts`,
  `main.ts`, `Dockerfile` and `package.json`;
- U1's contract files;
- `ci.yml`, `alerts.yaml`, `dashboard.yaml`, `smoke.ts` and `stack-client.ts`.

U4's `read.test.ts`, `settings.test.ts` and S5's `flows.test.ts` run unedited (F-1, F-2).

## Answers Made During Part 2, With Their Effect

| Answer | Effect |
|---|---|
| CG-TC-B1 A, RV145-Q1 A | S2's U5 bodies judge an undefined top-level member as `unknown_field` through one S2 helper (`closed-body.ts`); `errors.md` states which S2 bodies follow which rule; M1's and U3's S2 operations unchanged |
| CG-TC-B2 A to B4 A | The responses as listed in the plan; `setBy.principal` a `HumanPrincipalReference` object; plan wording |
| CG-TC-C1 A | TC-AR-046 admits exactly `readTraceSettings`' GET (C-2) |
| CG-TC-C2 A to C4 A | G1's two load-sensitive failures diagnosed against the `c960ddd` baseline and recorded as unexplained |
| CG-TC-C5 A to C7 A, RV147-Q1 A, RV149-Q1 A | TC-AR-059's own 60 s timeout (E-1); step 15a `stack:outage`; image checks with literal container names |
| CG-TC-D1 A to D7 A, D8 A | `HumanReadRequest` beside U4's `ReadRequest`; `CONTROL_SQL` beside `SQL`; a row whose record names no human is `UnavailableError`; `control-grants.test.ts`; `read.ts`'s header; `pin([])` is a `RangeError`; `pinned_at` and `released_at` are the transaction's `now()`; nine casts removed |
| CG-TC-E1 A to E5 A | `ContractValidator` `references`; S2 declares `@soorma/jcs`; permits and deadline in S2's handlers with `deadline.ts`; refusals from step 9 log their event with the Problem code and pseudonym; one CI self-check step |
| CG-TC-F1 A | One read permit (`TRACE_READ_PERMITS = 1`; NFR-TC-06's value 4 → 1, with pointer notes on the approved text) |
| CG-TC-F2 A | A read's statement timeout logs `store.unavailable` (NFR-TC-09) |
| CG-TC-F3 A | The memory script accepts 200, or 503 `unavailable` with `Retry-After: 5`, with at least one 200 per phase |
| CG-TC-G1 A, G2 A | S2's four events and panels moved into G4; K-1 |
| CG-TC-H1 A to H4 A | R-1; a fresh stack for each smoke run; the red smoke on S2 built from the worktree, `up --no-build`; K-2 |
| CG-TC-I1 A | `e2e/trace-control.test.ts` sets E's defaults back in an `afterAll` and asserts the 200 view, so `e2e/trace-data.test.ts` runs in any order, unedited |

## Honest Gaps

- **G1's gates 3 and 4**: two test files failed under the full suite, passed alone, and the baseline and G1's
  timed rerun passed. Recorded as unexplained (CG-TC-C4 A), with CI as the arbiter, and CI passed.
- **TC-AR-059** has its own 60 s timeout (E-1). Its local time is mostly the stack's health waits.
- **G6.1's red** (CG-TD-F2 A's reading): the file ran whole on the full stack before its fixtures.
  - All 7 of 7 tests failed, each on an assertion: set-up on `expected false to be true`; TC-TC-004, 001, 002 and
    013 on `expected 401 to be 200`; TC-TC-007 and 010 on `expected 401 to be 403`.
  - The `afterAll` restore also failed, on `expected 401 to be 200`.
  - TC-TC-013's first refusal (an empty credential at E's S2: 401) held in red, vacuously; its E2 read failed.
  - Green: 7 of 7.
  - On a fresh stack, the whole `pnpm test:e2e` passed, `trace-control.test.ts` running before
    `trace-data.test.ts`: 6 files passed and 1 skipped, 44 tests passed and 1 skipped.
- **S2's memory** (G4.8; D-ID-TC-05 to 07; NFR-TC-08) is measured, not a CI gate. `pnpm stack:control-memory` ran
  on Docker Desktop against the 256m limit, where a peak above 230.4 MiB is a stop. The figures are copied from each
  run's log:

  | Phase | First run, 4 permits | 1 permit (CG-TC-F1 A) | 1 permit, CG-TC-F3 A's check |
  |---|---|---|---|
  | 1 idle | 82.9 MiB | 83.4 MiB | 93.5 MiB |
  | 2 four concurrent human reads of oversized items | 256.0 MiB | 200.9 MiB | 203.3 MiB |
  | 3 four concurrent human reads of maximum pages | 256.0 MiB | 200.9 MiB | 204.1 MiB |
  | Script exit | 1 (peak above 230.4 MiB) | 1 (one oversized read 503, the all-200 check) | 0 |

  In the last two runs `memory.events` showed max 0 and oom_kill 0. Phase 2's statuses were 200, 200, 200 and 503
  (code `unavailable`, `Retry-After 5`). Phase 3's were 200 four times, each page 3.99 MiB. S2's `mem_limit` is
  unchanged.

## Where the Rules Are

| Rule | Where |
|---|---|
| The check order (BR-TC-06, 10, 14) | S2 `src/edge/edge-handlers.ts`; `closed-body.ts` (step 6) |
| The settings write: lock, platform time, ordering, record, row, view (BR-TC-01, 03, 07 to 09, 11) | `packages/trace/src/settings.ts`, `sql.ts` (`CONTROL_SQL`); `0009` (`changed`) |
| Never retroactive, ingest's read unchanged (BR-TC-02, 04) | `settings.ts` (`settingsInEffect` unchanged); `0009`'s grants (insert-only) |
| The settings read and its record (BR-TC-10 to 12) | S2's `readTraceSettings`; `settings.ts` (`settingsView`) |
| The human's read, cursor and record (BR-TC-13 to 17) | S2's `readTraces`; `packages/trace/src/read.ts` (`HumanReadRequest`) |
| Pins, release, the kept rule (BR-TC-18 to 24) | `packages/trace/src/pins.ts`; `0009`'s `trace_pins` |
| The *reaches* answer (BR-TC-25, 26) | `packages/trace/src/reach.ts` |
| Isolation (BR-TC-27) | `environmentParams` on every U5 query; S2 one environment; closed bodies |
| Logs, limits and overload (BR-TC-28, 29; NFR-TC-02, 06, 09 to 11) | S2 `security-log.ts`, `read-permits.ts`, `deadline.ts`, `settings.ts`; `alerts.yaml`, `dashboard.yaml` |
| S2's roles (BR-TC-30; D-ID-TC-02, 03) | `0009`'s grants to `soorma_env_app` |

## Test Cases (QA traceability)

This table resolves the forward links in `inception/test-cases/trace-control/test-case-index.md` to
`construction/trace-control/code/`. No TC is renumbered. Each case is automated where listed, and ran green in U5's
CI; the e2e file runs in CI's image job.

| TC | Automated in | Group |
|---|---|---|
| TC-TC-001 | contract `control-gateway-trace.test.ts`; trace `settings-write.test.ts`; S2 `trace-settings.test.ts`; `e2e/trace-control.test.ts` | G1, G3, G4, G6 |
| TC-TC-002 | `e2e/trace-control.test.ts` (ingest's read is U4's, unchanged) | G6 |
| TC-TC-003 | `settings-write.test.ts` | G3 |
| TC-TC-004 | contract `control-gateway-trace.test.ts`; `read-human.test.ts`; S2 `trace-reads.test.ts`; the e2e | G1, G3, G4, G6 |
| TC-TC-005, 023 to 026 | `pins.test.ts` | G3 |
| TC-TC-006, 011, 027 | `reach.test.ts` | G3 |
| TC-TC-007 | S2 `trace-settings.test.ts`; the e2e | G4, G6 |
| TC-TC-008 | S2 `trace-settings.test.ts` | G4 |
| TC-TC-009 | contract `control-gateway-trace.test.ts`; S2 `trace-settings.test.ts` | G1, G4 |
| TC-TC-010 | S2 `trace-reads.test.ts`; the e2e | G4, G6 |
| TC-TC-012 | `pins.test.ts` | G3 |
| TC-TC-013 | S2 `trace-isolation.test.ts`, `trace-reads.test.ts`; the e2e | G4, G6 |
| TC-TC-014 | contract `control-gateway-trace.test.ts`; `settings-write.test.ts`; S2 `trace-settings.test.ts` | G1, G3, G4 |
| TC-TC-015 | S2 `trace-settings.test.ts` | G4 |
| TC-TC-016, 017, 019 | `settings-write.test.ts`; S2 `trace-settings.test.ts` | G3, G4 |
| TC-TC-018 | contract `control-gateway-trace.test.ts`; S2 `trace-settings.test.ts` | G1, G4 |
| TC-TC-020, 022 | `read-human.test.ts`; S2 `trace-reads.test.ts` | G3, G4 |
| TC-TC-021 | contract `control-gateway-trace.test.ts`; S2 `trace-reads.test.ts` | G1, G4 |
| TC-TC-028 | `packages/env-store/test/trace-control.test.ts`; `control-grants.test.ts` | G2, G3 |
| TC-TC-029 | `packages/env-store/test/trace-control.test.ts`; `settings-write.test.ts` | G2, G3 |
| TC-TC-030 | contract `control-gateway-trace.test.ts`; S2 `trace-settings.test.ts`, `trace-reads.test.ts` | G1, G4 |

Other named targets:
- the concurrent writes, the attribution failure, and "the platform sets the time" (`settings-write.test.ts`);
- the read permit, the write deadline and the store failure (S2 `trace-limits.test.ts`; NFR-TC-02, 06, 09);
- the closed body (`closed-body.test.ts`);
- the self-check (`raw-json-check.test.ts`, and CI's image step);
- `ContractValidator`'s references (`contract-validator.test.ts`);
- the pin path's cost (`pins.test.ts`, NFR-TC-12);
- S2's logs (`logs.test.ts`, T-7, T-8);
- the monitoring rules (`monitoring.test.ts`, T-9);
- S2's checks in smoke section 13.

## Carried Forward

- **For Build and Test**: NFR-TC-01 and 07 (T-TC-09); NFR-TC-04 (durability, `synchronous_commit=on`); the e2e rerun; S2's memory as a
  measurement.
- **For later units**: the callers of `pin`, `release` and `reachesSpan` (U6 to U9) grant their own roles and test
  the combination. U5 tests them at the package level, as the owner.
- **Seams**: the settings view, open for the retention window; the kept rule for expiry (*Out* in M2);
  `reachesSpan`'s (E, span) for `trace:read-sponsored`; S2's `closed-body.ts`, which M1's and U3's operations can
  adopt later (CG-TC-B1 A, LI-1).

## L1 and Invariant Coverage

- `functional-design/l1-coverage-matrix.md`: 12 rows `Verified` (1 to 12); 2 N/A (13, 14); Missing 0.
- `functional-design/invariant-coverage-matrix.md`: I1 to I10 `Implemented`, with their targets, as the invariants
  extension directs at Code Generation; I11 N/A.

**I8, the packaging table confirmed** against the built code: every row's capability is in soorma-core and core:
- the settings write and read;
- the human's trace read;
- pins, release and the kept rule;
- the *reaches* answer;
- the attribution of the three operations.

`git grep -IilE "quota|aggregat" -- packages/trace/src services/control-gateway/src
packages/env-store/migrations/0009_trace_control.sql` finds nothing (exit 1). No hosted quota and no
cross-environment aggregation is present, enabled or not.

**I9, the grep**: `git grep -IiwlE "tax|legal" -- packages services deploy contract ':!**/test/**'
':!**/*.test.ts' ':!**/fixtures/**' ':!*.md'` finds only `contract/LICENSE`'s Apache text. No tenant domain or
name is in code. Capture is the structure/content line by name and role from U4's `structure.json`, and sampling
is over the identifier only. The settings request accepts only those two forms. Pins follow identifiers and
parent links only.

**I10, the statement**: S2 trusts a human because the environment credential verifies with E's keys and the
human's grants in E say so, never because of where a call comes from. Nothing U5 builds depends on a managed
runtime.

## Security Compliance

| Rule | Status | Evidence |
|---|---|---|
| SECURITY-01 | Compliant (in transit); at rest N/A for the milestone, carried | TLS 1.3 on S2's edge (the e2e checks the protocol) and its store connection |
| SECURITY-02, 04, 07, 09 | N/A | No load balancer, web front end or network change; S2 as M1 hardened it |
| SECURITY-03 | Compliant | Fixed events with the Problem code and `hp_` pseudonym only, never a principal in clear, a body, a credential or a cursor (`logs.test.ts`; the e2e checks the principal is absent) |
| SECURITY-05 | Compliant | The body bound at step 1 (TC-TC-030); closed schemas with `unknown_field` (TC-TC-018, 021); no time taken from the request (BR-TC-03) |
| SECURITY-06 | Compliant | `soorma_env_app` gains only `SELECT`, `INSERT` on `trace_settings` and `SELECT` on `trace_items`; nothing on `trace_pins` (TC-TC-028; re-run against a restored store, T-6) |
| SECURITY-08 | Compliant | `trace:configure` and `trace:read` by `evaluateHuman`; agent credentials refused at step 2 (TC-TC-008); another environment's credential and a supplied scope refused (TC-TC-013) |
| SECURITY-10 | Compliant | No new external dependency; `pnpm audit` clean at every gate |
| SECURITY-11 | Compliant | A refusal, a deadline or an attribution failure writes nothing (TC-TC-007, 019; `trace-limits.test.ts`) |
| SECURITY-12, 13 | N/A | S2's U5 operations carry no envelope or seal |
| SECURITY-14 | Compliant | `trace-settings-refused`, `trace-settings-read-denied-repeated`, `traces-human-read-denied-repeated`; the throttle rule names S2's codes |
| SECURITY-15 | Compliant | An overload, a deadline or an unavailable store is `503` with `Retry-After: 5`, never a pass |

## Invariant Compliance

| Code | Status |
|---|---|
| I1 Isolation | Compliant: every U5 query keyed on E; one trace identifier in E and E2; E2's credential refused at E; a supplied scope refused (TC-TC-012, 013, the e2e) |
| I2 Perimeter enforcement | Compliant: S2 enforces the schema, `trace:configure` and `trace:read` on raw calls |
| I3 Portable credential | Compliant: the human and E from the verified credential only |
| I4 Attribution recoverable | Compliant: one record per change, its id the row's `set_by`; a record per settings read and human read; none for pins |
| I5 Monotonic authority | Compliant: agent credentials refused at S2; `reachesSpan` by containment, never widening (TC-TC-011) |
| I6 Two faces | Compliant: the three operations on S2, control; pins and *reaches* internal (`checkOneFace`) |
| I7 Contract compatibility | Compliant: `x-soorma-since: 0.2.0`; open view and `UnmetCondition`; U4's agent read and cursor unchanged |
| I8 Packaging rule | Compliant: the table above |
| I9 Mechanism, not instance | Compliant: the grep above |
| I10 Runtime-later | Compliant: the statement above |
| I11 No technology selection | N/A for this unit |

No blocking security or invariant finding.
