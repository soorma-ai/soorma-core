# As-Built Baseline

**Base commit**: `f6a433d742186664efd2886fb110fadc9b78bfe2` (`origin/dev`, fetched 2026-12-18 after 07:29:13Z; `origin/main` `a311d12a96d2a93c37a0b4a1b1a9d19fa4822a63` is an ancestor)
**Anchor**: `aidlc-docs/platform/m1-walking-skeleton/` @ `0b19457`
**Mode**: Baseline and delta (reverse-engineering.md Step 0), proposed at Workspace Detection; awaiting confirmation at this stage's approval
**Written**: 2026-12-18T07:32:42Z

The base moved from `a311d12` (Workspace Detection) to `f6a433d`: dev now carries the dependency
fix `921feae` that cleared CI's required audit (`aidlc-state.md`, *Base commit moves*). Every
source artifact below is read at the base commit, in place. None is copied, and none is edited.

## Sources

| Source | Scope | Covered to | Found from | Reused | Amended after covered-to |
|---|---|---|---|---|---|
| `aidlc-docs/platform/m1-walking-skeleton/` | **Whole repository**: it built `soorma-core` from empty (Project Type Greenfield) | `0b19457` (#28's merge) | `aidlc-state.md` line 8: "#28 merged as `0b19457` on `main`" | **Baseline**: `inception/application-design/` (all eight files); per unit (wire-contract, org-identity, authority-evaluation, env-human-access, agent-registration, agent-credentials, event-transport) `functional-design/` except `l1-coverage-matrix.md` and `invariant-coverage-matrix.md`, `nfr-requirements/`, `nfr-design/`, `infrastructure-design/` (none for wire-contract, authority-evaluation, agent-registration) and `code/`; `construction/build-and-test/build-instructions.md` and every `*-test-instructions.md`; `construction/shared-infrastructure.md`. **Context**: `inception/requirements/`, `inception/user-stories/`, `inception/prd-intake/`, `inception/test-cases/`, each `prd-gaps/`, the coverage matrices, `build-and-test-summary.md`, `soorma-sdk-handover.md`, and the open obligations in `aidlc-state.md` | `audit.md`: `db6d7b1` (the README rewrite's entry), `a89ccd3`; `aidlc-state.md`: `a89ccd3` (close-out). Both by m1-walking-skeleton itself; neither is a Baseline artifact |
| `aidlc-docs/tooling/ci-image-job/` | CI tooling: `tools/checks/tar.ts`, `secrets.ts`, `image-packages.ts`, `run.ts`, the new `image-scan.ts` and its tests, `.github/workflows/ci.yml` (the `changes` job, the image job's skip and combined checks, `sbom-main`), and `README.md`'s CI paragraph | `596376c` (#27's merge) | `aidlc-state.md` line 7: "#27 merged as `596376c`" | **Baseline**: `construction/ci-image-job/code/code-summary.md`. **Context**: `inception/requirements/requirements.md`, `construction/build-and-test/build-and-test-summary.md`, `aidlc-state.md` | `aidlc-state.md`, `audit.md`, `build-and-test-summary.md`, `code/code-summary.md`: `4119ac0` (its close-out), which is an ancestor of the anchor `0b19457` |

Both sources are complete by their `aidlc-state.md` at the base commit, so no code-host check
was needed. `596376c` and `4119ac0` are ancestors of the anchor: ci-image-job's work lies inside
M1's covered range. Where both sources describe the same file (`.github/workflows/ci.yml`,
`README.md`), the code at the base commit was checked (below); they do not conflict on anything
that bears on M2.

## Delta

`git log --first-parent 0b19457..f6a433d`: 15 commits. Merge-to-PR mapping from
`gh pr list --repo soorma-ai/soorma-core --state merged --search {sha}` (run 2026-12-18 at RV2;
the merges are unchanged since).

| Commit | PR | Attributed to | Files changed outside `aidlc-docs/` |
|---|---|---|---|
| `ea96012` | soorma-core #29 | m1-walking-skeleton (code host links the merge to #29; M1's `audit.md`, *After the initiative: the README rewrite (PR #29)*, names #29 as its own). After M1's covered-to, so it counts as uncovered | `README.md`, `contract/README.md`, `packages/service-kit/README.md`, `services/org-gateway/README.md` |
| `681e96f` | #38 | none | `.github/workflows/ci.yml`, `.github/workflows/cla.yml`, `CLA.md`, `signatures/version1/cla.json` (deleted) |
| `c57f4dd` | #39 | none | `.github/workflows/cla.yml` |
| `6d63adc` | #41 | none | `.github/workflows/cla.yml` |
| `7cd091d` | #32 (Dependabot) | none | `services/org-gateway/Dockerfile` |
| `aaa7b1a` | #31 (Dependabot) | none | `services/org-gateway/Dockerfile` |
| `5cd0534` | #33 (Dependabot) | none | `.github/workflows/ci.yml` |
| `cda23a3` | #42 | none | `.github/dependabot.yml`, `.github/workflows/ci.yml`, `deploy/local/compose.yaml`, `deploy/local/scripts/db-test.ts`, `deploy/test/backup.test.ts`, `deploy/test/postgres-pin.test.ts` (new) |
| `35373c0` | #43 | none | `deploy/local/scripts/stack-certs.ts`, `deploy/test/stack-certs.test.ts` (new) |
| `f8f691a` | #44 | none | `.github/dependabot.yml`, `deploy/test/base-image-pin.test.ts` (new), the four `services/*/Dockerfile`, the four `services/*/README.md` |
| `0405e2a` | #45 | none | `contract/CHANGELOG.md`, `contract/conventions/credentials.md`, `contract/conventions/versioning.md`, `contract/data-gateway.openapi.yaml`, `contract/generated/data-gateway.ts`, `contract/test/conventions.test.ts`, `contract/test/data-gateway.test.ts` |
| `a311d12` | #46 | none | `.github/workflows/cla.yml` |
| `601422e` | (direct, dev) | this initiative's records | none |
| `921feae` | (direct, dev) | this initiative (the dependency fix, RV4 and RV5) | `DEPENDENCIES.md`, `pnpm-lock.yaml`, `pnpm-workspace.yaml` |
| `f6a433d` | (direct, dev) | this initiative's records | none |

**The delta** is the 33 files outside `aidlc-docs/` these commits changed
(`git diff --stat 0b19457 f6a433d -- . ':!aidlc-docs'`: 810 insertions, 247 deletions). Every
commit is uncovered: no source's *covered to* reaches past `0b19457`.

## Delta Analysis

### Service images: one build pin and one runtime pin for all four services
- **Change**: `7cd091d`, `aaa7b1a` (Dependabot) and `f8f691a`: the four Dockerfiles build on `node:26.13.1@sha256:e18c3ccd…` and run on `gcr.io/distroless/nodejs26-debian13:nonroot@sha256:1d736cf8…`, the same in all four; `deploy/test/base-image-pin.test.ts` fails if any Dockerfile differs. `.github/dependabot.yml`'s docker entry covers all four directories, grouped by dependency name. The four service READMEs name `node:26.13.1`
- **Supersedes**: `m1-walking-skeleton/construction/shared-infrastructure.md` *Images* row ("`node:26.13.0` to build"); `org-identity/code/code-summary.md` D-CG-OI-10 (`node:26.13.0@sha256:6d2c7d5d…`); `org-identity/infrastructure-design/infrastructure-design.md` *Build stage* (`node:26.13.0`); `env-human-access/infrastructure-design/infrastructure-design.md` line 44; `agent-credentials/infrastructure-design/infrastructure-design.md` line 59; `event-transport/infrastructure-design/infrastructure-design.md` line 61; `event-transport/nfr-design/nfr-design-patterns.md` line 14 (Node v26.13.0 in the runtime image). Now: 26.13.1 and the `1d736cf8` digest in every image. `.node-version` (the toolchain, `build-instructions.md`) stays 26.13.0
- **Verified against**: `services/{org,control,data}-gateway/Dockerfile` and `services/event-ingest/Dockerfile` `FROM` lines; `deploy/test/base-image-pin.test.ts`; `.node-version`, at the base commit

### The database: PostgreSQL 18.6
- **Change**: `cda23a3`: every `postgres` pin moves from 18.4 (`a02db8ca…`) to 18.6 (`e3d24f69…`): `deploy/local/compose.yaml` (each store), `.github/workflows/ci.yml` (the test database service), `deploy/local/scripts/db-test.ts`. `deploy/test/postgres-pin.test.ts` holds the three to one reference, because Dependabot cannot update the CI service or `db-test.ts`
- **Supersedes**: `env-human-access/infrastructure-design/infrastructure-design.md` line 25 and line 220 ("PostgreSQL 18.4 at U2's digest"). Now 18.6 at `e3d24f69…`. `org-identity/infrastructure-design/infrastructure-design.md` line 41 ("Digests … updated through Dependabot") now holds for the Compose file only; the CI and `db-test.ts` pins are held by the test. `agent-registration/nfr-design/nfr-design-patterns.md` line 274 records a measurement taken on 18.4: historical, not superseded
- **Verified against**: `deploy/local/compose.yaml`, `deploy/local/scripts/db-test.ts`, `.github/workflows/ci.yml` (`services.postgres.image`) at the base commit

### Stack certificates: Subject and Authority Key Identifiers
- **Change**: `35373c0`: `deploy/local/scripts/stack-certs.ts` adds `subjectKeyIdentifier = hash` and `authorityKeyIdentifier = keyid, issuer` to the local stack's leaf certificates, which strict X.509 verification needs (Python 3.13+'s default context); `deploy/test/stack-certs.test.ts` checks it
- **Supersedes**: nothing stated. `env-human-access/code/code-summary.md` line 81 and `org-identity/code/code-summary.md` line 37 list `stack-certs.ts` without describing the extensions. One line: the local stack's certificates now carry both identifiers
- **Verified against**: `deploy/local/scripts/stack-certs.ts` at the base commit

### CI and the CLA workflow
- **Change**: `681e96f`, `c57f4dd`, `6d63adc`, `a311d12`: `cla.yml` records signatures on the `cla-signatures` branch (main takes pull requests only, ruleset 26326736), uses `soorma-ai/cla-assistant-action@48afceaf…` (`v2.6.1-node24`), and keeps `gnulib` on the allowlist (`#39` removed it as a throwaway test; `#41` restored it). `signatures/version1/cla.json` is deleted from main; `CLA.md` points at the branch. `ci.yml` gains comments naming the three required checks in ruleset 26326736. `5cd0534`: `pnpm/action-setup` 6.1.0 → 6.1.1 (SHA `73e46992…`)
- **Supersedes**: `wire-contract/code/code-summary.md` line 42 and D-CG-07 line 57 (CLA assistant v2.6.1 → `ca4a40a7…`). Now the soorma-ai fork at `48afceaf…`, branch `cla-signatures`. `wire-contract/code/code-summary.md` line 108 (`pnpm/action-setup v6.1.0`). Now v6.1.1
- **Verified against**: `.github/workflows/cla.yml` lines 36, 40, 42, 43; `.github/workflows/ci.yml` at the base commit. ci-image-job's statements about `ci.yml` (the `changes` job; `image-and-stack` needing it; four combined image checks; `build` skipping a push to main; `sbom-main`) hold at the base commit

### The wire contract: `contract-v0.1.0+core.2` text
- **Change**: `0405e2a` (tagged `contract-v0.1.0+core.2`): `credentials.md` and `renewAgentCredential`'s description say a token issued before a renewal stays valid until its own `expiresAt` unless revoked; `versioning.md` defines `+core.N` revisions (text only; any schema or operation change needs a new contract version); `CHANGELOG.md` records 0.1.0 as tagged on `c1e3d7f` and the two revisions. No schema or fixture changed
- **Supersedes**: `wire-contract/functional-design/business-rules.md` lines 24 and 34 ("within unreleased 0.1.0"): historical, now released. The token statement agrees with `agent-credentials/functional-design/business-rules.md` BR-CR-AC-06 ("Earlier tokens of a lineage stay valid until their own `exp`"); nothing is superseded there
- **Verified against**: `contract/conventions/credentials.md`, `contract/conventions/versioning.md`; the behaviour by TC-AC-053 in `packages/credentials/test/agent-records.test.ts` and `services/data-gateway/test/flows.test.ts`, at the base commit

### Documentation
- **Change**: `ea96012` (#29) rewrites `README.md` for new developers (what runs today, the M1 journey, getting started, a repository and documentation map, *What is not built yet*), with one-line link fixes in three other READMEs; `f8f691a` updates the four service READMEs' image lines
- **Supersedes**: ci-image-job's `code-summary.md` (`README.md`: the CI paragraph). Its claim still holds: the CI paragraph (lines 148 to 151) names the four images and the `aidlc-docs/`-only skip. No M1 baseline artifact describes the root README's content. One line: `README.md`'s *What is not built yet* names what M2 begins to build
- **Verified against**: `README.md` at the base commit

### Dependencies: the audit fix (`921feae`)
- **Change**: cross-spawn 7.0.6 → 7.1.2, semver 7.8.5 → 7.8.6, vite 8.3.5 → 8.4.2 (with rolldown 1.2.16 → 1.4.0 and its `@rolldown/binding-*`, `@oxc-project/types` 0.156.0 → 0.161.0, postcss 8.5.32 → 8.5.34, source-map-js 1.2.2 → 1.3.0, `napi-windows-process-start-time` 0.1.0 new, optional), minimatch's override 11.0.3 → 11.0.12 (with `@isaacs/nonrecursive-glob-match` 1.0.3 → 1.1.0); the DEPENDENCIES.md *Overrides* row updated. Root `package.json` unchanged. CI run 50246054719 green
- **Supersedes**: `wire-contract/code/code-summary.md` D-CG-16 line 66 (the override pins minimatch to 11.0.3). Now 11.0.12, against four advisories
- **Verified against**: `pnpm-workspace.yaml` `overrides`; `pnpm-lock.yaml`; `DEPENDENCIES.md` *Overrides* at the base commit

## Verified Without Change

Reused statements that bear on M2, checked against the code at the base commit and found true:
- **Services and faces** (`inception/application-design/services.md`, `application-design.md` line 38): S1 `org-gateway`, S2 `control-gateway`, S3 `data-gateway` (bootstrap and renewal; no envelope), S4 `event-ingest`. The contract's operations match: org-gateway 5, control-gateway 6, data-gateway 2, event-ingest 2
- **Packages**: `components.md` lists P1 to P11; the four later packages (`agent-identity`, `env-store`, `jcs`, `service-kit`) are each described by later unit artifacts (9, 16, 11 and 6 construction artifacts respectively)
- **The accepted-identifier set** (`env-human-access/functional-design/domain-entities.md` *Accepted-Identifier Set*; BR-ACC-01): exactly nine plane-declared identifiers, `packages/registry/src/accepted.ts`, matched literally
- **The human-only class** (`authority-evaluation/functional-design/business-rules.md`, U3 D-AE-03): three permissions, `packages/authority/src/human-only.ts`, one definition imported by the registration check
- **The origin table and O12** (U3; GAP-INT-007, GAP-AE-001 work-arounds): `packages/authority/src/origin.ts`; `contract/conventions/pre-release.md` statements 5 and 9
- **The envelope-free attribution rule** (U7 D-ET-07): `packages/env-store/migrations/0004` and `0005` name exactly `exchangeBootstrap` and `renewAgentCredential`
- **The environment store's migrations**: `0001` to `0006`, as M1's artifacts name them
- **#28's work-around** (D-AC-17): the internal revocation read writes no attribution record, `packages/credentials/src/revocation.ts` line 9
- **#31's work-around** (D-ET-09): S4 writes the attribution record in its own transaction before delivery, `services/event-ingest/src/edge/edge-handlers.ts` line 115
- **S3's closure** (agent-credentials NP-AC-10, `nfr-design/logical-components.md` line 39): never `@soorma/org-identity`, `@soorma/identity-resolution` or `@soorma/authority`; CI's S3 image check forbids the three
- **Two infrastructure-design sentences read as mislabels but are not**: `agent-credentials/infrastructure-design/infrastructure-design.md` line 59 ("`services/data-gateway/Dockerfile`: S2's two stages") and `event-transport/infrastructure-design/infrastructure-design.md` line 61 ("`services/event-ingest/Dockerfile`: S3's two stages") mean "the same two stages as S2's" (or S3's); each goes on to name S3's (or S4's) own workspaces, matching the Dockerfiles' headers

The check is targeted: statements that bear on M2's requirements or on the delta, as
reverse-engineering.md's *As-Built Context* directs ("where it bears on a decision, verify
it"). Later stages verify further statements as they rely on them, and add any contradiction
below.

## Carried as Context

Open obligations in the sources, listed and not adopted:
- M1 GAP-INT-003 (soorma-prd#13), GAP-INT-006 (#24), GAP-INT-007 (#25), GAP-INT-009 (#28), GAP-AE-001 (#30), GAP-ET-001 (#31): open, worked around (m1-walking-skeleton `aidlc-state.md`, *PRD Specification Gaps*). This initiative carries them (`aidlc-state.md`)
- M1 GAP-INT-008 (soorma-prd#27): M1's register reads Open, but #27 closed on 2026-11-22, answered by PF v1.4 §25 (this initiative's coverage map, *Carried from M1*). A stale row in a complete initiative's record, not a statement about code
- M1's *Carried to Build and Test* residuals and *To the first hosted deployment* items (m1-walking-skeleton `aidlc-state.md`): replication and backups, per-principal limits on S2, registration bounds
- ci-image-job's follow-ups (its `aidlc-state.md`): Dependabot `target-branch: dev`; parallel image legs when a fifth service is added. M2 may add services, so the second bears on Application Design

## Corrections

None found at this stage. No reused statement checked above is contradicted by the code at the
base commit; every difference found is explained by the delta and recorded under *Delta
Analysis*. Later stages add any correction here: {artifact}, {section}: {what the code shows}
({stage}, {date}).
