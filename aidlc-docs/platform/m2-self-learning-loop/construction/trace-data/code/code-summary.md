# Code Summary: U4 `trace-data`

**Unit**: U4 `trace-data` (for #64). The Trace data face: S5 `plane-gateway`, an environment's data face for
the planes' agent operations, with `submitSpans` (span submission, judged against span contract v1,
sampled, captured, stamped, the identity rule applied, recorded in one transaction with an attribution
record) and `readTraces` (an agent's trace read under `trace:read`); `packages/trace`; Eval's internal read
(`traceFactsForEval`); the store's migrations `0007` and `0008` and S5's role `soorma_env_plane`; S5 in the
local stack, its smoke section, `stack:outage` Case 5, monitoring and docs; DO-3, 5, 6, 8, 9 and 11.
**Built against**: OBS @ `prd-observability-v1.2` (`fbf7be3`); PF @ `prd-platform-foundations-v1.4`
(`3bba87f`); U1 as merged at `6f591cc`; U2 as merged at `4e98015`; U3 as merged at `6157d19`
**Design**: Functional Design, NFR Requirements, Infrastructure Design and QA enrichment, merged in soorma-core
PR 85 (`9e40332`). NFR Design skipped (TD-Q7 A)
**Plan**: `construction/working/trace-data-code-generation-plan.md` (git-ignored), groups G1 to G6. Part 1
decisions CG-TD-A1 to A7, all A (RV112); cadence CG-TD-A1 A (stop after each group); test-first, strict
(RV123-Q1 A).

Application code is in the repository root, never under `aidlc-docs/`.

## Groups

Each group is one code commit and one records commit, pushed to `dev`, each with its CI run on that commit.
The SHAs are copied from `git log 9e40332..045ad31`, the run IDs from `gh run list --branch dev`.

| Group | Code commit | CI run (push) | Records commit | CI run (push) |
|---|---|---|---|---|
| G1: S5's contract, `submitSpans` and `readTraces`; DO-5, DO-11 | `91fa8ee1b1ff3874ce6b8bcc79d61f0f07276611` | 51832521232, success | `928b1fbbe6f4d78d9d99503c40397952f1737253` | 51833503098, success |
| G2: the store, migrations `0007` and `0008`, `soorma_env_plane`, P7's `submitSpans` | `4a700bb63086eeb7497dd061f1fab7c2effdfe06` | 51841173889, success | `0b0719c0ad6db7e3d924c2df571b105f84285885` | 51842119149, success |
| G3: `packages/trace`: judge, ingest, the identity rule, read, Eval's facts; DO-9 | `b50db6a487a596788255e72a9663324f9dd7eb17` | 51857908762, success | `afcefa10a8dfc6625abd16a4bb505ec77e0495ee` | 51858751448, success |
| G4: S5 `services/plane-gateway`, P9's part, P3's Body Form, S5's image and CI; DO-3 | `30766cd5f1ad15cb17d794429bbd7f852f79f955` | 51885146494, success | `7686cdb1e8671ab61a25925b5e1374cbc5f201f8` | 51885977469, success |
| G5: S5 in the local stack, smoke section 13, Case 5, monitoring, docs, memory | `b2e988d2342778a92714c607d6517eb6fa688a3a` | 51918179450, success | `045ad3157fe4fa1517b5a6ea6b3ca6cd61f9c9ec` | 51919067290, success (images job skipped: records only) |
| G6: `e2e/trace-data.test.ts`, E-21, these records, then the code PR | this commit | — | (in this commit) | — |

**Gates.** Every group passed the plan's §4 gate, every command in the foreground with its exit code
recorded, into `/tmp/gen-69e9931b/<group>/gate-<n>/`: the frozen install with `pnpm-lock.yaml` unchanged
(in G3 and G4, `importers` entries only for the two new workspace packages, each naming a version already
in the lockfile, CG-TD-A5); `check:deps`, `check:workflows`, `build`, `lint`, `format:check`, `check:code`,
`check:secrets`, `check:breached`, `check:generated`, `check:contract`; `pnpm test` against `pnpm db:test`,
the database URL never written to disk; `pnpm audit --audit-level moderate`; from G4, all five images with
CI's checks (`image-packages`, no migrations in S3, S4 and S5, the `JSON.rawJSON` self-check and its
negative in S4 and S5); the stack (`stack:init`, `stack:up`, `stack:smoke` with S5's section), a fresh
stack for `stack:outage` (Case 5), a fresh stack for `stack:plane-memory` (G5), then a fresh stack with
`build` and `test:e2e`, and `compose down -v`. At G5's gate-2 the local suite was 176 files passed, 10
skipped; 2624 tests passed, 33 skipped; `test:e2e` 4 files passed, 1 skipped (`perf/stack-latency`), 28
tests passed, 1 skipped. At G6's gate (`/tmp/gen-69e9931b/g6/gate/`) steps 1 to 15 exited 0: 176 files passed, 11 skipped; 2624
tests passed, 42 skipped (`e2e/trace-data.test.ts` skipped without `SOORMA_E2E`); `test:e2e` 36 passed, 1
skipped, and 1 failed, TC-AR-059 on its timeout (30,540 ms against 30,000 ms), recorded as environment under
the plan's §4 rule, with CI's image job gating it; `e2e/trace-data.test.ts`'s 9 passed. Red gate runs were fixed as plan steps or before the commit, never rerun until they passed:
G2.6a (Prettier's layout of G2's own lines); G5's gate-1 step 12 (`plane-role.test.ts`:552, E-24, CG-TD-E13 A).

**Stops for the human**, each answered before the work it held: CG-TD-B1 (G1); CG-TD-B2 to B5 and
RV116-Q1 (G2); CG-TD-C1 to C7 (G3); CG-TD-D1 to D6, RV123-Q1, RV123-Q2, RV124-Q1, RV124-Q2, RV125-Q1 (G4);
CG-TD-E1 to E14 (G5); CG-TD-F1 and F2 (G6); after each group, the planned review (CG-TD-A1 A).

## Files

Created and modified files are in the commits above (`git diff --name-status 9e40332 045ad31`, 130 files
outside `aidlc-docs/`: 74 added, 56 modified), and G6's two. In summary:
- **Contract** (G1): `plane-gateway.openapi.yaml` (`submitSpans POST /spans`, `readTraces POST /trace-reads`,
  `x-soorma-since: 0.2.0`); `conventions/components.openapi.yaml`; `conventions/spans.md` (DO-11);
  `span-contract/v1/span-contract.md` §Obligations (DO-11); `span/reasons.ts` (the one reason table, CG-TD-A4)
  with `tsconfig.span.json` (CG-TD-B1 A); `scripts/checks/rules.ts` (`S5_DRAFT_EXEMPT`, DO-5), `sides.ts`,
  `span-contract.ts` (E-5); `CHANGELOG.md`; generated types and fixtures
- **Store** (G2): `packages/env-store/migrations/0007_trace_data.sql` (`trace_identities`, `trace_items`,
  `trace_settings`, S5's grants) and `0008_attribution_submit_spans.sql`; `packages/attribution/src/record.ts`
  (`submitSpans` envelope-free); `deploy/local/db/` (the role, its `pg_hba` lines, its password)
- **`packages/trace`** (G3, new): `bounds.ts`, `contract.ts`, `judge.ts`, `stamp.ts`, `sampling.ts`, `capture.ts`,
  `settings.ts`, `structure.ts`, `identity.ts`, `ingest.ts`, `read.ts`, `facts.ts`, `sql.ts`
- **S5 `services/plane-gateway`** (G4, new): `main.ts`, `runtime.ts`, `apps.ts`, `edge/` (the two operations, the
  parse, the read body), `throttle.ts`, `budget.ts`, `read-permits.ts`, `deadline.ts`, `security-log.ts`,
  `seal-verify.ts`, `raw-json-check.ts`, `contract-validator.ts`, `settings.ts`, `healthcheck.ts`, `Dockerfile`,
  `README.md`; `packages/config` (`planeGateway` parts, the S4/S5 sharing exception, CG-TD-D5 A);
  `packages/authority/src/admission.ts` (Body Form, E-22, CG-TD-D2 B); `.github/workflows/ci.yml` (S5's image
  steps; DO-3)
- **The local stack** (G5): `compose.yaml` (`e-plane-gateway`, `e2-plane-gateway`), `secrets-init/env.sh`,
  `stack-certs.ts`, `stack-init.ts`, `smoke.ts` (section 13), `s1-outage.ts` (Case 5), `stack-client.ts` (E-23),
  `plane-memory.ts`, `tenancy.yaml`; `deploy/monitoring/alerts.yaml`; the root `package.json` (one script line);
  `services/event-ingest/README.md` (one sentence, CG-TD-E9 A)
- **New tests**: contract `plane-gateway-trace.test.ts`, `span-reasons.test.ts`;
  `plane-role.test.ts`; `packages/trace/test/` (nine files); S5's `test/` (eight files); `deploy/test/`
  `plane-gateway*.test.ts` (three), `stack-init-plane.test.ts`; P3 `body-form-optional.test.ts`;
  `e2e/trace-data.test.ts` (G6)
- **Modified tests**: §3's E-1 to E-24 below

There is no new external dependency: every package U4's new workspace packages name was already in the
lockfile at the same version (CG-TD-A5), and `pnpm-lock.yaml` is unchanged by the frozen install at every gate.

## Changes to Earlier Units' Code, Tests and Configuration

Every change to an M1, U1, U2 or U3 test, helper or script, with its class (code-generation.md *Changes to
an Earlier Unit's Tests*): 1, an exact list gains an entry; 2, more is checked, nothing removed; 3, a value
replaced, removed, relaxed or narrowed, each approved before it was made (CG-TD-A3 A for E-1, E-3, E-14,
E-15, with E-9 named; CG-TD-E13 A for E-24). E-14 to E-20 and E-23 were settled in G5's answers (RV127 to
RV130); E-21's file was corrected under CG-TD-F1 A (RV132). No other earlier assertion changed.

| # | Group | File | Before | After | Class |
|---|---|---|---|---|---|
| E-1 | G1 | `contract/test/plane-gateway.test.ts`:20, 33 to 34 | "exists, empty"; `paths` `{}` | the two operations exactly (`submitSpans POST /spans`, `readTraces POST /trace-reads`), titles to match | 3 (value replaced) |
| E-2 | G1 | `contract/test/rules-m2.test.ts`:40 | `S5_DRAFT_EXEMPT` `[]` | `['submitSpans']` (DO-5) | 1 |
| E-3 | G1 | `contract/test/conventions-m2.test.ts`:126 to 128 | the response bullet "…the count dropped by sampling, and the current settings" | "…the count dropped by sampling, the count already recorded, and the current settings" (DO-11) | 3 (value replaced) |
| E-4 | G1 | `contract/test/span-contract.test.ts`:1256 to 1270 | TC-SC-014's phrase list | gains the one-span-per-identifier obligation | 1 |
| E-5 | G1 | `contract/scripts/checks/span-contract.ts`:34 to 257 | `REASONS`, `REASON_TABLE`, `reasonOf` defined here | moved to `contract/span/reasons.ts` and re-exported; U2's tests pass unedited | code move |
| E-6 | G2 | `packages/env-store/test/ingest-role.test.ts`:57 to 70 | six migrations | eight, `0007` and `0008` added | 1 |
| E-7 | G2 | `packages/env-store/test/store.test.ts`:116 to 122 | the migration list | gains `0007`, `0008` | 1 |
| E-8 | G2 | `packages/env-store/test/agent-credentials.test.ts`:95 to 101 | the migration list | gains `0007`, `0008` | 1 |
| E-9 | G2 | `packages/attribution/test/envelope-free.test.ts`:44 to 48 | exactly the two credential operations | the three, `submitSpans` added (BR-TD-18) | 1 (named for the human: it widens an exemption list) |
| E-10 | G2 | `packages/env-store/test/harness/roles.ts`, `database.ts` | — | `ENV_PLANE` and a plane-role client; nothing existing changes | helper |
| E-11 | G2, G5 | `deploy/test/compose-model.test.ts`:136 to 147; `stack-init` tests | the copier and generated-secret lists | gain `{env}-db-plane-password` (G2), `{env}-plane-gateway-tls` (G5) | 1 |
| E-12 | G4 | `.github/workflows/ci.yml`:231, 250 | S3's and S4's `--forbid` lists | gain `@soorma/trace,@soorma/memory,@soorma/eval` (DO-3) | 1 (a check made stronger) |
| E-13 | G4 | `deploy/test/base-image-pin.test.ts`:16 to 21 | `DOCKERFILES` | gains `services/plane-gateway/Dockerfile` | 1 |
| E-14 | G5 | `deploy/test/event-ingest.test.ts`:107 to 118 | seal keys and verify halves only in `event-ingest/` | in `event-ingest/` or `plane-gateway/` (TD-ID-Q2 A, Q3 A), title to match | 3 (the allowed set widened) |
| E-15 | G5 | `deploy/test/data-gateway.test.ts`:90, 95 | verify halves only in `event-ingest/` | in `event-ingest/` or `plane-gateway/`, title to match | 3 |
| E-16 | G5 | `deploy/test/compose-model.test.ts`:81 to 100, 122 to 148, 172 to 182, 196 to 208, 237 to 244, 276 to 296, 320 to 336 | M1's items; ports "8441 to 8447" | S5's items added; "8441 to 8449" (CG-TD-E8 A) | 1 |
| E-17 | G5 | `deploy/test/monitoring.test.ts`:15 to 18, 43, 52 | S1's to S4's events | S5's `SECURITY_EVENTS` in the union; the title "S1's to S5's" (CG-TD-E3 A) | 1 |
| E-18 | G5 | `e2e/agent-registration.test.ts`:397, 404, 443 | the stop and remove lists | gain `e-plane-gateway` (Infra §11) | 1 |
| E-19 | G5 | `deploy/local/scripts/smoke.ts` | sections 1 to 12; the log scan over S1 to S4 | section 13 (S5 in E and E2); the log scan gains S5's two containers and seen values (CG-TD-E4 A) | 1 |
| E-20 | G5 | `deploy/local/scripts/s1-outage.ts` | Cases 1 to 4 | Case 5 added, Cases 1 to 4 unchanged | 1 |
| E-21 | G6 | `packages/env-store/test/restore.test.ts` (NP-AR-09 (1); Infra §11; CG-TD-F1 A) | the seed, `TABLES` and the privilege checks of M1 and U5 | `seed()` gains two trace identities, their two items, a configuration attribution record and one `trace_settings` row; `TABLES` gains the three trace tables; the seeded counts asserted `[2, 2, 1]` before the comparison; S5's role's privileges re-run against B by connection as `soorma_env_plane` (`checkPlanePrivileges`, beside the file's `checkPrivileges`); `plane-role.test.ts` unedited | 2 (more checked) |
| E-22 | G4 | `packages/authority/src/admission.ts` (Body Form), `index.ts` | — | optional members and a caller-supplied body validator in step 6 (CG-TD-D2 B); `body-form.test.ts`, every other P3 test and S4's suite unedited | code change |
| E-23 | G5 | `deploy/local/scripts/stack-client.ts` | `call` with fixed headers | an optional `headers` setting; `PLANE_GATEWAY`; `submitSpansAt`, `readTracesAt`, a 0.2.0 draft (CG-TD-E1 A); every existing call unchanged | 1 (helpers added) |
| E-24 | G5 | `packages/env-store/test/plane-role.test.ts`:552 to 556 | `toEqual(['db'])`, "…until S5 exists (G5)" | `toEqual(['db', 'plane-gateway'])`, title to match (CG-TD-E13 A) | 3 (value replaced) |

**Earlier units' code** changed, each with its red test: `contract/scripts/checks/rules.ts`, `sides.ts` and
`span-contract.ts` (E-5); `packages/attribution/src/record.ts`; `packages/authority/src/admission.ts` and
`index.ts` (E-22); `packages/config` (`tenancy.ts`, its schema); `deploy/local/` (the role, compose, `env.sh`,
the scripts); `ci.yml`; `alerts.yaml`; `services/event-ingest/README.md` (one sentence, TC-ET-087 unedited).

## Answers Made During Part 2, With Their Effect

| Answer | Effect |
|---|---|
| CG-TD-B1 A | The shared reason module's project `contract/tsconfig.span.json` is referenced by the root `tsconfig.build.json`, so M1's images build as before |
| CG-TD-B2 A to B5 A; RV116-Q1 A | The plane password's compose wiring; `trace_items`' columns; `packages/trace`'s store tests run `sql.ts`'s real statements as `soorma_env_plane`; the "no other role" check skips PostgreSQL's `pg_` roles; `trace_settings`' key is (organization, project, environment, effective from) |
| CG-TD-C1 A to C3 A, C4 B | `yaml` 2.9.1 in `packages/trace` (already in the tree); v1's platform-call list; `soorma.environment` is the environment's identifier alone; no `rootSubmittingInstance` when a trace has more than one parentless item |
| CG-TD-C5 A | An item matching two recognitions takes the first kind in SC §Kinds' order; the kind feeds only the read's `kinds[]` filter |
| CG-TD-C6 A | TC-TD-017's maximum-size item is built in `packages/trace/test/support.ts`, its size asserted equal to U2's measured 16,273,652 |
| CG-TD-C7 E | A drop warning's pointer names only OTLP's own field names; any other name is written as its length (`security-log.ts`) |
| CG-TD-D1 A | S5 admits `readTraces` through P3's `admit` unchanged and discards the seal `admit` makes; "S5 verifies and never seals" proven on S5's code (`verify-only.test.ts`) |
| CG-TD-D2 B | P3's Body Form gains optional members and a caller-supplied validator (E-22) |
| CG-TD-D3 A to D6 A | P9's schema and index in G4; TC-TD-015 against BR-TD-09: a lone surrogate outside any item refused at its pointer, inside an item that item rejected `type`; the role-matched S4/S5 sharing exception; the cursor checked after admission |
| RV123-Q1 A to RV125-Q1 A | G4's reds by temporary change accepted, strict red-then-green from G5; TC-TD-011's pointer note; G3's judge test renamed; the leak red with both read constraints lifted |
| CG-TD-E1 A to E14 A (E12 B) | G5's answers: `stack-client.ts` helpers; Case 5's seeding as Case 4; E-16, E-17, E-19 widened; the script line; the dashboard row dropped (no panel designed); the throttle rule unfiltered with S5's four codes; `traces.read_denied` grouped by code; both rules `warning`; no `spans.dropped` rule; E-24; S5's README sentence |
| CG-TD-F1 A | E-21 in `restore.test.ts`, as Infra §11 and NP-AR-09 (1) say |
| CG-TD-F2 A | G6.1's red: the whole e2e run on the full stack before its own set-up code, failing on its assertions |

## Decisions Settled in the Plan (§6)

Each is technology under `prd-gap-classification.md`: decided, recorded, built. None is a specification gap or
a contract-backed question.
1. S5's `JSON.rawJSON` self-check is S5's own module, as S4's is S4's.
2. The memory measurement reads cgroup v2 `memory.peak` from inside the container with the image's Node.
3. The trace queries live in `packages/trace/src/sql.ts`; `env-store` keeps the migrations.
4. The wire reasons are mapped from the fixture reasons (kebab to snake) in one function beside the shared table.
5. A new e2e file, `e2e/trace-data.test.ts`.
6. `readTraces`' body limit is 64 KiB, as S4's subscribe.
7. CG-TD-B1 A; 8. RV116-Q1 A; 9. CG-TD-C2 A; 10. CG-TD-C5 A (seam: written into `span-contract.md` at its next
   change); 11. the file names (`facts.ts`, the drops in `judge.ts`, `contract.ts`, the parse in S5);
   12. CG-TD-D1 A (the seam: the seal ring S5 hands to `admit`); 13. CG-TD-D5 A; 14. CG-TD-D6 A: a caller without
   `trace:read` is answered `forbidden` before any cursor check.

## Honest Gaps

- **G4's reds were made by temporary change** (RV123-Q1 A accepted it); strict red-then-green holds from G5.
- **G6.1's red (CG-TD-F2 A)**: the first run failed TC-TD-028 and 029 on TypeErrors (no Delivery yet), not
  assertions; a `toBeDefined()` assertion was added before each Delivery's use, and the second run's seven
  failures were all assertions. **TC-TD-018 and 006 passed in red, vacuously**: their refusals hold for the
  empty credentials the test had before its set-up. They are guarded by S5's own `refusals.test.ts`, which
  had their red in G4.
- **G6.2's red** showed only the first failing assertion, the seeded counts (`[0, 0, 0]` against `[2, 2, 1]`).
  The privilege checks against B run later in the same test and were not reached in red; they passed in
  green with `plane-role.test.ts` unedited.
- **S5's memory** (G5.6, D-ID-TD-10; NFR-TD-04), measured, not a CI gate (M2-NFR-10), by `pnpm
  stack:plane-memory` on Docker Desktop with the Node 26.15.0 image, against the 768m limit (a peak above 691
  MiB is a stop):

  | Phase | G5.6 run | G5 gate-2 run | G6 gate run |
  |---|---|---|---|
  | 1 idle | 99.2 MiB | 101.9 MiB | 101.8 MiB |
  | 2 one worst-shape maximum-size body with U2's 59 typical exports beside it | 642.0 MiB | 642.0 MiB | 643.7 MiB |
  | 3 four concurrent reads of oversized items, then four of maximum pages | 656.3 MiB | 642.0 MiB | 643.7 MiB |

  In phase 2 all 59 typical exports got `503`: the 16 MiB body held the whole byte budget past their 1 s wait,
  as the budget is designed (NFR-TD-02). Phase 3's figure varies by run (`memory.peak` is a high-water mark,
  and the reads' allocation timing differs).
- **TC-AR-059's local timeout** (backup, empty, restore on Docker Desktop for Mac) counts as environment
  locally; CI's image job gates it.

## Where the Rules Are

| Rule | Where |
|---|---|
| The check order and the parse boundary (BR-TD-01 to 04; DO-6, DO-8) | S5 `src/edge/` (`edge-handlers.ts`, `parse.ts`, `read-body.ts`) |
| Judgement, the item bound, the content budget, drops (BR-TD-05 to 12; DO-9) | `packages/trace/src/judge.ts`, `bounds.ts`, `contract.ts`; `contract/span/reasons.ts` |
| Stamps, sampling, capture, settings (BR-TD-13 to 16) | `stamp.ts`, `sampling.ts`, `capture.ts`, `settings.ts` |
| The transaction and attribution (BR-TD-17 to 19, 21, 22) | `ingest.ts`; `packages/attribution/src/record.ts`; `0008` |
| The identity rule and the spent-identity seam (BR-TD-20, 33, 34) | `identity.ts`, `structure.ts`; `0007`'s `trace_identities` |
| The read (BR-TD-23 to 27, 29) | S5's `readTraces`; `read.ts`; P3's `admit` |
| Isolation (BR-TD-28) | `sql.ts` (`environmentParams` on every query); S5's configuration |
| Eval's facts (BR-TD-30) | `facts.ts` |
| Logs, limits and overload (BR-TD-31, 32; NFR-TD-01 to 05, 17) | S5 `security-log.ts`, `throttle.ts`, `budget.ts`, `read-permits.ts`, `deadline.ts`; `deploy/monitoring/alerts.yaml` |
| v1.2's contract text (BR-TD-35; DO-11) | `contract/conventions/spans.md`; `contract/span-contract/v1/span-contract.md` §Obligations |

## Test Cases (QA traceability)

No TC is renumbered. Each case is automated where listed and ran green in U4's CI; the e2e file runs in CI's
image job.

| TC | Automated in | Group | Left for a later unit |
|---|---|---|---|
| TC-TD-001 | contract `plane-gateway-trace.test.ts`; `plane-role.test.ts`; trace `ingest.test.ts`, `stamp.test.ts`; S5 `flows.test.ts`; `e2e/trace-data.test.ts` | G1 to G4, G6 | Build and Test reruns the e2e |
| TC-TD-002 | `ingest.test.ts`, `settings.test.ts`; S5 `flows.test.ts` | G3, G4 | U5 writes the settings |
| TC-TD-003 | `read.test.ts`; S5 `flows.test.ts`; the e2e | G3, G4, G6 | — |
| TC-TD-004 | `read.test.ts` (`traceFactsForEval`) | G3 | U8 consumes the facts |
| TC-TD-005 | `ingest.test.ts`; S5 `flows.test.ts` | G3, G4 | — |
| TC-TD-006 | S5 `refusals.test.ts`; the e2e | G4, G6 | — |
| TC-TD-007 | S5 `refusals.test.ts` | G4 | — |
| TC-TD-008 | contract `plane-gateway-trace.test.ts`; S5 `refusals.test.ts` | G1, G4 | — |
| TC-TD-009 | S5 `flows.test.ts` | G4 | — |
| TC-TD-010 | S5 `refusals.test.ts`; the e2e | G4, G6 | — |
| TC-TD-011 | S5 `flows.test.ts` | G4 | — |
| TC-TD-012 | `ingest.test.ts`; S5 `limits.test.ts` | G3, G4 | — |
| TC-TD-013 | `ingest.test.ts`, `judge.test.ts`; S5 `flows.test.ts` | G3, G4 | — |
| TC-TD-014, 015 | S5 `refusals.test.ts` | G4 | — |
| TC-TD-016 | `judge.test.ts` | G3 | — |
| TC-TD-017 | `ingest.test.ts`; S5 `flows.test.ts` | G3, G4 | — |
| TC-TD-018 | S5 `refusals.test.ts`; the e2e | G4, G6 | — |
| TC-TD-019 | `identity.test.ts`; S5 `flows.test.ts` | G3, G4 | — |
| TC-TD-020, 021 | `identity.test.ts` | G3 | — |
| TC-TD-022 | `ingest.test.ts`, `settings.test.ts` | G3 | — |
| TC-TD-023 | `identity.test.ts`; the e2e | G3, G6 | — |
| TC-TD-024, 026 | `read.test.ts`; S5 `flows.test.ts` | G3, G4 | — |
| TC-TD-025, 027 | contract `plane-gateway-trace.test.ts`; S5 `refusals.test.ts` | G1, G4 | — |
| TC-TD-028 | S5 `flows.test.ts`; the e2e | G4, G6 | — |
| TC-TD-029 | S5 `refusals.test.ts`; the e2e | G4, G6 | — |
| TC-TD-030 | `plane-role.test.ts`; `restore.test.ts` (E-21) | G2, G6 | — |
| TC-TD-031 | `ingest.test.ts`; S5 `flows.test.ts` | G3, G4 | — |
| TC-TD-032 | S5 `refusals.test.ts` | G4 | — |
| TC-TD-033 | `capture.test.ts`, `ingest.test.ts`, `read.test.ts` | G3 | — |

Other named targets: `sampling.test.ts` over `fixtures/sampling/vectors.json` (L1 row 6); the race test
(`identity.test.ts`, NFR-TD-07); the spent identity (`identity.test.ts`; `plane-role.test.ts`'s identity with
no item, row 1e); S5 `isolation.test.ts` (I1, five describes); contract `plane-gateway-trace.test.ts` (`soorma.class`
documented open, row 3); `verify-only.test.ts` (CG-TD-D1 A); `composition.test.ts` (`synchronous_commit`);
`logs.test.ts` and `drop-pointer.test.ts` (BR-TD-31, CG-TD-C7 E); S5's smoke section 13, `stack:outage` Case 5.

## Carried Forward

- **DO-3 discharged** at G4 (`30766cd`, CI run 51885146494): S3's and S4's `--forbid` lists.
- **DO-5, DO-6, DO-8, DO-9 and DO-11 discharged** at this unit's Code Generation, each with its evidence in
  `aidlc-state.md`'s register.
- **Seams**: `trace_identities` admits a platform-assigned identifier (derived items, L1 row 18) and keeps an
  identity spent after removal or expiry (row 19); `trace_settings` for U5's writes; `readItems` for U5's human
  read; the content state and the class as open sets; the seal ring S5 hands to `admit` (CG-TD-D1 A); the
  recognition-order and platform-call rules to be written into `span-contract.md` at its next change (§6, 9
  and 10).
- **For Build and Test**: NFR-TD-06 and 11 (T-TD-09); the e2e rerun; S5's memory as a measurement.

## L1 and Invariant Coverage

- `functional-design/l1-coverage-matrix.md`: 23 rows `Verified` (1a to 1e, 2 to 17, 20, 21); 2 N/A (18, 19);
  Missing 0.
- `functional-design/invariant-coverage-matrix.md`: I1 to I10 `Implemented` with their targets, as the
  invariants extension directs at Code Generation; I11 N/A.

**I8, the packaging table confirmed** against the built code: every row's capability is in soorma-core and
core (span submission and its validation with the bounds; stamping, the class, sampling and capture; the
settings returned and read; the agent's trace read; Eval's internal read; the attribution of span
submission). A grep of `packages/trace` and `services/plane-gateway`'s source for `quota` and `aggregat`
finds nothing: no hosted volume quota and no cross-environment aggregation is present, enabled or not. The
bounds are span contract v1's, read from `bounds.json`, not caps.

**I9, the grep**: `git grep -IiwlE "tax|legal" -- packages services deploy contract ':!**/test/**'
':!**/*.test.ts' ':!**/fixtures/**' ':!*.md'` finds only `contract/LICENSE`'s Apache text. No tenant domain
or name is in code; the structure/content line and the repeat match are by name and role from
`structure.json`, never by a value.

**I10, the statement**: S5 trusts a submitter because its agent credential verifies with the environment's
verify keys and is not revoked, and a forwarded context because its seal verifies, never because of where a
call comes from. Nothing depends on a managed runtime, and the class's open set admits `observed` later.

## Security Compliance

| Rule | Status | Evidence |
|---|---|---|
| SECURITY-01 | Compliant (in transit); at rest N/A for the milestone, carried | TLS 1.3 on S5's edge (TC-TD-001 checks the protocol) and its store connection |
| SECURITY-02, 04, 07, 09 | N/A | No load balancer, web front end or network change beyond S5 on its environment's network, with M1's hardening |
| SECURITY-03 | Compliant | Fixed events; never a span's content, an attribute value, a body, a credential or a cursor (`logs.test.ts`); a drop pointer names only OTLP's field names (CG-TD-C7 E); the stack logs scanned by smoke |
| SECURITY-05 | Compliant | The body bound before the credential (TC-TD-014); the parse boundary (BR-TD-03); the item bound, member bounds and the content budget (BR-TD-05, 09); a 64 KiB read body; closed shapes |
| SECURITY-06 | Compliant | `soorma_env_plane`: INSERT and SELECT on items and identities, SELECT on settings, no UPDATE, DELETE or TRUNCATE (`plane-role.test.ts`; re-run against a restored store, E-21) |
| SECURITY-08 | Compliant | `submitSpans` on a valid instance credential alone, a delegation refused; `readTraces` under `trace:read` through P3; another environment's credential and a supplied scope refused (TC-TD-010, 018) |
| SECURITY-10 | Compliant | No new external dependency; the lockfile unchanged by the frozen install; `pnpm audit` clean at every gate |
| SECURITY-11 | Compliant | A refusal, an overload or a store failure records nothing (BR-TD-04, 19; TC-TD-012) |
| SECURITY-12, 13 | Compliant | S5 verifies a forwarded seal and never seals (`verify-only.test.ts`); a tampered seal is refused (TC-TD-029) |
| SECURITY-14 | Compliant | `spans-refused-burst`, `traces-read-denied-burst`; the shared throttle and envelope rules name S5 |
| SECURITY-15 | Compliant | Every overload or unavailable dependency is `503` with `Retry-After: 5`, never a pass |

## Invariant Compliance

| Code | Status |
|---|---|
| I1 Isolation | Compliant: every query keyed on E; one trace identifier in E and E2 is two traces (TC-TD-023, the e2e) |
| I2 Perimeter enforcement | Compliant: ingest enforces bounds, the reserved namespace, sampling and capture on raw requests |
| I3 Portable credential | Compliant: the stamps from the verified credential only |
| I4 Attribution recoverable | Compliant: one record per accepted submission and read, none on refusal; the first recorder's stamps kept |
| I5 Monotonic authority | Compliant: credential-only submission grants nothing; `isHumanOnly` before containment (TC-TD-011) |
| I6 Two faces | Compliant: S5 carries only data operations (`checkOneFace`) |
| I7 Contract compatibility | Compliant: `x-soorma-since: 0.2.0`; open reason, capture and content-state sets; bounds from `bounds.json` |
| I8 Packaging rule | Compliant: the table above |
| I9 Mechanism, not instance | Compliant: the grep above |
| I10 Runtime-later | Compliant: the statement above |
| I11 No technology selection | N/A for this unit |

No blocking security or invariant finding.
