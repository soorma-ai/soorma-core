# Build and Test Summary: dependency-maintenance-2026-12

One unit, `dependency-bumps`, landed on dev as four commit groups, each gated locally and green
on its dev push run. Build and Test (minimal) re-ran nothing in the working tree (no code changed
after group D's green gate and run); it walked the README from a fresh clone (Step 1a).

## Build Status

- **Build tool**: pnpm 12.18.0 (`pnpm install --frozen-lockfile`, `pnpm run build`); Docker for
  the four service images
- **Build status**: Success
- **Build artifacts**: the workspace's compiled packages; `soorma/{org-gateway,control-gateway,
  data-gateway,event-ingest}:local` on `node:26.15.0@sha256:dbb2466c…` and distroless
  `nodejs26-debian13:nonroot@sha256:98f3e558…`

## Runs

Every run, in order, failed ones included. Logs were kept in the session's scratchpad; each run's
commands and results are in `audit.md` under the timestamp given.

| # | Suite or sequence | Result | Cause, if it failed |
|---|---|---|---|
| 1 | Group A: a command checking a plan box also ran `pnpm install --frozen-lockfile`, `check:deps`, `check:workflows` and `build` through zsh's `$=c`, output dropped by `head -n 1` (03:36:50Z) | Unknown; not counted | A rule slip; output discarded. Gate 1 was run again from item 1 (run 2) |
| 2 | Group A, Gate 1 (03:49:26Z) | Pass: 1862 tests passed, 32 skipped; audit clean | |
| 3 | Group A, Gate 2 images: four builds, image checks, no-migrations, rawJSON | Pass | (S2 first built with `-q`, then rebuilt with its full log) |
| 4 | Group A, Gate 2 stack: `stack:init`; `stack:up` (its output saved where the session may not read it, exit not seen); `stack:up` again; `stack:smoke` (03:49:26Z) | **Fail**: smoke 106 ok, 1 FAIL, "org-db sees exactly its own secrets, 999, 0400 (*:)" | Inferred, not reproduced: the second `stack:up` re-ran org-secrets-init, which empties the secrets volume (`deploy/local/secrets-init/org.sh` L27) while the running org-db kept its subpath mount (`compose.yaml` L213) to the deleted directory. Consistent with run 5, where one `stack:up` per fresh stack passed. A procedure error, not the change |
| 5 | Group A, Gate 2 stack from clean, one `stack:up` per fresh stack (04:00:44Z) | Pass: smoke, outage, e2e 27 passed, 1 skipped | |
| 6 | Group A, dev push run 50578570413 (`4da6636`) | Pass | |
| 7 | Group B, Gate 1 and the four images with their checks (04:23:58Z) | Pass: 1862 passed, 32 skipped | |
| 8 | Group B, dev push run 50580575701 (`5661ee9`) | Pass | |
| 9 | Group C, Gate 1 (05:13:57Z) | Pass: 1862 passed, 32 skipped | |
| 10 | Group C, Gate 2 images as one `bash -c` script (05:13:57Z) | Not run: refused by Claude Code's safety check | The script's `docker rm "$id"`; re-formed by the review's decision (DMR7-Q3 A) into run 11 |
| 11 | Group C, Gate 2: images with literally named containers; stack from clean: smoke, outage, e2e (05:32:28Z) | **Fail**: e2e 26 passed, 1 failed (TC-AR-059, `TestTimeoutError` at 30008 ms), 1 skipped | TC-AR-059's local timing margin (established by run 13) |
| 12 | Group C, comparison: group B's images, then group C's, one e2e each (06:02:15Z) | B Pass (TC-AR-059 28332 ms); C **Fail** (TC-AR-059 timed out at 30006 ms) | The same margin (established by run 13) |
| 13 | Group C, six alternating rounds B, C, B, C, B, C, full e2e each (06:28:53Z) | Pass, all six: TC-AR-059 B 29380, 29549, 29508 ms; C 28592, 29591, 28706 ms. Round 2's first attempt stopped before e2e | Round 2's first attempt: the round script read C's image IDs before `stack:up` rebuilt them; fixed, round run again (its first logs were overwritten). The rule set before the runs was met: C's median 28706 ms ≤ B's slowest 29549 ms + 2000 ms. This establishes runs 11 and 12's cause: TC-AR-059 runs near its 30 s budget on both image sets, and timed out on the old images before this initiative (M2's RV25 gate) |
| 14 | Group C, dev push run 50591351987 (`818f10d`) | Pass: TC-AR-059 14751 ms in CI | |
| 15 | Group D, Gate 1 (06:48:44Z) | Pass: 1862 passed, 32 skipped | |
| 16 | Group D, dev push run 50593108751 (`27a766e`) | Pass | |
| 17 | Step 1a: the README's *Getting started* from a fresh clone of dev at `27a766e` (see *README*) | Pass | |

Every failed run has a recorded cause. Run 4's is inferred from the code and supported by run 5;
it was not reproduced.

## README

- **Followed from a fresh clone at**: `27a766e62330c1436503bf5d0f716ad743e3fd5f` (`git clone
  --branch dev`, then checked out), run 17
- **Steps, each to its own log, each exit 0**: `pnpm install --frozen-lockfile`; `pnpm run build`;
  `pnpm db:test`, `pnpm test` (140 files passed, 9 skipped; 1862 tests passed, 32 skipped),
  `pnpm db:test:stop`; `pnpm stack:init`, `pnpm stack:up`, `pnpm stack:smoke`,
  `pnpm stack:down -v`; `pnpm stack:init`, `pnpm run build`, `pnpm stack:down -v && pnpm stack:up`,
  `pnpm test:e2e` (3 files passed, 1 skipped; 27 tests passed, 1 skipped), `pnpm stack:down -v`;
  `pnpm run lint`, `format:check`, `check:generated`, `check:contract`, `check:deps`,
  `check:workflows`, `check:code`, `check:secrets`, `check:breached`,
  `pnpm audit --audit-level moderate`
- **One deliberate deviation** (the review's decision): README L101 to L103 say to copy
  `TEST_DATABASE_URL` from `pnpm db:test`'s output; the walk captured both values into
  environment variables in one shell command and never printed them, since the URL carries a
  password
- **Not walked**: `pnpm stack:outage` and the latency benches, which the README describes in prose,
  not as getting-started steps
- **Result**: Pass, run 17. The clone's stack was torn down (`stack:down -v`) and the clone removed
- **README updated**: Yes, one line in the *Documentation map* (*Contributing*) linking this folder;
  the steps needed no change
- **Links this stage's instructions**: Yes

## Test Execution Summary

### Unit and integration tests (`pnpm test`)

- **Total**: 1894; **passed** 1862; **skipped** 32; **failed** 0, at every gate and in the walk
- **Status**: Pass

### Stack integration (images, smoke, outage)

- **Status**: Pass (runs 5, 11's image and smoke parts, 13, 17); run 4's failure explained above

### End-to-end (`pnpm test:e2e`)

- 27 passed, 1 skipped in runs 5, 13 (all six rounds), 14 (CI) and 17
- **Status**: Pass; runs 11 and 12's TC-AR-059 timeouts explained by run 13

### Performance tests

- **Status**: N/A. Latency is measured, never gated (README); no performance requirement is in
  this initiative

### L1 Domain Conformance

- **Status**: N/A: no L1 domain source applies (audit.md, *L1 Domain Coverage Gate*)

### Additional tests

- **Contract tests** (`check:contract`, `check:generated`): Pass at every gate and in the walk
- **Security tests**: `pnpm audit --audit-level moderate` clean at every gate and in the walk;
  image secret scans Pass; Dependency review and `sbom-main` run only on the dev to main pull
  request and on main, so they are proved there
- **E2E tests**: Pass

## Open Obligations (from `aidlc-state.md`)

- **Deferred Questions targeting this initiative, still Open**: 0
- **Deferred Questions targeting other initiatives**: 0
- **PRD Specification Gaps**: N/A (no PRD)
- **Contract-Backed Questions, Open — contract**: 0
- **Deferred Updates**: 1, DU-1 (#51, postgres 18.6 to 19.0), to its own initiative after M2. Not
  built here, deliberately: #51 is left open and untouched
- **Carried security obligations** (security baseline, local-only): 6 rules, listed in
  `aidlc-state.md`, *Carried Security Obligations*: SECURITY-01 (encryption at rest),
  SECURITY-02 (persistent and centralized access logs), SECURITY-03 (centralized log service),
  SECURITY-07 (private subnets and endpoints), SECURITY-10 (an SBOM for production deployments),
  SECURITY-14 (alerting, log integrity, 90-day retention). Not blocking; owed by the first hosted
  deployment
- **Status**: Pass

## The Dependabot pull requests after the merge (FR-08)

| Pull request | Update | This initiative | Expected after the dev to main merge |
|---|---|---|---|
| #49 | dependency-review-action 5.0.0 to 5.0.1 | Applied (group D) | Dependabot ends it itself, since main will hold the version (inference) |
| #52 | sbom-action 0.24.3 to 0.24.4 | Applied (group D) | The same (inference) |
| #59 | setup-node 7.1.0 to 7.2.0 | Applied (group D) | The same (inference) |
| #54, #57, #58 | NestJS 12.3.2 to 12.6.3 | Applied (group A) | The same (inference) |
| #55 | vitest 5.0.5 to 5.1.2 | Applied (group B) | The same (inference) |
| #50 | distroless digest (`a84242e7…`) | Superseded: group C pins a newer digest on Node 26.15.0 | For the human to close, if Dependabot does not |
| #53 | node 26.13.1 digest (`f8e5d4bb…`) | Superseded: group C moves to `node:26.15.0` | For the human to close, if Dependabot does not |
| #56 | fastify 5.12.7 to 5.12.9 | Not applied: fastify 5.12.8, the version platform-fastify 12.6.3 pins | For the human to close |
| #51 | postgres 18.6 to 19.0 | Deferred (DU-1) | Stays open and untouched |

That Dependabot closes a pull request once its target branch holds the version is an inference;
GitHub's documentation was not read for it. Once `target-branch: dev` is on main, new Dependabot
pull requests open against dev.

**After the merge** (read with `gh pr list` and `gh pr view` at 2026-12-20T07:51:51Z; each closing
comment is Dependabot's own, so these outcomes are sourced, not inferred):

| Pull request | State | Dependabot's comment |
|---|---|---|
| #49 | Closed 07:51:04Z | "Looks like actions/dependency-review-action is up-to-date now, so this is no longer needed." |
| #52 | Closed 07:51:10Z | "Looks like anchore/sbom-action is up-to-date now, …" |
| #59 | Closed 07:51:13Z | "Looks like actions/setup-node is up-to-date now, …" |
| #54, #57, #58 | Closed 07:51:27Z, 07:51:27Z, 07:51:20Z | "Looks like [the NestJS package] is up-to-date now, …" |
| #55 | Closed 07:51:30Z | "Looks like vitest is up-to-date now, …" |
| #53 | Closed 07:51:13Z | "Looks like these dependencies are no longer updatable, so this is no longer needed." |
| #56 | Closed 07:50:41Z | "Superseded by #74." |
| #50 | Open, base now dev | None. Now proposes distroless `98f3e55` to `1999add` (uploaded 2026-12-17, inside the 7-day cooldown until 2026-12-24T20:55:48Z); its body: "Cooldown could not be applied because no publication date was available from the registry." Not to be merged before then: the human's decision |
| #51 | Open, base main | Deferred (DU-1), untouched |
| #74 (new) | Open, base dev, opened 07:50:36Z | fastify 5.12.8 to 5.12.9; its release notes list a fixed denial-of-service vulnerability ("memory amplification from tiny request body chunks"). On its own it splits the tree (platform-fastify 12.6.3 pins 5.12.8; *Follow-ups* 1), so it is expected to fail CI. Resolving it needs a platform-fastify release that pins 5.12.9, or a recorded override: the human's decision |

FR-08 expected the human to end #56, #50 and #53. None needed it: Dependabot ended the pull
requests for #56 and #53 itself (see the table), and retargeted the one for #50 instead.

## Follow-ups (requirements.md, *Follow-ups*)

1. The fastify-pin coupling: Dependabot will keep proposing fastify and the `@nestjs/*` group apart
2. #56 for the human to close
3. DU-1 (#51)
4. The leftover branch `dependabot/docker/services/org-gateway/distroless/nodejs26-debian13-33c86a6`
   (empty diff against main): the human's call
5. Discharged: ci-image-job's *Dependabot `target-branch: dev`*
6. Running `pnpm stack:up` again on a live stack appears to empty org-db's secrets (inference)
7. The 26.13.0 toolchain moves to a patched Node in its own change
8. TC-AR-059 runs at about 94% of its 30 s budget locally, for U5 agent-registration
9. #74: fastify 5.12.9's security fix is blocked by the fastify-pin coupling (above)
10. Dependabot cannot apply the cooldown to the gcr.io distroless image (no publication date), so
    its distroless pull requests can propose a digest inside the cooldown, as #50 now does

## The merge

- **Pull request #73** (dev into main, head `55771b4a79d7535dd19de1defb5d107c7fba016a`): every
  check green on PR run 50597297960 (Build, check, and test; Changed files; Dependency review;
  Images, image secret scans, stack smoke test, and the S1-stopped demonstration; cla-assistant),
  `closingIssuesReferences` empty, `mergeStateStatus` CLEAN. Merged by the review on the human's
  confirmation at 2026-12-20T07:49:06Z, as `08dba2ea0925d7aceea97ab7d4bc854d82d81ca0`
- **main's push run 50598359187** (head `08dba2e`): success. SBOM for main's commit: success (the
  new sbom-action and setup-node on main); the other jobs skipped on a push to main, by design
- **dev** fast-forwarded to `08dba2e` and pushed

## Overall Status

- **Build**: Success
- **All tests**: Pass (every failed run has a recorded cause), on dev, on #73 and on main
- **Build and Test**: approved (RV10-Q1 A, 2026-12-20)
- **Initiative**: complete. Operations: placeholder, not applicable (local-only; nothing deployed)
