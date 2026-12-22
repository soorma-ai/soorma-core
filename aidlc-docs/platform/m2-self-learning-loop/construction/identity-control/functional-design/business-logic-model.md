# Business Logic Model: U3 `identity-control`

**Unit**: the control face of Identity (ticket for #63). Rules: `business-rules.md` (BR-IC-nn).
**Answers**: IC-Q1 to IC-Q10, all A (RV83).

---

## 1. Registering a Human (BR-IC-17 to 31)

```
Admin --POST /humans--> S2 control-gateway
  steps 1-5: body size; environment credential; P5; O4, O3; version + gate (0.2.0)
  step 6   : schema { principal }
  step 9   : human:manage in E? ---- no --> 403 forbidden (names no environment)
  step 11  : S2 --signed POST, one attempt--> S1 internal listener
               S1: signature from a configured environment of the organization
               S1: registrar is an active principal?  -- no --> refusal --> S2: 503
               S1: ONE transaction in the org store:
                     principal (pending, registered-by)
                     enrollment record (class K, verifier only, enrolled-by)
                     organization-level record (environments checked: [E])
               S1 answers: created | principalExists | refusal
             principalExists --> S2: 409 condition_not_met (principal_exists)
             created --> S2 writes E's record (own transaction)
                           fails --> 503 unavailable (DL-1)
                           ok    --> 200 { principal, state, registeredAt,
                                           enrollmentMaterial }, no-store
```

Text alternative: S2 checks the presenter, the version, the schema and `human:manage` in E. It then
calls S1 once. S1 checks the call's signature and that the registrar is an active principal. It
then writes the principal, its enrollment record and the organization-level record in one
transaction, and answers *created*, *principal exists* or a refusal. On *created*, S2 writes E's
attribution record and returns the principal with its enrollment material. A lost answer, or E's
store failing after S1 committed, leaves the principal `pending` (DL-1).

**Why S1 first** (IC-Q2 A): the organization-level record commits with the principal, so every
outcome after S1's commit is attributed. E's record follows and can fail alone. The reverse order
would record acts that never happened.

**Why no retry re-issues material** (IC-Q1 A): S1 holds only a verifier (ID FR-006), so the lost
material cannot be replayed. Issuing new material to an existing principal is ID FR-012's
"establishing or resetting another's material", which needs organization-wide coverage S1 cannot
see. The registrar learns the first call succeeded from `principal_exists`.

**The new human's path afterwards** is M1's, unchanged: first authentication with the enrollment
material (it becomes `active`, material replaced, P enrolled if required), an organization sign-in,
and an environment credential for E once granted there (ID FR-007, FR-010).

## 2. Granting to a Human (BR-IC-09 to 16)

```
Admin --POST grant--> S2
  steps 1-5: as M1
  step 6   : schema; accept() each identifier
               unknown (not flat, not a well-formed member) --> 400 unknown_permission
  step 9   : grant:human in E?  -- no --> 403 forbidden   (no plane asked)
             target exists at S1? -- no --> unknown_principal
  step 11  : ceiling: distinct (family, parameter) pairs --> FamilyValidity per pair
               any 'no'         --> 400 unknown_permission (pointers)
               else no-answer   --> 503 unavailable
               all 'yes' / none --> write grant + E's record (one transaction) --> 200
```

Text alternative: S2 checks the presenter and version as M1, then each identifier's shape. An
identifier that is neither a flat accepted one nor a well-formed family member is refused before
authority, with no plane asked. After `grant:human` and the target are confirmed, each distinct
family member is put to its declaring plane. Any *no* refuses as `unknown_permission`; otherwise
any missing answer refuses as `unavailable`; otherwise the grant and its record are written.

**Until U6 and U8** (IC-Q6 A), both families are wired to a plane-not-built implementation that
gives no answer, so a family grant is `unavailable` on the U3 build. U3's tests use a test
implementation answering *yes*, *no* and nothing. U6 and U8 replace only the wiring.

## 3. Registering an Agent (BR-IC-07, 08)

```
step 6: schema
        isHumanOnly over standing + declaration --> 400 human_only_permission
        accept() == flat for each               --> 400 unknown_permission
        declaration within standing (P3 seam)   --> 400 declaration_outside_standing
step 9: agent:register; standing within what the sponsor holds (M1)
```

Text alternative: the human-only class is checked first, over both sets, then acceptance, then the
declaration, all before any state is read. The sponsor ceiling at step 9 is M1's.

## 4. The Grant-Provenance Read (BR-IC-14)

An internal read for U6 (approval records, MEM FR-021) and U8 (reference provenance, EVAL FR-003):
every grant in E to the principal whose set holds the permission, ordered by granted-at then
identifier, each with granted-by, granted-at and self-grant. No principal, no attribution record
(C-2). Which of several grants a record captures is DO-10's, for U6 and U8 to classify.

## 5. Versions (BR-IC-32; DO-4)

The server version becomes `0.2.0`; the accepted set `{0.1.0, 0.2.0}`. The per-operation gate reads
`x-soorma-since` from the contract, so `registerHuman` (and every later M2 operation) refuses a
`0.1.0` client, while M1's operations accept both.

---

## 6. Security Compliance (per clause, at Functional Design)

Deployment context `local-only`: every *(hosted)* clause is **N/A for the milestone, carried**, by
reference to `aidlc-state.md`, *Carried Security Obligations*.

| Rule | Outcome | Clauses |
|---|---|---|
| SECURITY-01 | Compliant; 1 clause N/A for the milestone, carried | In transit: the org store and E's store are reached over TLS as M1 (`hostssl`); S2 → S1 over TLS 1.3 (M1). At rest with managed keys: carried |
| SECURITY-02 | N/A | U3 adds no network intermediary |
| SECURITY-03 | Compliant; 1 clause N/A for the milestone, carried | M1's logger in S1 and S2; events with request identifiers (BR-IC-33); no material, identifier or token logged. Centralized log service: carried |
| SECURITY-04 | N/A | No HTML served |
| SECURITY-05 | Compliant | Type, length and format by schema: `HumanPrincipalIdentifier` (1 to 256, ASCII), a closed body, `PermissionIdentifier`, the family parameter a `DomainName` (BR-IC-03, 18); body bounds: S2's 16 KiB, S1's internal bound (BR-IC-31); parameterized SQL only (M1's `sql()`); sanitization: no string is rendered as HTML |
| SECURITY-06 | N/A | No IAM policy; the org store's app role is widened by exactly `SELECT, INSERT` on one table (BR-IC-30) |
| SECURITY-07 | Compliant; 2 clauses N/A for the milestone, carried | No new port or listener; S1's internal listener as M1. Private subnets and private endpoints: carried |
| SECURITY-08 | Compliant | Deny by default: every new path needs `human:manage` or `grant:human` in E; never an agent (BR-IC-17); object level: the target checked after authority (BR-IC-10, 24); function level: the human-only class server-side (BR-IC-04, 07); token validation per request (M1's P5). CORS: N/A (no browser surface) |
| SECURITY-09 | Compliant | Generic error bodies (U1 BR-WC2-22); no default credential: enrollment material is generated per principal (BR-IC-23); directory listing, storage, sample apps: N/A |
| SECURITY-10 | Compliant; 1 clause N/A for the milestone, carried | No new dependency designed (randomness and hashing are M1's); the lock file and scanner as M1. SBOM: carried |
| SECURITY-11 | Compliant | Security logic in P3 (`isHumanOnly`), P4 (`accept`, the ceiling) and P10; defence in depth (S2's authority and S1's registrar check, BR-IC-22); rate limiting by S2's throttle (BR-IC-34); misuse cases in `business-rules.md` |
| SECURITY-12 | Compliant | Enrollment material generated with 256 bits, stored only as M1's adaptive-hash verifier (BR-IC-23); the human's own K meets M1's policy and breached list at first authentication; MFA, sessions, brute-force protection as M1 (ID FR-006, FR-008); no hardcoded credential |
| SECURITY-13 | Compliant | No unsafe deserialization (schema-validated bodies, S1's answer checked to its exact shape, BR-IC-25); critical changes recorded with actor and time (BR-IC-26, 28); records immutable (BR-IC-30) |
| SECURITY-14 | Compliant; 3 clauses N/A for the milestone, carried | Monitoring as M1 (S1, S2 health and metrics). Alerting, log integrity, retention: carried |
| SECURITY-15 | Compliant | Every external call handled: S1 (BR-IC-25), E's store (BR-IC-21, 27), the plane (BR-IC-12); fail closed (no answer is never a pass); transactions roll back on error (M1's `withTransaction`); the global error handler as M1 |
