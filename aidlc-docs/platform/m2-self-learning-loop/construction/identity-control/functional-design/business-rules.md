# Business Rules: U3 `identity-control`

**Unit**: U3 `identity-control`, the control face of Identity (ticket for #63).
**Answers applied**: IC-Q1 to IC-Q10, all A (RV83, audit 2026-12-22T20:01:20Z).
**PRDs**: ID @ `prd-identity-v1.1` (`f16e179`); PF @ `prd-platform-foundations-v1.4` (`3bba87f`);
MEM FR-021 @ `prd-memory-v1.1` (for BR-IC-14's consumer only).
**Read with**: U1's `business-rules.md` (BR-WC2-nn), which this file cites and never restates.

Each rule names its implementation target and its verification target. "Step n" is the check
order of `contract/conventions/errors.md` as U1 extended it (step 11, operation rules, after
authority).

---

## The permission vocabulary (M2-FR-05; ID FR-013, FR-015; PF §8b)

| ID | Rule | Implementation | Verification |
|---|---|---|---|
| BR-IC-01 | **The accepted flat set** is M1's nine and the 13 flat identifiers M2's In operations declare: `trace:read`, `trace:configure`; `memory:write`, `memory:read`, `memory:propose`, `memory:domain-manage`; `eval:domain-manage`, `eval:define`, `eval:run`, `eval:score`, `eval:compare`, `eval:read`, `eval:reference-read`. 22 in all, matched literally. `memory:inspect` is **not** accepted (its operations are *Out*) | `packages/registry/src/accepted.ts` | Unit test: each of the 22 accepted; `memory:inspect` and a tenant-defined identifier not |
| BR-IC-02 | **Two plane-declared parameterised families**, declared once in P4: prefix `memory:approve:` (declaring plane Memory, MEM FR-025, FR-026) and prefix `eval:reference:` (declaring plane Eval, EVAL FR-016, FR-019). The parameter is a `DomainName` (U1 BR-WC2-27) | `packages/registry/src/accepted.ts` (the family table) | Unit test over the table |
| BR-IC-03 | **`accept(identifier)`** returns `flat` for a member of BR-IC-01; `{family, parameter}` when the identifier is a declared prefix followed by a `DomainName`; `unknown` otherwise. A declared prefix followed by anything that is not a `DomainName` (`memory:approve:Tax`, `memory:approve:`, `eval:reference:1x`) is `unknown` and is never asked of a plane (IC-Q7 A). `accept` replaces M1's `isAcceptedIdentifier`; "matched literally" stays for flat identifiers *(Pointer note, CG-IC-A7 A, RV90: at the wire, U1's `PermissionIdentifier` refuses these three examples as `malformed_request` before acceptance; `unknown_permission` applies to schema-valid malformed members, e.g. `memory:approve:tax:x`; no plane is asked in either case)* | `packages/registry/src/accepted.ts` | Unit table test: flat, well-formed member, malformed member, prefix alone, tenant-defined; TC-IC-009 |
| BR-IC-04 | **`isHumanOnly(identifier)`** is true for the flat human-only set: M1's `grant:human`, `human:manage`, `agent:delegate`, and M2's `trace:configure`, `memory:domain-manage`, `eval:domain-manage`, `eval:define`, `memory:inspect` (RV14-Q1 A); and for **any** identifier starting with `memory:approve:` or `eval:reference:`, whatever follows, well formed or not. It reads nothing. `HUMAN_ONLY_PERMISSIONS` stays the class's one definition, now with its two prefixes; every path calls `isHumanOnly`, never a copy (`components.md` §3) | `packages/authority/src/human-only.ts` | Unit table test, including `memory:approve:Tax` (true), `memory:approve` with no colon (false), `memory:inspect` (true) |
| BR-IC-05 | **Tenant-defined identifiers stay refused** (#24 open; C-3): `accept` returns `unknown` for every identifier outside BR-IC-01 and BR-IC-02 | As BR-IC-03 | TC-IC-009 |
| BR-IC-06 | The widened set applies **whichever client version is declared** (U1 BR-WC2-04): a `0.1.0` client granting `trace:read` is judged by BR-IC-01 | `accepted.ts` (no version input) | Contract-runtime test: a `0.1.0` grant of an M2 identifier |

## Registering an agent (`registerAgent`, extended; M2-FR-05; PF FR-016, §8b)

| ID | Rule | Implementation | Verification |
|---|---|---|---|
| BR-IC-07 | Step 6, after the schema, **`isHumanOnly` first**, over the standing set **and** the re-broadening declaration: any member is `human_only_permission`, pointers in request order across both sets, at most 10. Then acceptance (`accept` must be `flat`): any other is `unknown_permission`. Then the declaration within the standing set (M1). A family member can never reach acceptance on this path, since it is human-only by shape | `packages/authority/src/registration.ts` (`checkRegistrationRequest`); S2 `edge-handlers.ts` `registerAgent` | TC-IC-007 (each M2 human-only identifier and a family member, in either set); TC-IC-004 (M2's agent-holdable identifiers accepted) |
| BR-IC-08 | **The ceiling** at step 9 is M1's, unchanged: the standing set within what the sponsor holds in E at that moment, snapshot recorded (PF FR-016, §8b *grantable = held*) | M1, unchanged | M1's registration tests, unchanged and green |

**Changed outcome, recorded**: an identifier both unaccepted and human-only now refuses as
`human_only_permission` where M1 refused it as `unknown_permission`. Only M2's new human-only
identifiers are both (`memory:inspect` and malformed family members); no `0.1.0` identifier changes
outcome.

## Granting to a human (`grantToHuman`, extended; M2-FR-05, 10; ID FR-015 v1.1)

| ID | Rule | Implementation | Verification |
|---|---|---|---|
| BR-IC-09 | **Step 6, before authority** (IC-Q5 A): every identifier must be `flat` or a well-formed family member by `accept`. Any `unknown` is `unknown_permission`, pointing at each such position (at most 10, M1's `MAX_UNACCEPTED_POINTERS`). No plane is asked | S2 `edge-handlers.ts` `grant`; `accepted.ts` | TC-IC-009; a malformed-member case (no plane call observed) |
| BR-IC-10 | **Step 9**: `grant:human` in E (`evaluateHuman`), then the target exists at the organization level, as M1 (BR-GR-01 to 04) | M1, unchanged | M1's tests; TC-IC-012 (a family grant without `grant:human` is `forbidden`, and no plane is asked) |
| BR-IC-11 | **Step 11, the ceiling, before the write** (IC-Q5 A): P4's `checkGrantCeiling(E, permissions, validity)` asks `FamilyValidity` once for each **distinct** (family, parameter) the request names. The answers aggregate: any *no* is **`unknown_permission`**, pointing at every position whose member was answered *no* (at most 10, request order); otherwise any *no answer* is **`unavailable`** (503, `Retry-After`); all *yes*: the grant is written with its attribution record in one transaction (M1, D-EHA-17). A request with no family member asks nothing | `packages/registry` (`checkGrantCeiling`); S2 `grant` | TC-IC-003 (yes), TC-IC-008 (no; no answer; no and no answer together: `unknown_permission`) with the test implementation of BR-IC-12 |
| BR-IC-12 | **`FamilyValidity`**: `isValid(E, parameter) → 'yes' \| 'no' \| 'no-answer'`, an interface P4 defines and each declaring plane implements; P4 links no plane. It is asked internally, with **no principal**, and writes no attribution record (#28's work-around, C-2). A thrown error or a missed deadline is `no-answer`, never a pass. The deadline and the concurrency of the questions are NFR Requirements' (IC-Q10 A) *(NFR pointer, RV85: NFR-IC-09, 1 second for all of a grant's questions, one at a time)* | `packages/registry` (the interface); the service wires implementations | Unit tests with a test implementation answering *yes*, *no*, throwing, and never answering |
| BR-IC-13 | **Wiring until U6 and U8** (IC-Q6 A): S2 wires each declared family to an implementation. Until U6 (Memory) and U8 (Eval) supply theirs, both are wired to a **plane-not-built** implementation answering `no-answer`, so a family grant is `unavailable`. S2 refuses to start if a declared family has no wiring, so the seam is never silently empty. U6 and U8 change only the wiring | `services/control-gateway/src/runtime.ts` (wiring); `packages/registry` (the plane-not-built implementation) | Start-up test: an unwired family fails start; a runtime test: a family grant on the U3 build is `unavailable` |
| BR-IC-14 | **`grantProvenance(E, principal, permission)`** (IC-Q8 A) returns **every** grant in E to that principal whose set holds `permission`, ordered by granted-at, then by grant identifier; each with grant identifier, granted-by (principal and credential, or configuration), granted-at and self-grant. An empty list means none. It is an internal read with no principal, writing no attribution (C-2). Which grant a Memory or Eval record captures is **not** decided here: DO-10, for U6 and U8 | `packages/registry/src/grants.ts` | Unit tests: none; one; two grants holding it (order); a grant not holding it excluded; a configured first grant shown as configuration |
| BR-IC-15 | A grant stores its identifiers as **flat, opaque strings with set semantics** (PF §7a), a family member included; every self-grant is recorded (ID FR-015; M1's `selfGrant`, unchanged) | M1 `grants.ts`, unchanged | TC-IC-003 (a self-grant recorded as one) |
| BR-IC-16 | **`errors.md`'s check order** gains the ceiling at step 11, before the act: `unknown_permission` there names a family member a plane answered *no* to, after authority. U1's step-11 order is otherwise unchanged | `contract/conventions/errors.md` | Contract review; TC-IC-012 |

## Registering a human (`registerHuman`; M2-FR-06 to 09; ID FR-002, FR-007, FR-014, FR-018)

| ID | Rule | Implementation | Verification |
|---|---|---|---|
| BR-IC-17 | **The operation**: `POST /humans` on S2 (`control-gateway.openapi.yaml`), `operationId: registerHuman`, `x-soorma-since: "0.2.0"`, security `environmentCredential`. Required authority: **`human:manage` in E**. An agent's credential is refused at step 2, as on every S2 operation: never an agent (ID §8a) | `contract/control-gateway.openapi.yaml`; S2 `edge-handlers.ts` | TC-IC-006 (an agent credential refused); contract lint (`x-soorma-since`) |
| BR-IC-18 | **The request** (IC-Q4 A): `{ "principal": HumanPrincipalIdentifier }`, a closed body (U1 conventions). The organization is E's configured organization; no request member names one | `control-gateway.openapi.yaml` (`RegisterHumanRequest`) | TC-IC-011 (missing or malformed `principal`, or an extra member: `malformed_request`, nothing created) |
| BR-IC-19 | **The answer**: `{ "principal": HumanPrincipalReference, "state": "pending", "registeredAt", "enrollmentMaterial": EnrollmentMaterial }`, with `Cache-Control: no-store`, as M1's secret-returning answers (`edge-handlers.ts:523`). The success status is **200**, as every M1 create on S2 (IC-FD-A1 B, RV84; IC-Q4 A's text said 201) | `control-gateway.openapi.yaml` (`RegisteredHuman`); S2 | TC-IC-001 |
| BR-IC-20 | **S2's check order**: 1 body size; 2 an environment credential (`soorma_ec_`); 3 the credential (P5); 4 O4, O3; 5 the contract version, and the per-operation gate (BR-IC-32): `0.1.0` is `unsupported_contract_version` with `supportedVersions: ["0.2.0"]`; 6 the schema; 9 `human:manage` in E (`evaluateHuman`), else `forbidden`; 11 the internal call to S1 (BR-IC-22), then E's record (BR-IC-26); the answer | S2 `edge-handlers.ts` `registerHuman` | One test per step's refusal; TC-IC-005 |
| BR-IC-21 | **Coverage** (ID FR-014; M2-FR-08): the target holds no grant anywhere, so the authority is needed in **some** environment; S2 checks it in E, the presenting environment. The environments checked are `[E]`. A denial is `forbidden` and names no environment. Authority that cannot be read (E's store unavailable) is `unavailable`, never a pass | S2; `evaluateHuman` (M1) | TC-IC-005 (the `forbidden` body names no environment); a store-unavailable test |
| BR-IC-22 | **S1's internal operation** `registerHuman`, on the internal listener (BR-OL-01 widened to four operations, the first a write; BR-IC-31). S2 sends `{ principal, registrar: { principal, credential } }`, signed by E's caller key over method, target and body hash (U2 P-06). **S1's checks** (IC-Q9 A): the signature, from a configured environment of S1's organization; the registrar a principal of the organization in state `active`. Then **one transaction**: insert the principal `pending`, registered-by (E, registrar, credential); insert its class-K `enrollment` record, enrolled-by the registrar; insert the organization-level record (BR-IC-28). Commit. Answers: **created** `{ principal, registeredAt, enrollmentMaterial }`; **`principalExists`** (nothing written); or a **refusal** with no detail, logged as `internal.call_refused`, as M1 *(Pointer note, RV92-Q1 A: S2's request identifier, which BR-IC-28 records, travels as the query `requestId` (a UUID) in the signed target, not in the body)* | `services/org-gateway/src/internal/internal.module.ts`; `packages/org-identity` (`OrgIdentity.registerHuman`) | `internal.test.ts`: signed and accepted; unsigned, wrongly signed, foreign environment refused; registrar unknown or not `active` refused; the three rows written together or none |
| BR-IC-23 | **The enrollment material** (IC-Q3 A): `soorma_em_` followed by 32 random bytes in unpadded base64url, 53 characters, which M1's `EnrollmentMaterial` schema admits (`^soorma_em_[A-Za-z0-9_-]+$`, at most 256). S1 stores only its verifier (M1's `SecretHasher`), never the material (ID FR-006). It is returned once, in S1's created answer and S2's answer, and never logged. **No expiry**, as M1's first Admin. Single use: M1's `establishFromEnrollment` activates only an `enrollment` record | `packages/org-identity` (generation; M1's hasher and first authentication, unchanged) | TC-IC-001 (the format); TC-IC-002 (first authentication with it, through M1's path); TC-IC-010 (used twice: refused) |
| BR-IC-24 | **A second registration** (IC-Q1 A; DO-1): S1's insert finds the principal, so S1 answers `principalExists` and writes nothing; S2 answers **`condition_not_met`** (409), one `errors[]` entry `{ pointer: "/principal", reason: "principal_exists" }`, a new `UnmetCondition` value (an open set, BR-WC2-18). It comes after authority, so only a holder of `human:manage` in E learns the principal exists (ID FR-017 lets such a holder read the organization's principals). **No material is re-issued or replayed**, whatever the principal's state. A refusal writes no attribution record (BR-AT-09) | S1; S2; `components.openapi.yaml` (`UnmetCondition` gains `principal_exists`) | A test: register twice; the second is `condition_not_met`, `principal_exists`, and the first material still works once |
| BR-IC-25 | **S2 calls S1 once** (M1, `org-level.ts`): no retry; a deadline and a pool (values at NFR Requirements, IC-Q10 A) *(NFR pointer, RV85: NFR-IC-08, 5 seconds for this call, M1's 8 shared permits)*; the answer checked to exactly its shape; any failure is `unavailable`, never a pass. A refusal from S1 is `unavailable` too, logged with its internal reason: it cannot happen to a caller who passed steps 2 to 9 except through misconfiguration | `services/control-gateway/src/org-level.ts` (a fourth operation, with a body) | `org-level.test.ts`: timeout, oversize answer, wrong shape, refusal: each `unavailable` |
| BR-IC-26 | **E's attribution record** (PF FR-025; M2-FR-09; US-01): operation `registerHuman`; actor human (the registrar, its environment credential); target `{ kind: "humanPrincipal", id: <principal identifier> }`. Written by S2 in E's store after S1 answers *created*, in its own transaction | `packages/attribution` (P7, unchanged writer); S2 | TC-IC-001 (E's record present) |
| BR-IC-27 | **Ordering across the two stores** (IC-Q2 A): S1 commits first (BR-IC-22), then S2 writes E's record. If E's write fails, S2 answers `unavailable` and the material is lost: the principal stays `pending`, a retry is refused (BR-IC-24), and the organization-level record still attributes the act. This is delivery limit **DL-1** (`aidlc-state.md`), reported at Build and Test | S2 | A failure test: E's store fails after S1 commits; the answer is `unavailable`; the organization-level record exists; a retry is `principal_exists` |
| BR-IC-28 | **The organization-level attribution record** (ID FR-018, §7a): identifier; scope, the organization; recorded-at; operation `registerHuman`; actor: environment, principal and its credential presented (kind `environmentCredential`, identifier); target, the new principal; the environments checked, `[E]`; S2's request identifier, for correlation with E's record. Written only on success. **Prunable** (a dependent record): its retention is NFR Requirements' (IC-Q10 A); U3 builds no pruner unless that stage sets one *(NFR pointer, RV85: NFR-IC-10, kept, never pruned in M2)*. Its read surface (`attribution:read` in every listed environment) is *Out* in M2 | `packages/org-identity/migrations/0002_*.sql` (`org_attributions`); `OrgIdentity.registerHuman` | `internal.test.ts`: every field from the row alone (I4) |
| BR-IC-29 | **Registered-by and enrolled-by** (ID §7a): `principals` keeps `registered_by_environment` and gains `registered_by_principal` and `registered_by_credential`, both present or both absent (a first Admin: absent, configuration). `materials.enrolled_by` admits `configuration` or `registrar`, the registrar's environment and principal recorded beside it. A CHECK constraint holds each shape | `packages/org-identity/migrations/0002_*.sql` | Migration tests: both shapes accepted; a half-filled registrar refused by the store |
| BR-IC-30 | **The org store's app role** gains `SELECT, INSERT` on `org_attributions` only: no `UPDATE` or `DELETE` (records are immutable). Nothing else changes in M1's grants | `0002_*.sql` | A privilege test: the app role cannot update or delete a record |
| BR-IC-31 | **S1's internal listener** serves `registerHuman` as `POST`, its body bounded (value at NFR Requirements) *(NFR pointer, RV85: NFR-IC-11, 4 KiB)* and hashed as received; the three M1 reads keep taking no body. No endpoint on it is unauthenticated, and network location is never the check (I3) | `internal.module.ts` | `internal.test.ts`: a body over the bound refused; a body altered after signing refused |

## Versions (DO-4)

| ID | Rule | Implementation | Verification |
|---|---|---|---|
| BR-IC-32 | **The server's version** becomes `0.2.0` and the accepted set `{0.1.0, 0.2.0}`. **The per-operation gate** reads each operation's `x-soorma-since` from the contract and refuses an earlier declared version with `unsupported_contract_version`, `supportedVersions` the operation's accepted versions (U1 BR-WC2-03). It is generic: every later unit's operations are gated by their marker, no code per operation | `packages/service-kit/src/http/problems.ts` (`CONTRACT_VERSION`, `SUPPORTED_VERSIONS`); `packages/envelope/src/version.ts` and the services' edge checks | An M1 operation accepts `0.1.0` and `0.2.0`; `registerHuman` refuses `0.1.0` with `supportedVersions: ["0.2.0"]` (QA TC-WC-002 runtime half, TC-WC-006, TC-WC-007); every answer carries `Soorma-Contract-Version: 0.2.0` |

## Logging and limits

| ID | Rule | Implementation | Verification |
|---|---|---|---|
| BR-IC-33 | Security events (SECURITY-03): `human.registered`, `human.registration_refused` (with its internal reason), `grant.ceiling_refused` (no or no answer); the actor named only by E's log pseudonym (M1). Never the new principal's identifier, the enrollment material or a family parameter's plane answer detail in a response | S2 `security-log.ts`; S1 `security-log.ts` | `logs.test.ts`: the material and the identifier never appear in a log line |
| BR-IC-34 | `registerHuman` runs under **S2's existing throttle** (64 in flight per instance, `throttle.ts`); no new limiter (SECURITY-11) | M1, unchanged | M1's `throttle.test.ts`, unchanged |

---

## Misuse Considered (SECURITY-11)

| Misuse | What U3 does |
|---|---|
| An agent registers itself a human, or grants itself approval | An agent credential is refused at step 2 on S2 (BR-IC-17); a family member in a standing set is `human_only_permission` (BR-IC-07) |
| A caller without `grant:human` probes which domains exist by granting their members | Authority first: `forbidden`, and no plane is asked (BR-IC-10, 11) |
| A malformed member used to make S2 query planes | `unknown_permission` at step 6, no query (BR-IC-03, 09) *(Pointer note, CG-IC-A7 A, RV90: a member U1's `PermissionIdentifier` refuses is `malformed_request` at step 6's schema check, before acceptance; no query either way)* |
| A registrar collects a second human's working credential | The registrar receives only single-use enrollment material, replaced at first authentication (ID FR-007; BR-IC-23) |
| A retry used to take over a pending principal's enrollment | No material is ever re-issued (BR-IC-24) |
| A forged or stale registrar on S1's write | S1 checks the signature and that the registrar is `active` (BR-IC-22) |
| Probing which humans exist by registering identifiers | `principal_exists` only after `human:manage` in E (BR-IC-24), a holder ID FR-017 already lets read the organization's principals |
| A plane outage turned into a pass | No answer is `unavailable`, never a grant (BR-IC-11, 12) |

## Departures and Additions, Recorded

1. **IC-Q4 A's success status, 201, differed from M1's S2 creates, all 200** (`edge-handlers.ts`
   lines 166, 227, 345, 455, 524): raised as **IC-FD-A1**, answered **B** (RV84): 200 (BR-IC-19).
2. **`EnrollmentMaterial`** is today defined in `org-gateway.openapi.yaml` only. S2's answer uses it
   too, so it moves to `components.openapi.yaml` and both documents reference it, by U1's rule that a
   definition both surfaces use lives there (BR-WC2-37). The shape is unchanged; Code Generation
   confirms the OpenAPI diff reports no breaking change, and stops if it does.
3. `contract-design.md` §3's request cell ("the human's organization identifier *(final in the
   Identity unit)*") is final as BR-IC-18. `contract-design.md` is not edited.
4. The organization-level record's store is new: M1's org store had no such record
   (`0001_init.sql`).
