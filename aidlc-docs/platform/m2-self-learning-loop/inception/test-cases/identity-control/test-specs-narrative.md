# Test Specifications (Narrative): identity-control

**Unit**: `identity-control` (U3, `inception/application-design/unit-of-work.md`)  
**Unit abbreviation**: IC = identity-control  
**Scope**: happy-path-negative (happy path; invalid input, missing data, unauthorized access), as recorded in `aidlc-state.md`  
**Derived from**: `aidlc-docs/platform/m2-self-learning-loop/inception/application-design/unit-of-work.md` and `aidlc-docs/platform/m2-self-learning-loop/inception/requirements/requirements.md` only  
**Generated**: inception pass, 2026-12-19. IDs are permanent  
**Enriched**: construction pass, 2026-12-22 (RV86), from `construction/identity-control/functional-design/` and `construction/identity-control/nfr-requirements/` only (NFR Design and Infrastructure Design skipped, IC-Q10 A). TC-IC-001 to 012 refined in place; TC-IC-013 to 020 added. Codes, shapes and values now come from the business rules (BR-IC-nn) and NFR requirements (NFR-IC-nn). Timing, deadline and failure-injection checks (NFR-IC-02, 08, 09; BR-IC-27) stay in those artifacts' verification columns: they are boundary and failure scenarios, outside the happy-path-negative scope. The change log is a session artifact (git-ignored); its outcome is recorded in `audit.md`  
**Cases**: 20 (7 happy path, 13 negative) *(construction pass; the inception pass had 12: 4 happy path, 8 negative)*

## Common Fixtures

Every case runs against the **local stack** (M2-NFR-11) unless it says otherwise. Names used
throughout:

| Name | Meaning |
|---|---|
| **E**, **E2** | Two environments of the organization, each with its own store |
| **H** | E's Admin and developer, a human: E's configured first Admin, holding `grant:human` and `human:manage` in E |
| **S** | The second human (the domain expert), registered by U3, identifier `s@example.test` |
| **L** | A human holding only another domain's authority (`legal`) |
| **A**, **R**, **B** | The working agent, the reflecting agent and the memory-using agent, each registered autonomous |
| **N**, **V** | The runner agent and a named evaluator |
| **tax**, **legal** | Knowledge domains, in their wire form (`DomainName`, U1 BR-WC2-27) |
| **raw call** | A request made without the SDK, conforming to the wire contract (M2-FR-39) |
| **TV** | A **test implementation** of `FamilyValidity` wired into S2 for the test, answering *yes*, *no* or nothing per (environment, parameter), and recording each question it receives (BR-IC-12) |

Every S2 request declares `Soorma-Contract-Version: 0.2.0` unless a case says otherwise.

---

### TC-IC-001 — An Admin registers a second human, who holds nothing

**Context**: The loop needs a second human, the domain expert. Registration creates a pending principal holding nothing, with enrollment material, and attributes the act. Covers M2-FR-06; M2-FR-07; M2-FR-09.

**Scenario**: Admin H, holding `human:manage` in E, registers human S with a raw call to `POST /humans` on S2.

**Preconditions**:
- H holds `human:manage` in E
- S is not yet a principal

**Steps**:
1. H sends `POST /humans` with body `{ "principal": "s@example.test" }`, presenting an environment credential issued by E
2. Read S's principal state and grants in E and E2
3. Read the organization-level attribution record (org store) and E's attribution record

