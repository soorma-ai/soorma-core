# Code Summary: U3 `identity-control`

**Unit**: U3 `identity-control` (for #63). The Identity control face: S2's `registerHuman` and S1's
internal write behind it, M2's permission vocabulary and the `grant:human` ceiling with family
validity, the human-only class first on agent registration, the grant-provenance read, and the
per-operation contract version gate with the server's version `0.2.0` (DO-4).
**Built against**: ID @ `prd-identity-v1.1` (`f16e179`); PF @ `prd-platform-foundations-v1.4`
(`3bba87f`); U1 as merged at `6f591cc`; U2 as merged at `4e98015`
**Design**: Functional Design, NFR Requirements and QA enrichment, merged in soorma-core PR 82
(`0404cee`). NFR Design and Infrastructure Design skipped (IC-Q10 A)
**Plan**: `construction/working/identity-control-code-generation-plan.md` (git-ignored), groups G1 to
G5. Part 1 decisions CG-IC-A1 to A6, all A (RV88); cadence CG-IC-A1 A (stop after each group).

Application code is in the repository root, never under `aidlc-docs/`.

## Groups

Each group is one commit, pushed to `dev`, with its CI run on that commit. The SHAs and run IDs are
copied from `git log 0404cee..301c310` and `gh run list --branch dev`.

| Group | Commit | CI run (push) |
|---|---|---|
| G1: the server's version `0.2.0` and the per-operation version gate (DO-4) | `2092a814ed0fc7abcbbf23c4f1fea44706039b7f` | 51178970280, success |
| G2: M2's permissions, the grant ceiling with family validity, human-only first, grant provenance | `ca9f7fa0d61c27fb7909f9bdf3f8976086cc66c2` | 51191281364, success |
| G3: S1's org store (`0002_human_registration.sql`) and the internal `registerHuman` write | `e205d2cb8181ad4212f7b0b0d9dcc6ad9f9af66c` | 51211453339, success |
| G4: S2's `registerHuman` and the contract additions, monitoring, the e2e | `339d9b524709a756a42abd9679b476b91fc91885` | 51222293370, success |
| G4.12, G4.13: `UnmetCondition`'s shape (RV93-Q1 A, RV93-Q2 A); TC-IC-002's grant of `trace:read` | `301c3102f5ed692d6a29d8080bb9163335a9e594` | 51271927841, success |
| G5: these records, then the code PR | this commit | — |

**Gates.** G1 to G4 each passed the plan's §4 gate, every command in the foreground with its exit code
recorded: the frozen install with `pnpm-lock.yaml` unchanged; `check:deps`, `check:workflows`, `build`,
`lint`, `format:check`, `check:code`, `check:secrets`, `check:breached`, `check:generated`,
`check:contract`; `pnpm test` against `pnpm db:test` through a wrapper that never writes the database
URL to disk; `pnpm audit --audit-level moderate`; the images a group reaches, each with its
`image-packages` check (all four at G1, S2 at G2, S1 at G3, S1 and S2 at G4 and G4.12); the stack
(`stack:init`, `stack:up`, `stack:smoke`), then a fresh stack with `test:e2e`, the logs and
`compose down -v`. At G4.12 the local suite was 150 files passed, 10 skipped; 2112 tests passed, 33
skipped; `test:e2e` 4 files passed (`agent-credentials`, `agent-registration`, `event-transport`,
`human-registration`), 1 skipped (`perf/stack-latency`). At G1 the only red gate step was e2e
TC-AR-059's timeout, recorded as environment (Docker Desktop for Mac). Red gate runs were fixed as plan
steps or before the commit: G1.5a (a lint error in G1's own test); G4.11 (the e2e typecheck refusing
decorators through `org-identity`'s index; the e2e imports the hasher modules directly).

**Stops for the human**: CG-IC-A7 and RV90-Q1 (G2, TC-IC-015's malformed members); RV92-Q1 (G3, S2's
request identifier at S1); RV93-Q1 (G4's verification, `UnmetCondition`'s shape); RV93-Q2 (G4.12, G4's
own test pinning the plain string); after each group, the planned review (CG-IC-A1 A).

## Files

Created and modified files are in the commits above (`git diff --stat 0404cee 301c310`, 84 files outside
`aidlc-docs/`). In summary:
- **Contract**: `control-gateway.openapi.yaml` (`registerHuman`, `POST /humans`, `x-soorma-since: 0.2.0`;
  `RegisterHumanRequest`, closed; `RegisteredHuman`, open; the `Conflict` text); `conventions/components.openapi.yaml`
  (`EnrollmentMaterial`, moved from S1's document, shape unchanged, CG-IC-A6 A; `UnmetCondition` with its
  first value); `org-gateway.openapi.yaml` (`EnrollmentMaterial` as a `$ref`); `conventions/errors.md`
  (registration's human-only class over both sets; step 11's ceiling); `scripts/checks/sides.ts`;
  `CHANGELOG.md`; `generated/*.ts`; fixtures `fixtures/0.2.0/control-gateway/` (6)
- **New packages code**: `packages/service-kit/src/http/operation-versions.ts` (the gate);
  `packages/registry/src/ceiling.ts` (`checkGrantCeiling`, `FamilyValidity`, the plane-not-built wiring)
  and `grants.ts` (`grantProvenance`); `packages/org-identity/migrations/0002_human_registration.sql`
- **Modified packages code**: `service-kit` (`problems.ts`'s constants, `contract-validator.ts`, the
  `internal-request.ts` comment); `registry` (`accepted.ts`: `accept`, M2's 22 identifiers, the two
  families); `authority` (`human-only.ts`, `registration.ts`, `evaluate.ts`); `org-identity`
  (`OrgIdentity.registerHuman`, `ports.ts`, `sql.ts`)
- **Services**: S1 `org-gateway` (the internal `POST /humans`; the edge check); S2 `control-gateway`
  (`registerHuman`; `grant`'s step 11; `org-level.ts`'s write with its own deadline; `runtime.ts`, `main.ts`,
  `settings.ts`, `security-log.ts`, `contract-validator.ts`); S3 `data-gateway` and S4 `event-ingest`
  (the edge checks)
- **Monitoring**: `deploy/monitoring/alerts.yaml` (`grant-ceiling-refused-repeated`,
  `human-registration-refused-repeated`; none on `human.registered`), `dashboard.yaml` (three panels)
- **New tests**: `operation-versions.test.ts`; `accepted.test.ts`, `ceiling.test.ts` (registry);
  `human-only.test.ts`; `register-human.test.ts`; S2 `ceiling.test.ts` and `registration-human.test.ts`;
  `contract/test/control-gateway-human.test.ts`; `e2e/human-registration.test.ts`
- **Modified tests**: §3's E-1 to E-24 below, and additions to `registry.test.ts`, `store.test.ts`,
  `registration.test.ts` (authority and S2), `internal.test.ts`, `logs-and-timing.test.ts`,
  `org-level.test.ts`, `logs.test.ts`, `isolation.test.ts`, `errors-m2.test.ts`

There is no new dependency: `pnpm-lock.yaml` is unchanged at every gate.

## Changes to Earlier Units' Code, Tests and Configuration

Every change to an M1, U1 or U2 test, helper or script, with its class (code-generation.md *Changes to
an Earlier Unit's Tests*): 1, an exact list gains an entry; 2, more is checked, nothing removed; 3, a
value replaced, removed, relaxed or narrowed, each approved before it was made (CG-IC-A3 A for E-1 to
E-21; RV93-Q1 A for E-24). E-22 and E-23 were found in Part 2 and added to the plan before the edit.
No other earlier assertion changed.

| # | Group | File | Before | After | Class |
|---|---|---|---|---|---|
| E-1 | G1 | `packages/perimeter/test/problems.test.ts`:54 | `CONTRACT_VERSION` `'0.1.0'` | `'0.2.0'` | 3 (DO-4) |
| E-2 | G1 | same:55 | `SUPPORTED_VERSIONS` `['0.1.0']` | `['0.1.0', '0.2.0']` | 1 |
| E-3 | G1 | `services/control-gateway/test/flows.test.ts`:471 | Response header `'0.1.0'` | `'0.2.0'` | 3 |
| E-4 | G1 | `services/org-gateway/test/edge.test.ts`:59 | Response header `'0.1.0'` | `'0.2.0'` | 3 |
| E-5 | G1 | same:149 | Unaccepted versions `['0.2.0', '']` | `['9.9.9', '']` (`0.2.0` is accepted; one cause kept) | 3 |
| E-6 | G1 | same:157, 179 | `supportedVersions` `['0.1.0']` | `['0.1.0', '0.2.0']` | 1 |
| E-7 | G1 | `services/data-gateway/test/refusals.test.ts`:68, 514 | Response header `'0.1.0'` | `'0.2.0'` | 3 |
| E-8 | G1 | `services/event-ingest/test/refusals.test.ts`:157 | `supportedVersions` `['0.1.0']` | `['0.1.0', '0.2.0']` | 1 |
| E-9 | G1 | `services/event-ingest/test/flows.test.ts`:51 | Response header `'0.1.0'` | `'0.2.0'` | 3 |
| E-10 | G1 | `deploy/local/scripts/smoke.ts`:852 | Expected header `'0.1.0'` | `'0.2.0'` | 3 |
| E-11 | G2 | `packages/registry/test/registry.test.ts`:46 | The exact accepted set: nine | M2's 22 | 1 |
| E-12 | G2 | same:13, 59 to 61 | `isAcceptedIdentifier`; "every human-only permission is accepted" | removed (BR-IC-03); "every **flat** human-only permission except `memory:inspect` is `flat` by `accept`"; lines 60, 61 as `accept(...).kind === 'unknown'`, same values | 3 |
| E-13 | G2 | `packages/authority/test/evaluate.test.ts`:319 | The exact human-only class: three | the eight flat identifiers, still frozen | 1 |
| E-14 | G2 | same:304 to 314 | TC-AE-026's loop over three | over eight, unedited | 2 |
| E-15 | G2 | `services/control-gateway/test/registration.test.ts`:194 to 207 | "unknown_permission in either set, before the human-only class"; `both` case with `grant:human` | "…after the human-only class"; `both` drops `grant:human`, still `unknown_permission` with both pointers; a new TC-IC-007 case for human-only first | 3 |
| E-16 | G2, G4 | `services/control-gateway/test/logs.test.ts`:130 to 163 | The exact event list; each event's flow | gains `grant.ceiling_refused`, `human.registered`, `human.registration_refused`; the setup drives a ceiling refusal and three registrations | 1, 2 |
| E-17 | G3 | `packages/org-identity/test/store.test.ts`:208 | `['0001_init']` | `['0001_init', '0002_human_registration']` | 1 |
| E-18 | G3 | same:104 to 140, 153 to 163 | Inserts into every table; no DELETE on three tables | both add `org_attributions` | 2 |
| E-19 | G3 | `services/org-gateway/test/support.ts` | — | adds `internalPost` (signed, with a body); nothing existing changes | helper |
| E-20 | G2, G4 | `services/control-gateway/test/support.ts` | `gateway()`; `StubOrgLevel` | an optional FamilyValidity wiring, default the plane-not-built wiring; `StubOrgLevel.registerHuman` | helper |
| E-21 | G4 | `contract/test/versions.test.ts`:75 to 82 | Every operation of the four M1 surfaces is `0.1.0` | every operation whose id is one of M1's 15 is `0.1.0`, all 15 found; `registerHuman` is `0.2.0` | 3 (narrowed) |
| E-22 | G4 | `contract/test/control-gateway.test.ts`:58 to 65 | S2's exact operations: four and U5's two | gains `registerHuman /humans` | 1 |
| E-23 | G4 | `services/control-gateway/test/isolation.test.ts`:70 to 73 | S2's exact contract paths | gains `/humans`, asserted a registered POST route | 1 |
| E-24 | G4.12 | `contract/test/primitives.test.ts`:15 to 34 | `UnmetCondition` is `{description, type: 'string'}`; title "…so UnmetCondition is a plain open string" | `{description, anyOf: [{enum: ['principal_exists']}, {type: 'string'}]}`; the Problem checks and the empty-enum case unchanged; title "…so UnmetCondition took the open-enumeration shape with its first value" | 3 (RV93-Q1 A) |

**Earlier units' code** changed, each with its red test: `accepted.ts`, `human-only.ts`, `evaluate.ts`,
`registration.ts`, S2's `edge-handlers.ts`, `runtime.ts`, `main.ts`, `org-level.ts`, `settings.ts`,
`security-log.ts`, `contract-validator.ts`; the four services' edge checks and `problems.ts`; S1's
`internal.module.ts` and `org-identity`; `internal-request.ts` (a comment only, NFR-IC-12).

## Answers Made During Part 2, With Their Effect

| Answer | Effect |
|---|---|
| CG-IC-A7 A (RV90) | TC-IC-015's malformed members (`memory:approve:Tax`, `memory:approve:`, `eval:reference:1x`) are refused `malformed_request` at `/permissions/1` by U1's `PermissionIdentifier`, before acceptance, no plane asked; the schema-valid ones (`memory:approve:tax:x`, a 65-letter parameter) are `unknown_permission`, no plane asked |
| RV90-Q1 A | The CG-IC-A7 A pointer notes made at once: `business-rules.md` BR-IC-03 and the misuse row; `test-specs-narrative.md` TC-IC-015 |
| RV92-Q1 A | S2's request identifier travels to S1 as the query `requestId` (a UUID, S2's `Soorma-Request-Id`) in the signed target, not in the closed body; BR-IC-28 records it; a pointer note at BR-IC-22 |
| RV93-Q1 A | `UnmetCondition` takes NFR-WC-06's shape with its first value, as CG-WC-A1 A set at U1: `anyOf [{enum: [principal_exists]}, {type: string}]`, U1's description sentence restored; E-24; a CHANGELOG row (versioning.md row 2) |
| RV93-Q2 A | G4's own `control-gateway-human.test.ts`:70, which pinned the plain string, asserts that `principal_exists` is in `anyOf[0].enum` |

## Decisions Settled in the Plan (§6)

Each is technology under `prd-gap-classification.md`: decided, recorded, built. None is a
specification gap or a contract-backed question.
1. The human-only prefixes are in `human-only.ts` beside the flat list; P4's family table names the same
   prefixes; a test asserts they agree, since P4 may not depend on P3.
2. `DomainName`'s pattern is held in P4 and asserted equal to the contract's.
3. The version gate reads `x-soorma-since` from each service's loaded contract once at start-up; an
   operation with no marker stops the service from starting.
4. `checkRegistrationRequest` keeps `humanOnly` and adds `humanOnlyDeclared`.
5. Log reasons: `human_only_in_declaration`; `grant.ceiling_refused` with `no` or `no_answer`;
   `human.registration_refused` with `authority_denied` or `principal_exists`.
6. S1's internal answer is `200` with `{outcome: 'created' | 'principalExists', …}`.
7. The step-11 text in `errors.md` is a new sentence, so U1's verbatim assertion holds.
8. The migration is `0002_human_registration.sql`.
9. S2's request identifier is in the signed target (RV92-Q1 A).
10. S1's refusals on `registerHuman`: over 4 KiB or a registrar not active is M1's 401
    `credential_refused`; outside the closed shape is 400 `malformed_request`; each logged
    `internal.call_refused`; S2 treats every one as `unavailable`.
11. `UnmetCondition`'s shape (RV93-Q1 A, RV93-Q2 A).

Choices made in G4 and reported at its stop: org-gateway's `EnrollmentMaterial` stays request side as a
`$ref`; `RegisteredHuman.state` is an open enumeration; `parseRegistered` refuses an S1 answer for
another principal or organization; S1 down logs `orglevel.unavailable` only, as M1's other S1 calls;
S2's write to S1 has its own 5 s deadline (`S1_REGISTER_DEADLINE_MS`, NFR-IC-08) within M1's eight
shared permits.

## Honest Gaps

- **G2's NFR-IC-17 S2 log test had no behavioural red.** It was written with the flow it checks; its
  first run failed only on a key the test itself missed (`requestId`), then passed.
- **TC-IC-015's cases had no red under CG-IC-A7 A.** U1's schema and G2.1's `accept` already refused
  them as the answer words it; TC-IC-003 (a well-formed member is asked) is the control.
- **The e2e seeds its own Admin R, not H.** H's handover material is single use and
  `agent-registration.test.ts` consumes it, and Vitest fixes no file order. R is seeded as the stores'
  owners, as U6's `agent-credentials-support.ts` seeds: a `pending` principal with material hashed by
  M1's `SecretHasher` and a configured grant of `grant:human` and `human:manage` in E. R then follows
  M1's own path (first authentication, sign-in, E's credential). The e2e sends `registerHuman` with
  its own HTTPS call declaring `0.2.0`, since `stack-client.ts`'s `call()` declares `0.1.0`.
- **The e2e had no red of its own**: a stack is built only from the current code. Its red is G4.3's
  (no route, 404).
- Guards that passed before the change, by design: a read to S1 still ends at 2 s (NFR-IC-08); a body
  over 16 KiB is refused by Fastify before routing.

## Where the Rules Are

| Rule | Where |
|---|---|
| Vocabulary, families, `accept` (BR-IC-01 to 03, 05) | `packages/registry/src/accepted.ts` |
| The human-only class (BR-IC-04, 07) | `packages/authority/src/human-only.ts`, `registration.ts`; S2 `registerAgent` |
| The ceiling and family validity (BR-IC-09 to 13) | `packages/registry/src/ceiling.ts`; S2 `grant` step 11; `runtime.ts`'s wiring |
| Grant provenance (BR-IC-14) | `packages/registry/src/grants.ts` |
| `registerHuman` at S2 (BR-IC-17 to 21, 25 to 27) | S2 `edge-handlers.ts`, `org-level.ts`, `settings.ts` |
| S1's write and records (BR-IC-22 to 24, 28 to 31) | `packages/org-identity` (`registerHuman`, `0002`), S1 `internal.module.ts` |
| The version gate (BR-IC-32; DO-4) | `packages/service-kit/src/http/operation-versions.ts`; the four edge checks |
| Logs and alerts (BR-IC-33; NFR-IC-13, 17) | `security-log.ts` (S1, S2); `deploy/monitoring/` |

## Test Cases (QA traceability)

No TC is renumbered.

| TC | Automated in | Group | Left for a later unit |
|---|---|---|---|
| TC-IC-001 | `register-human.test.ts` (S1); `registration-human.test.ts` (S2); `e2e/human-registration.test.ts` | G3, G4 | — |
| TC-IC-002 | `register-human.test.ts` (the domain); `e2e/human-registration.test.ts` (enrolls, signs in, granted `trace:read`, E's credential) | G3, G4 | Build and Test reruns the e2e |
| TC-IC-003 | registry `ceiling.test.ts`; S2 `ceiling.test.ts` | G2 | U6, U8: the real planes |
| TC-IC-004 | S2 `registration.test.ts` | G2 | — |
| TC-IC-005 | `registration-human.test.ts` | G4 | — |
| TC-IC-006 | `registration-human.test.ts` | G4 | — |
| TC-IC-007 | `human-only.test.ts`; `evaluate.test.ts`; authority `registration.test.ts`; S2 `registration.test.ts` | G2 | — |
| TC-IC-008 | registry `ceiling.test.ts`; S2 `ceiling.test.ts` | G2 | U6, U8 |
| TC-IC-009 | `accepted.test.ts`; S2 `ceiling.test.ts` | G2 | — |
| TC-IC-010 | `register-human.test.ts`; the e2e (the material reused: 403) | G3, G4 | — |
| TC-IC-011 | `control-gateway-human.test.ts` (schema); `registration-human.test.ts` | G4 | — |
| TC-IC-012 | S2 `ceiling.test.ts` | G2 | — |
| TC-IC-013 | `register-human.test.ts` (S1); `registration-human.test.ts` (S2); the e2e (409, no material) | G3, G4 | — |
| TC-IC-014 | `registration-human.test.ts`; the gate's unit half in `operation-versions.test.ts` (TC-WC-007) | G1, G4 | — |
| TC-IC-015 | `accepted.test.ts`; S2 `ceiling.test.ts` (as CG-IC-A7 A) | G2 | — |
| TC-IC-016 | `registry.test.ts`; S2 `isolation.test.ts` (E2's grant not returned in E) | G2 | U6, U8 read it (DO-10) |
| TC-IC-017 | `register-human.test.ts`; E's record under TC-IC-001 in `registration-human.test.ts`; the e2e (both rows) | G3, G4 | — |
| TC-IC-018 | S2 `ceiling.test.ts` | G2 | — |
| TC-IC-019 | `org-gateway/test/internal.test.ts` | G3 | — |
| TC-IC-020 | `register-human.test.ts`; `internal.test.ts` | G3 | — |

U1's carried cases (DO-4): TC-WC-002 runtime half (G1.2), TC-WC-006 (G1.4), TC-WC-007 (G1.5, G4.8).

## Carried Forward

- **DO-4 discharged** by G1 (the constants, the gate in all four services, an M1 operation accepting
  both versions) and G4 (TC-IC-014: `registerHuman` refuses `0.1.0`). Every later unit inherits the gate.
- **DL-1, for Build and Test**: a `registerHuman` whose answer is lost after S1 committed leaves the
  principal `pending` with material nobody holds; a retry is `principal_exists`. Proved in
  `registration-human.test.ts` (BR-IC-27: E's store failing after S1). Recovered by reset, a later
  milestone (ID FR-012).
- **DO-10 open** for U6 and U8: which grant a provenance record captures. `grantProvenance` returns
  every grant holding the permission, ordered.
- **The seam: `PLANE_NOT_BUILT`** (`packages/registry/src/ceiling.ts`; `wiringUntilPlanes()` in S2's
  runtime) gives no answer for any family member until U6 (Memory) and U8 (Eval) wire their
  `FamilyValidity`; a family grant is `unavailable` until then, never a pass. An unwired family stops
  S2 from starting.

## L1 and Invariant Coverage

- `functional-design/l1-coverage-matrix.md`: 14 rows `Verified` (1, 3 to 9, 12, 14, 16 to 19); 2 rows
  `Implemented` (10, 13), U3's part green with the test implementation and the real planes' answers
  U6's and U8's; 3 N/A (2, 11, 15); Missing 0.
- `functional-design/invariant-coverage-matrix.md`: I1 to I10 `Implemented` with their targets, as the
  invariants extension directs at Code Generation; I11 N/A.

**I8, the packaging table confirmed** against the built code: every row's capability is in soorma-core
and core (registration with material; the ceiling with family validity; the human-only class; the
organization-level record; grant provenance). A grep of `packages/` and `services/` for separation of
duties, identity sources, grant mappings and lifecycle audit finds nothing: no commercial capability is
present, enabled or not.

**I9, the grep**: `git grep -IiwE "tax|legal"` over `packages`, `services`, `deploy` and `contract`,
excluding tests, fixtures and Markdown, finds only `contract/LICENSE`'s Apache text ("Legal Entity", "legal
theory"). No tenant domain is in code; `tax` and `legal` appear only in tests.

**I10, the statement**: S1 trusts S2's internal write because the request is signed (its target, the
query included, and its body), never because of where it arrives from. Nothing depends on a managed
runtime.

## Security Compliance

| Rule | Status | Evidence |
|---|---|---|
| SECURITY-01 | Compliant (in transit); at rest N/A for the milestone, carried | TLS 1.3 on every edge and store connection, M1's, unchanged |
| SECURITY-02, 04, 07, 09 | N/A | No load balancer, web front end, network or hardening change; U3 deploys nothing new |
| SECURITY-03 | Compliant | Fixed events only; a human named by E's pseudonym (`hp_`); no material, principal identifier, token or plane detail in any line (NFR-IC-17 tests, S1 and S2; the stack logs at each gate) |
| SECURITY-05 | Compliant | Closed request bodies; `HumanPrincipalIdentifier` at most 256; S1's internal body at most 4 KiB; S2 reads at most 64 KiB from S1; the answer parsed exactly (`parseRegistered`) |
| SECURITY-06 | Compliant | `org_attributions`: SELECT and INSERT only for the app role, no UPDATE or DELETE |
| SECURITY-08 | Compliant | `registerHuman` needs `human:manage` in E on an environment credential; an agent credential is refused (TC-IC-005, 006); the ceiling refuses on *no* or no answer |
| SECURITY-10 | Compliant | No new dependency; the lockfile unchanged; `pnpm audit` clean at every gate |
| SECURITY-11 | Compliant | S1 commits first; a lost answer re-issues nothing (BR-IC-24, 27; DL-1) |
| SECURITY-12 | Compliant | The material is 32 random bytes, single use, stored only as M1's Argon2id verifier, returned once, `no-store` |
| SECURITY-13 | Compliant | S1 verifies the signed internal request over its target and body; a replay writes nothing (TC-IC-019, 020) |
| SECURITY-14 | Compliant | `human-registration-refused-repeated` and `grant-ceiling-refused-repeated`; dashboard panels |
| SECURITY-15 | Compliant | No answer from a plane, S1 or the store is `unavailable` with `Retry-After`, never a pass |

## Invariant Compliance

| Code | Status |
|---|---|
| I1 Isolation | Compliant: grants, provenance and validity keyed on E; the organization-level record holds no grant |
| I2 Perimeter enforcement | Compliant: S2 enforces authority, the version gate and the ceiling; S1 checks the signature and the registrar |
| I3 Portable credential | Compliant: a signed request, never network location |
| I4 Attribution recoverable | Compliant: the organization-level record and E's, each read alone (TC-IC-017) |
| I5 Monotonic authority | Compliant: human-only first on registration; the human ceiling is validity, never holding |
| I6 Two faces | Compliant: `registerHuman` on S2 only |
| I7 Contract compatibility | Compliant: `x-soorma-since: 0.2.0`; M1's operations accept both versions; the OpenAPI diff finds no breaking change |
| I8 Packaging rule | Compliant: the table above |
| I9 Mechanism, not instance | Compliant: the grep above |
| I10 Runtime-later | Compliant: the statement above |
| I11 No technology selection | N/A for this unit |

No blocking security or invariant finding.
