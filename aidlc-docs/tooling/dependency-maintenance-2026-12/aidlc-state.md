# AI-DLC State Tracking

## Project Information
- **Project**: soorma-core: dependency maintenance, 2026-12 (the open Dependabot pull requests, #49 to #59)
- **Project Type**: Brownfield
- **Start Date**: 2026-12-19T22:26:34Z
- **Current Stage**: COMPLETE. Build and Test approved (RV10-Q1 A); #73 merged into main as 08dba2ea0925d7aceea97ab7d4bc854d82d81ca0 (2026-12-20T07:49:06Z); main's push run 50598359187 success; dev fast-forwarded to main; Operations: placeholder
- **Milestone**: none (no slice brief). Maintenance between M2 stages; M2 (platform/m2-self-learning-loop) is paused mid-Construction and is not touched
- **Specification**: the human's request (audit.md, first entry) and the open Dependabot pull requests
- **Requirements depth**: Minimal

## Workspace State
- **Existing Code**: Yes
- **Programming Languages**: TypeScript (Node 26.13.0, ESM), YAML (GitHub Actions, Compose), Dockerfiles
- **Build System**: pnpm 12.18.0 workspace, tsc
- **Project Structure**: Monorepo (services/, packages/, seams/, contract/, tools/, deploy/, e2e/)
- **Reverse Engineering Needed**: No: scope read in full (see ## Reverse Engineering Status)
- **Earlier initiatives**: tooling/ci-image-job (complete @ 596376c, per its aidlc-state.md); platform/m1-walking-skeleton; platform/m2-self-learning-loop (in progress, paused; not read)
- **Workspace Root**: . (repo root: soorma-core)

## Code Location Rules
- **Application Code**: . (repo root; NEVER in aidlc-docs/)
- **Documentation**: aidlc-docs/tooling/dependency-maintenance-2026-12/ only
- **Structure patterns**: See code-generation.md Critical Rules
- **Path Convention**: All paths are relative to repo root; never use absolute or machine-specific paths

## Reverse Engineering Status
- **Mode**: Not needed: scope read in full
- **Analyzed at**: 6f591cc3f261e4f4fad30d48b968144724d09133 (dev after the fast-forward; equal to origin/main)
- **Files**: .github/workflows/ci.yml, .github/dependabot.yml, package.json, pnpm-workspace.yaml, .node-version, DEPENDENCIES.md, packages/org-identity/package.json, packages/service-kit/package.json, services/org-gateway/package.json, services/control-gateway/package.json, services/data-gateway/package.json, services/event-ingest/package.json, services/org-gateway/Dockerfile, services/control-gateway/Dockerfile, services/data-gateway/Dockerfile, services/event-ingest/Dockerfile, deploy/local/scripts/db-test.ts, deploy/test/postgres-pin.test.ts, deploy/test/base-image-pin.test.ts, tools/checks/register.ts, CONTRIBUTING.md
- **Confirmed**: at the Requirements Analysis approval point, 2026-12-20T02:45:11Z (DMR3-Q2 A)
- **Exception, confirmed (DMR3-Q2 A)**: pnpm-lock.yaml (2,911 lines) is generated, not read in full. It changes only by `pnpm install`, and is proved by `--frozen-lockfile`, the register and licence checks, and `pnpm audit`. Read in part: the cross-spawn, minimatch and fastify entries at HEAD and on the Dependabot branches
- **Read in part, added only if the PostgreSQL bump is applied (RA-Q4 B)**: deploy/local/compose.yaml, README.md (line 101), packages/env-store/README.md (line 5). README.md lines 60 to 220 were read for the local gate
- **Reason**: every open Dependabot pull request changes only dependency manifests, the lockfile, image pins and CI action pins; their companion edits fall in DEPENDENCIES.md, the Dockerfiles' header comments, and (PostgreSQL only) the pin sites the pin test names. No application source changes

## PRD Intake
- **Status**: Not applicable: no slice brief or PRD names this work; the request is the specification (as tooling/ci-image-job). Other workspace roots (soorma-prd) were not scanned: they are out of bounds for this round. Reported to the human as a conflict with workspace-detection.md Step 0.4

## Extension Configuration
| Extension | Enabled | Decided At | Notes |
|---|---|---|---|
| security-baseline | Yes | Requirements Analysis (RA-Q8 A2) | Opted in — deployment: local-only |
| pr-checkpoint | No | Requirements Analysis (RA-Q9 B) | |
| qa-test-cases | No | Requirements Analysis (RA-Q10 B) | |
| tickets | No | Requirements Analysis (RA-Q11 C) | |
| soorma-platform-invariants | No | Requirements Analysis (RA-Q12 B) | |

## Carried Security Obligations
| Rule | Clause | Owed by |
|---|---|---|
| SECURITY-01 | Encryption at rest using a managed key service or customer-managed keys; storage resources, object storage and database instances with encryption at rest | The first hosted deployment |
| SECURITY-02 | Load balancer access logs to a persistent store; API gateway logs to a centralized log service | The first hosted deployment |
| SECURITY-03 | Log output directed to a centralized log service | The first hosted deployment |
| SECURITY-07 | Private subnets without direct internet gateway routes (through a NAT gateway); private endpoints for cloud service access | The first hosted deployment |
| SECURITY-10 | A Software Bill of Materials for production deployments | The first hosted deployment |
| SECURITY-14 | Security event alerting; log integrity (append-only or tamper-evident, no self-deletion); log retention of at least 90 days | The first hosted deployment |

## Deferred Questions
None.

## Deferred Updates
| ID | Pull request | Update | Deferred to | Reason | Status |
|---|---|---|---|---|---|
| DU-1 | #51 | postgres 18.6 to 19.0 (a major) | Its own initiative, after M2 | RA-Q4 A: no advisory drives it; companion edits across CI, db:test and docs; M2 may assume 18 (requirements.md, *Deferred Updates*) | Open |

## Follow-ups
- The fastify-pin coupling (RA-Q5 X): requirements.md, *Follow-ups* 1
- #56 stays open after the merge, for the human to close
- The leftover branch `dependabot/docker/services/org-gateway/distroless/nodejs26-debian13-33c86a6`: the human's call
- RA-Q6 A permits a read-only lookup on docker-library/repo-info in group C (FR-04)
- Inference, outside this initiative: running `pnpm stack:up` again on a live stack appears to empty org-db's secrets (org.sh L27 and subpath mounts): requirements.md, *Follow-ups* 6
- The 26.13.0 toolchain (.node-version, engines, README.md L82, org-gateway README L25, configuration.test.ts) moves to a patched Node in its own change (DMR7-Q2 D): requirements.md, *Follow-ups* 7
- TC-AR-059 runs at about 94% of its 30 s budget locally (28332 ms on group B's images; CI 15406 ms), for its owning unit, U5 agent-registration: requirements.md, *Follow-ups* 8
- After the merge (2026-12-20T07:50 to 07:51Z), Dependabot opened #74 against dev: fastify 5.12.8 to 5.12.9, whose release notes list a fixed denial-of-service vulnerability. fastify 5.12.8 is the version @nestjs/platform-fastify 12.6.3 pins, so #74 alone splits the tree (Follow-ups 1); it needs a platform-fastify release pinning 5.12.9 or a recorded override: the human's decision
- #50, retargeted to dev by Dependabot, now proposes distroless 98f3e55 to 1999add (uploaded 2026-12-17, inside the 7-day cooldown until 2026-12-24T20:55:48Z); its body says Dependabot could not apply the cooldown (no publication date from the registry): not to be merged before then; the human's decision

## Execution Plan Summary
- **Plan**: inception/working/execution-plan.md (session artifact, git-ignored; its decisions are recorded here and in audit.md)
- **Unit**: one, `dependency-bumps`, landed as four commit groups on dev in the order A, B, C, D (RA-Q2 A)
- **Stages to Execute**: Construction Phase Initialization; Unit Initialization and the L1 Domain Coverage Gate (expected non-applicable); Code Generation Parts 1 and 2; Build and Test (minimal)
- **Stages to Skip**: Reverse Engineering (scope read in full, DMR3-Q2 A); User Stories (DMR3-Q1 A); Application Design (no new component); Units Generation (one unit); Functional Design (no data model or business logic); NFR Requirements (NFR-01 to 06 already stated; stack fixed); NFR Design (NFR Requirements skipped); Infrastructure Design (no new resource: digests and pins swap in place)
- **Per-group gates** (WP-Q1 A, WP-Q2 A; NFR-04 amended 2026-12-20): A, Gates 1 and 2; B, Gate 1 and the four image builds with their image-packages checks, no stack run; C, Gates 1 and 2; D, Gate 1 (code-generation.md Step 2)
- **Stops**: the plan's approval (now); Code Generation Part 1's approval; after each group's green dev run (A, B, C, D; D's is also Code Generation's completion); in C, before any edit if a digest is inside the cooldown or its provenance can't be found; Build and Test (the dev to main pull request green); after the human's merge
- **Network for later rounds**: execution-plan.md, *Network Access Later Rounds Need*, rows N1 to N14
- **Approved**: 2026-12-20T02:52:39Z (DMR4-Q1 A), with WP-Q1 A (Gate 1 in full for C and D), WP-Q2 A (group B builds all four images with their image-packages checks), WP-Q3 A (group D confirms each action SHA against its tag and its release past the cooldown, read only)

## Stage Progress
### 🔵 INCEPTION PHASE
- [x] Workspace Detection (2026-12-19T22:26:34Z): brownfield; scope read in full; dev fast-forwarded to 6f591cc and pushed
- [ ] Reverse Engineering: SKIPPED (scope read in full, confirmed DMR3-Q2 A; see ## Reverse Engineering Status)
- [x] Requirements Analysis (minimal): answers received 2026-12-19T23:11:48Z (RA-Q1 to Q4 A; Q5 X; Q6, Q7 A; Q8 A2; Q9, Q10 B; Q11 C; Q12 B); requirements.md (FR-01 to 08, NFR-01 to 06, DU-1, follow-ups); approved 2026-12-20T02:45:11Z (DMR3-Q1 A)
- [ ] User Stories: SKIPPED (DMR3-Q1 A: dependency maintenance; no user-facing change)
- [x] Workflow Planning: execution plan approved 2026-12-20T02:52:39Z (DMR4-Q1 A; WP-Q1 A, WP-Q2 A, WP-Q3 A)
- [ ] Application Design: SKIP (no new components)
- [ ] Units Generation: SKIP (one unit, `dependency-bumps`, in four commit groups)

### 🟢 CONSTRUCTION PHASE (unit: dependency-bumps)
- [x] Construction Phase Initialization: security-baseline.md loaded; prd-gap-classification.md not loaded (PRD Intake not applicable; no contract-backed question)
- [x] Unit Initialization (dependency-bumps): security-baseline.md loaded
- [x] L1 Domain Coverage Gate (dependency-bumps): non-applicable (no L1 domain source: no PRD, no data model or entity change)
- [ ] Functional Design: SKIP
- [ ] NFR Requirements: SKIP
- [ ] NFR Design: SKIP
- [ ] Infrastructure Design: SKIP
- [x] Code Generation Part 1 (plan): construction/working/dependency-bumps-code-generation-plan.md (29 steps, groups A to D); approved 2026-12-20T03:07:40Z (DMR5-Q1 A; CGP-Q1 A, CGP-Q2 A, CGP-Q3 A)
- [x] Code Generation Part 2 (groups A, B, C, D): all four groups on dev: A 4da6636 (run 50578570413), B 5661ee9 (run 50580575701), C 818f10d (Node 26.15.0, run 50591351987), D 27a766e (run 50593108751), each green; approved 2026-12-20T07:00:07Z (DMR9-Q1 A)
- [x] Build and Test (minimal): construction/build-and-test/ (build, unit, integration and e2e instructions; summary: 17 runs, every failure with its cause; open obligations: 0 deferred questions, DU-1, 6 carried security rules); Step 1a passed; README links it; pull request #73 (head 55771b4) green and CLEAN, merged as 08dba2e (2026-12-20T07:49:06Z); main's run 50598359187 success (SBOM for main's commit success); approved (RV10-Q1 A)

### 🟡 OPERATIONS PHASE
- [ ] Operations: placeholder, not applicable

**Initiative complete** (2026-12-20). Open after it: DU-1 (#51), and the follow-ups below and in requirements.md; #74 (fastify 5.12.9, a security fix, blocked by the fastify-pin coupling) and #50 (distroless 1999add, inside the cooldown) for the human