**Expected outcome**: The answer is **200** (IC-FD-A1 B) with `Cache-Control: no-store` and body `{ principal: { organization, principal: "s@example.test" }, state: "pending", registeredAt, enrollmentMaterial }`; `enrollmentMaterial` matches `^soorma_em_[A-Za-z0-9_-]{43}$`. S is `pending`, registered-by H (E, H, H's credential), holding no grant in E or E2. The organization-level record carries the organization as scope, operation `registerHuman`, actor (E, H, credential kind `environmentCredential` and its identifier), target S, environments checked `[E]` and S2's request identifier. E's record carries operation `registerHuman`, actor H with its environment credential, target `{ kind: "humanPrincipal", id: "s@example.test" }`. The material is stored only as a verifier.

**Scope**: happy-path · **Priority**: High

**Source**: identity-control / M2-FR-06; M2-FR-07; M2-FR-09  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/identity-control/`  
**Technical references**: `construction/identity-control/functional-design/business-rules.md` BR-IC-17 to 23, 26, 28, 29; `nfr-requirements/nfr-requirements.md` NFR-IC-04

---

### TC-IC-002 — The second human enrolls and signs in through M1's path

**Context**: Registration sets single-use enrollment material. The human replaces it on first authentication, and the registrar never holds a working credential. Covers M2-FR-07.

**Scenario**: S uses the enrollment material from TC-IC-001 on S1's first authentication, then signs in as M1's humans do.

**Preconditions**:
- TC-IC-001 has run

**Steps**:
1. S calls S1's first authentication with the enrollment material and sets their own K (meeting M1's secret policy), enrolling P if the organization requires it
2. S signs in at S1
3. H grants S a permission in E (`trace:read`); S obtains an environment credential for E at S2

**Expected outcome**: S becomes `active`; the enrollment record becomes `active`, replaced by S's own material and verified by M1's Argon2id verifier (NFR-IC-14). S holds a sign-in, and an environment credential for E after the grant. H never held S's working credential: H received only the enrollment material.

**Scope**: happy-path · **Priority**: High

**Source**: identity-control / M2-FR-07  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/identity-control/`  
**Technical references**: `functional-design/business-rules.md` BR-IC-23; `nfr-requirements/nfr-requirements.md` NFR-IC-14

---

### TC-IC-003 — A grant of a family member succeeds when the declaring plane answers yes

**Context**: Family members are valid exactly while the declaring plane answers yes. In U3 the plane is a test implementation of `FamilyValidity`; U6 and U8 prove the real ones. Covers M2-FR-05; M2-FR-10.

**Scenario**: H, holding `grant:human` in E, grants S `memory:approve:tax`, and grants it to themselves.

**Preconditions**:
- H holds `grant:human` in E
- TV answers *yes* for (E, `tax`) for the `memory:approve` family

**Steps**:
1. H grants S `memory:approve:tax`
2. H grants themselves `memory:approve:tax`
3. Read both grants and TV's record of questions

**Expected outcome**: Both answers are 200. Both grants exist, each storing `memory:approve:tax` as written in its permission set. The self-grant is recorded as a self-grant (`selfGrant: true`), the other not. TV was asked once per grant, for (E, `tax`), with no principal.

**Scope**: happy-path · **Priority**: High

**Source**: identity-control / M2-FR-05; M2-FR-10  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/identity-control/`  
**Technical references**: `functional-design/business-rules.md` BR-IC-02, 03, 11, 12, 15

---

### TC-IC-004 — An agent registers with M2's agent-holdable permissions

**Context**: Standing sets hold the new planes' agent-holdable permissions under sponsorship. Covers M2-FR-05.

**Scenario**: Developer H registers agent R with a standing set of M2's agent-holdable permissions.

**Preconditions**:
- H holds `agent:register` and every permission named in step 1 (granted by configuration or by H to themselves)

**Steps**:
1. H registers R with `trace:read`, `memory:write`, `memory:read`, `memory:propose`, `eval:run`, `eval:score`, `eval:compare`, `eval:read` and `eval:reference-read`

**Expected outcome**: The answer is 200. R is registered with exactly that standing set; each identifier is accepted as flat (BR-IC-01), none is human-only, and the sponsor ceiling (M1) passes.

**Scope**: happy-path · **Priority**: High

**Source**: identity-control / M2-FR-05  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/identity-control/`  
**Technical references**: `functional-design/business-rules.md` BR-IC-01, 07, 08

---

### TC-IC-005 — Registration is denied without human:manage anywhere

**Context**: Registration's authority is `human:manage` in some environment. Coverage that cannot be established is insufficient, and the denial names no environment. Covers M2-FR-06; M2-FR-08.

**Scenario**: Human S2, holding no `human:manage` anywhere, tries to register a human.

**Preconditions**:
- S2 is active and holds no `human:manage`

**Steps**:
1. S2 sends `POST /humans` with a well-formed body, presenting an environment credential issued by E

**Expected outcome**: The answer is **403 `forbidden`**, and its body names no environment. No principal, no organization-level record and no E record is created; S1 is not called. The refusal is logged as `human.registration_refused` with S2's log pseudonym.

**Scope**: negative · **Priority**: High

**Source**: identity-control / M2-FR-06; M2-FR-08  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/identity-control/`  
**Technical references**: `functional-design/business-rules.md` BR-IC-20, 21, 33

---

### TC-IC-006 — An agent cannot register a human

**Context**: Registration is a human act on the control face; never an agent's. Covers M2-FR-06.

**Scenario**: An instance of agent A presents its agent credential to `POST /humans` on S2.

**Preconditions**:
- A is registered in E

**Steps**:
1. A's instance calls `POST /humans` with its agent credential (a raw call)

**Expected outcome**: The call is refused at presentation (step 2) with **`credential_refused`**, as every S2 operation refuses a credential that is not a human environment credential. No principal is created and S1 is not called.

**Scope**: negative · **Priority**: High

**Source**: identity-control / M2-FR-06  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/identity-control/`  
**Technical references**: `functional-design/business-rules.md` BR-IC-17, 20

---

### TC-IC-007 — Agent registration naming any human-only permission is refused first

**Context**: The human-only class is decided by shape, including every family member whatever its parameter, and is refused before acceptance is asked. Covers M2-FR-05.

**Scenario**: H registers agents whose standing sets, or re-broadening declarations, each name one human-only permission.

**Preconditions**:
- H holds `agent:register`

**Steps**:
1. Register an agent whose standing set names `memory:approve:tax`
2. Repeat with `memory:approve:never-registered`, `memory:approve:Tax` (not a `DomainName`), `eval:reference:tax`, `trace:configure`, `memory:domain-manage`, `eval:domain-manage`, `eval:define` and `memory:inspect`
3. Register an agent whose standing set is `trace:read` and whose re-broadening declaration names `memory:approve:tax`

**Expected outcome**: Every registration is **400 `human_only_permission`**, with a pointer at the offending position (`/standingPermissions/0` or `/reBroadeningDeclaration/0`). None reaches the accepted-set check: `memory:inspect` and `memory:approve:Tax`, which are not accepted, are still `human_only_permission`, never `unknown_permission`. No registration is created.

**Scope**: negative · **Priority**: High

**Source**: identity-control / M2-FR-05  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/identity-control/`  
**Technical references**: `functional-design/business-rules.md` BR-IC-04, 07

---

### TC-IC-008 — A grant of a family member is refused when the plane answers no, or gives no answer

**Context**: The ceiling check refuses on no or no answer. A grant must never succeed because a plane could not be asked. Covers M2-FR-05; M2-FR-10.

**Scenario**: H grants S a family member while TV answers no, then while it gives no answer, then both at once; then on the U3 build's own wiring.

**Preconditions**:
- H holds `grant:human` in E

**Steps**:
1. With TV answering *no* for `gone`, H grants S `memory:approve:gone`
2. With TV giving no answer for `tax`, H grants S `memory:approve:tax`
3. H grants S `memory:approve:gone` and `memory:approve:tax` in one grant (TV as in steps 1 and 2)
4. With S2's own wiring (no TV; U6 and U8 not built), H grants S `memory:approve:tax`

**Expected outcome**: Step 1 is **400 `unknown_permission`**, pointing at `/permissions/0`. Step 2 is **503 `unavailable`** with `Retry-After: 5`. Step 3 is `unknown_permission`, pointing only at the member answered *no*: a definite *no* outranks no answer. Step 4 is `unavailable`, the plane-not-built answer. Nothing is granted in any step, and each refusal is logged `grant.ceiling_refused`.

**Scope**: negative · **Priority**: High

**Source**: identity-control / M2-FR-05; M2-FR-10  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/identity-control/`  
**Technical references**: `functional-design/business-rules.md` BR-IC-11, 12, 13, 33

---

### TC-IC-009 — A tenant-defined permission is refused

**Context**: Only plane-declared identifiers are accepted; tenant-defined permissions stay refused (#24 open). Covers M2-FR-05.

**Scenario**: H names a permission no plane declares.

**Preconditions**:
- H holds `grant:human` and `agent:register` in E

**Steps**:
1. H grants S `invoice:approve`
2. H registers an agent naming `invoice:approve`

**Expected outcome**: Both are **400 `unknown_permission`**, pointing at the identifier. The grant is refused at step 6, before authority, and no plane is asked. Nothing is created.

**Scope**: negative · **Priority**: Medium

**Source**: identity-control / M2-FR-05  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/identity-control/`  
**Technical references**: `functional-design/business-rules.md` BR-IC-03, 05, 07, 09

---

### TC-IC-010 — Enrollment material cannot be used twice

**Context**: Enrollment material is single-use. Covers M2-FR-07.

**Scenario**: Someone presents S's enrollment material after S's first authentication.

**Preconditions**:
- TC-IC-002 has run

**Steps**:
1. Call S1's first authentication for S with S's original enrollment material again

**Expected outcome**: The attempt is refused as **`authentication_failed`** (M1's generic refusal), recorded as a failed attempt against S. S's material and state are unchanged.

**Scope**: negative · **Priority**: High

**Source**: identity-control / M2-FR-07  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/identity-control/`  
**Technical references**: `functional-design/business-rules.md` BR-IC-23

---

### TC-IC-011 — A registration missing required data creates nothing

**Context**: Invalid input must be refused without a partial principal. Covers M2-FR-06.

**Scenario**: H registers a human with the required identifying data missing, malformed, or with a member the closed body does not define.

**Preconditions**:
- H holds `human:manage` in E

**Steps**:
1. H sends `POST /humans` with body `{}`
2. H sends `{ "principal": "" }`, then a 257-character identifier
3. H sends `{ "principal": "s2@example.test", "organization": "other" }`

**Expected outcome**: Each is **400 `malformed_request`** at step 6, with a pointer at the offending member. No principal, organization-level record or E record is created, and S1 is not called.

**Scope**: negative · **Priority**: Medium

**Source**: identity-control / M2-FR-06  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/identity-control/`  
**Technical references**: `functional-design/business-rules.md` BR-IC-18, 20

---

### TC-IC-012 — A grant of a family member is denied without grant:human

**Context**: Only a holder of `grant:human` in E grants. Covers M2-FR-10.

**Scenario**: S, holding no `grant:human`, tries to grant a family member.

**Preconditions**:
- S is active in E without `grant:human`
- TV is wired and answers *yes* for `tax`

**Steps**:
1. S grants themselves `memory:approve:tax`
2. Read TV's record of questions

**Expected outcome**: The grant is **403 `forbidden`**, and nothing is granted. TV received **no** question: authority comes before the plane (IC-Q5 A).

**Scope**: negative · **Priority**: High

**Source**: identity-control / M2-FR-10  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/identity-control/`  
**Technical references**: `functional-design/business-rules.md` BR-IC-10, 16

---

### TC-IC-013 — A second registration of the same human is refused, and nothing is re-issued

**Context**: A retried registration never re-issues or replays enrollment material (IC-Q1 A, DO-1). The refusal tells the registrar the first call succeeded. Covers M2-FR-06; M2-FR-07.

**Scenario**: H registers S, then registers S again.

**Preconditions**:
- H holds `human:manage` in E
- TC-IC-001 has run (S is `pending`, its material unused)

**Steps**:
1. H sends `POST /humans` with `{ "principal": "s@example.test" }` again
2. S authenticates for the first time with the material from TC-IC-001

**Expected outcome**: Step 1 is **409 `condition_not_met`**, one `errors[]` entry `{ pointer: "/principal", reason: "principal_exists" }`, returned only after authority. No enrollment material is returned or written, and no organization-level or E record is added. Step 2 succeeds: the first material still works, once.

**Scope**: negative · **Priority**: High

**Source**: identity-control / M2-FR-06; M2-FR-07  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/identity-control/code/`  
**Technical references**: `functional-design/business-rules.md` BR-IC-24; `aidlc-state.md` DO-1, DL-1

---

### TC-IC-014 — An old client cannot call registerHuman; M1's operations accept both versions

**Context**: An operation added at `0.2.0` refuses a client declaring `0.1.0`, while M1's operations accept both (DO-4). Covers M2-FR-06; M2-FR-01.

**Scenario**: H calls `POST /humans` declaring `0.1.0`, then an M1 operation declaring each version.

**Preconditions**:
- H holds `human:manage` and `grant:human` in E

**Steps**:
1. H sends `POST /humans` with `Soorma-Contract-Version: 0.1.0`
2. H calls `grantToHuman` (an M1 operation) with `0.1.0`, then with `0.2.0`

**Expected outcome**: Step 1 is **`unsupported_contract_version`** with `supportedVersions: ["0.2.0"]`; nothing is created and S1 is not called. Both calls in step 2 are accepted. Every answer carries `Soorma-Contract-Version: 0.2.0`.

**Scope**: negative · **Priority**: High

**Source**: identity-control / M2-FR-06; M2-FR-01  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/identity-control/code/`  
**Technical references**: `functional-design/business-rules.md` BR-IC-20, 32; `nfr-requirements/nfr-requirements.md` NFR-IC-15

---

### TC-IC-015 — A malformed family member is refused before authority, and no plane is asked

**Context**: A family member whose parameter is not a `DomainName` can never be registered by a plane, so it is unknown at step 6 (IC-Q7 A). Covers M2-FR-05; M2-FR-10.

**Scenario**: H grants S identifiers with a family prefix and a malformed parameter.

**Preconditions**:
- H holds `grant:human` in E; TV is wired

**Steps**:
1. H grants S `memory:approve:Tax`
2. H grants S `memory:approve:`, then `eval:reference:1x`
3. Read TV's record of questions

**Expected outcome**: Each is **400 `unknown_permission`**, pointing at the identifier. TV received no question. Nothing is granted.

*Pointer note (CG-IC-A7 A, RV90)*: at the wire, U1's `PermissionIdentifier` refuses these three as **400 `malformed_request`** at `/permissions/1`, before acceptance. `unknown_permission` applies to schema-valid malformed members (e.g. `memory:approve:tax:x`). No plane is asked in either case.

**Scope**: negative · **Priority**: Medium

**Source**: identity-control / M2-FR-05; M2-FR-10  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/identity-control/code/`  
**Technical references**: `functional-design/business-rules.md` BR-IC-03, 09

---

### TC-IC-016 — The grant-provenance read returns every grant holding the permission, in order

**Context**: Memory's approval records and Eval's reference provenance capture the grant a human acts under; U3's internal read returns every candidate and decides nothing (IC-Q8 A, DO-10). Covers M2-FR-10 (the read U6 and U8 consume).

**Scenario**: S holds `memory:approve:tax` through two grants, and another grant without it.

**Preconditions**:
- TV answers *yes* for `tax`
- H grants S `memory:approve:tax`; later H grants S `memory:approve:tax` and `trace:read`; then H grants S `trace:read` alone

**Steps**:
1. Call `grantProvenance(E, S, "memory:approve:tax")` (an internal read, no principal)
2. Call it for a principal holding no such grant

**Expected outcome**: Step 1 returns the two grants holding the permission, ordered by granted-at then identifier, each with its grant identifier, granted-by H (principal and credential), granted-at and `selfGrant: false`; the third grant is not returned. Step 2 returns an empty list. No attribution record is written by either read.

**Scope**: happy-path · **Priority**: Medium

**Source**: identity-control / M2-FR-10  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/identity-control/code/`  
**Technical references**: `functional-design/business-rules.md` BR-IC-14; `aidlc-state.md` DO-10

---

### TC-IC-017 — A registration is attributable from its records alone

**Context**: Scope, actor and target must be recoverable from each record without any other lookup (I4). Covers M2-FR-09.

**Scenario**: After TC-IC-001, read each record and reconstruct the act.

**Preconditions**:
- TC-IC-001 has run

**Steps**:
1. Read the organization-level record by its identifier only
2. Read E's `registerHuman` record by its identifier only
3. Try to update or delete the organization-level record with the org store's app role

**Expected outcome**: From the organization-level record alone: scope the organization, actor (E, H, H's environment credential), target S, operation `registerHuman`, environments checked `[E]`. From E's record alone: scope E, actor H with its credential, target S. Step 3 is refused by the store: the app role has no `UPDATE` or `DELETE` on the table, and the record is kept (NFR-IC-10).

**Scope**: happy-path · **Priority**: High

**Source**: identity-control / M2-FR-09  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/identity-control/code/`  
**Technical references**: `functional-design/business-rules.md` BR-IC-26, 28, 30; `functional-design/invariant-coverage-matrix.md` I4; `nfr-requirements/nfr-requirements.md` NFR-IC-10

---

### TC-IC-018 — An Admin grants a family member they do not hold

**Context**: The `grant:human` ceiling is validity in E, never what the Admin holds (ID FR-015); a member is valid while its plane answers yes. Covers M2-FR-10.

**Scenario**: H, holding `grant:human` but not `memory:approve:legal`, grants it to L.

**Preconditions**:
- H holds `grant:human` in E and does not hold `memory:approve:legal`
- TV answers *yes* for `legal`

**Steps**:
1. H grants L `memory:approve:legal`

**Expected outcome**: The answer is 200 and the grant is made, recording H as granter and `selfGrant: false`.

**Scope**: happy-path · **Priority**: Medium

**Source**: identity-control / M2-FR-10  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/identity-control/code/`  
**Technical references**: `functional-design/business-rules.md` BR-IC-10, 11; `functional-design/invariant-coverage-matrix.md` I5

---

### TC-IC-019 — S1 refuses an internal registration it cannot trust

**Context**: S1 checks its first internal write independently of S2: the signature from a configured environment, the registrar active, the body bounded (IC-Q9 A; IC-NFR-Q4 A). Covers M2-FR-06.

**Scenario**: Calls to S1's internal `registerHuman` that are unsigned, wrongly signed, from another organization's environment, altered after signing, too large, or naming a registrar who is not active.

**Preconditions**:
- S1 running with E's caller key configured

**Steps**:
1. Call S1's internal `registerHuman` with no signature
2. Call it signed by a key no configured environment holds
3. Call it with a valid signature but a body altered after signing
4. Call it with a correctly signed 4,097-byte body
5. Call it correctly signed, naming a registrar who is not a principal of the organization
6. Repeat step 5 with a registrar who is `pending`

**Expected outcome**: Every call is refused with no detail and logged as `internal.call_refused`. Nothing is written: no principal, no material, no organization-level record. A correctly signed 4,096-byte body with an `active` registrar is accepted (the control).

**Scope**: negative · **Priority**: High

**Source**: identity-control / M2-FR-06  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/identity-control/code/`  
**Technical references**: `functional-design/business-rules.md` BR-IC-22, 31; `nfr-requirements/nfr-requirements.md` NFR-IC-11

---

### TC-IC-020 — A replayed internal registration writes nothing

**Context**: A signed internal call binds its body, so a replay names the principal the first call created and is refused; no replay store is kept (IC-NFR-Q5 A). Covers M2-FR-06; M2-FR-07.

**Scenario**: A correctly signed internal `registerHuman` call is delivered, then sent again byte for byte within its lifetime.

**Preconditions**:
- S1 running; a correctly signed call for a new principal, captured as sent

**Steps**:
1. Deliver the call
2. Deliver the identical call again within 60 seconds

**Expected outcome**: Step 1 answers *created* with enrollment material. Step 2 answers `principalExists`: no material is returned, and nothing is written.

**Scope**: negative · **Priority**: Medium

**Source**: identity-control / M2-FR-06; M2-FR-07  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/identity-control/code/`  
**Technical references**: `nfr-requirements/nfr-requirements.md` NFR-IC-12; `functional-design/business-rules.md` BR-IC-24

---
