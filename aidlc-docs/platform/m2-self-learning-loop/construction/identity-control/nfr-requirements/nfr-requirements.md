# NFR Requirements: U3 `identity-control`

**Unit**: U3 `identity-control`, the control face of Identity (ticket for #63).
**Profile**: ID §10 *NFR Profile* @ `prd-identity-v1.1` (`f16e179`), M2-NFR-07. Plane face,
control: its properties are carried verbatim; only the values it leaves open were asked.
**Answers**: IC-NFR-Q1 B; IC-NFR-Q2 to Q7 A (RV85, audit 2026-12-22T20:22:58Z).
**Design**: `construction/identity-control/functional-design/` (approved 2026-12-22T20:17:34Z),
cited as BR-IC-nn.
**M1 values cited**: `services/control-gateway/src/settings.ts`; NFR-EHA-04, 05, 07, 10, 19, 21
(`m1-walking-skeleton/construction/env-human-access/nfr-requirements/`); NFR-OI-11, 15, 23, 25
(`.../org-identity/nfr-requirements/`).

---

## 1. ID §10's Properties, Carried

| ID | Property | Requirement | Source | Verification |
|---|---|---|---|---|
| NFR-IC-01 | Consistency | "Read-your-writes for the actor". A registration and a grant commit before their answer; the next request sees them. U3 adds no lifecycle effect, so ID §10's propagation bound is untouched | ID §10; NFR-OI-15; NFR-EHA-10 | A test: register a human, then grant to them in the next request; the grant finds the principal |
| NFR-IC-02 | Durability | "**Highest** for the human principal record": `synchronous_commit` on; the principal, its enrollment record and the organization-level record in **one** transaction (BR-IC-22) | ID §10; NFR-OI-15 | `internal.test.ts`: a failure injected after the first insert leaves no row of the three |
| NFR-IC-03 | Human-in-the-loop latency | "Interactive for sign-in and credential issuance; not a constraint elsewhere". Registration and grants are elsewhere: **no latency target**. Their only bounds are their waits (NFR-IC-04, 05) | ID §10 | Review: no latency assertion; the waits' tests |
| NFR-IC-04 | Auditability | "Every operation recorded, at organization level, in each affected environment, or both": `registerHuman` writes both (BR-IC-26, 28); grants and agent registrations write E's (M1) | ID §10; PF FR-025 | TC-IC-001 (both records); M1's tests |
| NFR-IC-05 | Abuse resistance | "Sign-in and first authentication bounded per principal": M1's bound, unchanged, applies to the new human's first authentication. `registerHuman` and grants run under S2's 64 request permits, 1-second wait (NFR-EHA-04). Per-principal and per-source limits stay carried to the first hosted deployment (NFR-EHA-06) | ID §10, FR-008; NFR-EHA-04, 06 | M1's bound and `throttle.test.ts`, unchanged and green |
| NFR-IC-06 | Coverage checks | "Fan out per environment; complete with the slowest, or fail closed": registration checks one environment, E (BR-IC-21); authority that cannot be read is `unavailable` | ID §10, FR-014 | The store-unavailable test (BR-IC-21) |
| NFR-IC-07 | The organization level | "Its outage stops new sign-ins and organization operations at once": `registerHuman` is `unavailable` while S1 cannot answer; grants are `unavailable` as M1 (`principalExists`) | ID §10; BR-IC-25 | `org-level.test.ts`: S1 refused or unreachable is 503 |

## 2. Values Set at This Stage

| ID | Property | Requirement | Source | Verification |
|---|---|---|---|---|
| NFR-IC-08 | The `registerHuman` call to S1 | **One attempt, no retry; a 5-second deadline for this call only**, over connect, TLS, send and read. It takes one of M1's **8 shared S1-call permits**, waiting at most **1 second** for it; the answer is capped at **64 KiB** and checked to exactly its shape. Any failure is `unavailable` (503, `Retry-After: 5`), logged `orglevel.unavailable`. **M1's three reads keep 2 seconds** (NFR-EHA-07). A missed deadline after S1 committed is DL-1 | IC-NFR-Q1 B; NFR-EHA-05, 07; BR-IC-25, 27 | Stub S1: an answer at 4.9 s succeeds; at 5.001 s, 503 at 5 s; a read at 2.001 s still 503 at 2 s; with 8 calls held, a registration gets 503 after 1 s; a 64 KiB + 1 answer is 503 |
| NFR-IC-09 | The family check | **One deadline of 1 second for all of a grant's `FamilyValidity` questions**, asked **one member at a time** (one store connection per grant). A member not answered within the deadline is `no-answer`, so the grant is `unavailable` (BR-IC-11). At most 32 distinct members (`GrantRequest` `maxItems: 32`) | IC-NFR-Q2 A; BR-IC-11, 12 | A test implementation answering after 1.001 s: `unavailable`; an instrumented implementation: never two questions in flight |
| NFR-IC-10 | Retention of the organization-level record | **Kept; never pruned in M2.** No pruner is built; the app role has no `DELETE` on `org_attributions` (BR-IC-30). *Prunable* (ID §7a) allows pruning and does not require it. A later milestone building attribution pruning (PF's dependent record class) includes this table: the seam | IC-NFR-Q3 A; NFR-EHA-21 | Review: no pruning job and no `DELETE` on the table; BR-IC-30's privilege test |
| NFR-IC-11 | S1's internal body bound | **4 KiB** for `registerHuman`'s body; a larger body is refused before parsing, logged `internal.call_refused`. M1's three reads keep taking no body | IC-NFR-Q4 A; BR-IC-31 | `internal.test.ts`: a 4,096-byte body parsed; 4,097 bytes refused, nothing written |
| NFR-IC-12 | Replay of the signed write | **No replay store** (stated below, §3) | IC-NFR-Q5 A; SECURITY-13 | `internal.test.ts`: a delivered call replayed within its lifetime answers `principalExists` and writes nothing; a body altered after signing is refused (BR-IC-31) |
| NFR-IC-13 | Alert rules | `deploy/monitoring/alerts.yaml` gains rules over **`human.registration_refused`** and **`grant.ceiling_refused`**; **none** over `human.registered`. Nothing evaluates them in M2 (SECURITY-14's *(hosted)* clauses carried) | IC-NFR-Q6 A; NFR-EHA-19; NFR-OI-23, 24 | M1's rule test, extended: every rule names an event BR-IC-33 defines, and every event is emitted by its flow |
| NFR-IC-14 | The verifier for generated material | **M1's Argon2id verifier, unchanged** (NFR-OI-11), one hash per registration under M1's hashing permit; first authentication verifies it on M1's path, with M1's decoy timing (P-10) | IC-NFR-Q7 A; BR-IC-23 | A unit test: the stored verifier is M1's Argon2id PHC string with M1's parameters; TC-IC-002 (first authentication with generated material) |

## 3. Replay of the Signed Write (IC-NFR-Q5 A), as Answered

**Reasoning, as written.**
- M1's signed internal call (`packages/service-kit/src/crypto/internal-request.ts`, M1 P-06)
  binds the method, the full target and the hash of the exact body. It lives at most 60 seconds,
  with 30 seconds' leeway. A token is good only for the identical request.
- `registerHuman`'s body names the principal, so a token can only ever create the principal it
  names.
- **A replay of a delivered call** finds that principal and is refused as `principalExists`
  (BR-IC-24). Nothing is written and no material is issued.
- **A token taken before delivery** would be a first use, not a replay. A replay store cannot stop
  that. Only the transport can, and it is TLS 1.3 with the local CA as the only trust root
  (`services/control-gateway/src/org-level.ts`).
- A replay store (recording each write's `jti`) would refuse only what BR-IC-24 already refuses,
  and adds a table and its pruning.

**The M1 comment, amended at Code Generation** (`internal-request.ts`, its header). Today it reads:

> A captured token is therefore good only for the identical call; every internal operation is
> read-only, so an identical replay gains nothing.

It becomes:

> A captured token is therefore good only for the identical call. The read-only operations gain
> nothing from a replay. The one write, registerHuman, binds its body, so a replay names the
> principal the first call created and is refused (principalExists), writing nothing; a token taken
> before delivery would be a first use, which only the transport prevents (TLS 1.3, the local CA as
> the only trust root). No replay store is kept (U3 NFR-IC-12).

## 4. Carried and Unchanged

| ID | Property | Requirement | Source | Verification |
|---|---|---|---|---|
| NFR-IC-15 | Contract version | `CONTRACT_VERSION` `0.2.0`; `SUPPORTED_VERSIONS` `{0.1.0, 0.2.0}`; the per-operation gate (BR-IC-32) | DO-4; CG-WC-A4 A; U1 NFR-WC2-08 | QA TC-WC-002 runtime half, TC-WC-006, TC-WC-007 |
| NFR-IC-16 | E's store | M1's guarantees: one primary, `synchronous_commit` on, success only after commit, one transaction per write. E's `registerHuman` record is its own transaction after S1 commits (BR-IC-27) | NFR-EHA-10 | BR-IC-27's failure test |
| NFR-IC-17 | Security events | `human.registered`, `human.registration_refused`, `grant.ceiling_refused` (BR-IC-33); the actor by E's log pseudonym; never the new principal's identifier, the enrollment material or a token in a log | BR-IC-33; NFR-EHA-19; SECURITY-03 | `logs.test.ts`: the material and the identifier never appear |
| NFR-IC-18 | Scale | No capacity target: registrations and grants are an Admin's acts, as in M1 | ID §10 (rare, human-initiated) | Review |

## 5. Re-Checks

- **L1 coverage** (`functional-design/l1-coverage-matrix.md`): no row changes; covered 16, N/A 3,
  missing 0. Row 5 (the organization-level record) gains retention NFR-IC-10; row 7 (single use)
  is unaffected by NFR-IC-14.
- **Invariants** (`functional-design/invariant-coverage-matrix.md`): no row changes.
  - I2: NFR-IC-08's 503s are perimeter refusals.
  - I3: NFR-IC-12 rests on the signed call and the transport, never on network location.
  - I4: NFR-IC-10 keeps every organization-level record.
  - I1 to I10 stay Covered; I11 N/A.
- **Specification gaps**: none. Every value here is technical design under ID §10. No
  contract-backed question.

## 6. Security Compliance (per clause, at NFR Requirements)

Deployment context `local-only`: every *(hosted)* clause is **N/A for the milestone, carried**
(`aidlc-state.md`, *Carried Security Obligations*).

| Rule | Outcome | Clauses |
|---|---|---|
| SECURITY-01 | Compliant; 1 clause N/A for the milestone, carried | In transit: TLS to both stores and TLS 1.3 S2 → S1 (M1). At rest: carried |
| SECURITY-02 | N/A | No network intermediary added |
| SECURITY-03 | Compliant; 1 clause N/A for the milestone, carried | Events named, with request identifiers; no secret, token or identifier logged (NFR-IC-17). Centralized service: carried |
| SECURITY-04 | N/A | No HTML served |
| SECURITY-05 | Compliant | S1's internal body bound 4 KiB (NFR-IC-11); S2's 16 KiB (M1); at most 32 permissions per grant; schemas as the Functional Design |
| SECURITY-06 | N/A | No IAM policy; the org store's app role gains only `SELECT, INSERT` on one table |
| SECURITY-07 | Compliant; 2 clauses N/A for the milestone, carried | No new port; S1's internal listener as M1. Private subnets and endpoints: carried |
| SECURITY-08 | Compliant | Unchanged from the Functional Design: deny by default, object and function level, token validation per request |
| SECURITY-09 | Compliant | Generic errors; no default credential; versions current (M1's toolchain) |
| SECURITY-10 | Compliant; 1 clause N/A for the milestone, carried | No new dependency (`tech-stack-decisions.md`). SBOM: carried |
| SECURITY-11 | Compliant | Throttling (NFR-IC-05); bounded waits (NFR-IC-08, 09); misuse cases (Functional Design). Per-principal limits carried to the first hosted deployment, as M1 (NFR-EHA-06) |
| SECURITY-12 | Compliant | Argon2id verifier (NFR-IC-14); 256-bit generated material; M1's sign-in protections unchanged |
| SECURITY-13 | Compliant | Replay reasoned and tested (NFR-IC-12); records immutable and kept (NFR-IC-10) |
| SECURITY-14 | Compliant; 3 clauses N/A for the milestone, carried | Alert rules defined as files (NFR-IC-13); a dashboard as M1. Alerting service, log integrity, retention: carried |
| SECURITY-15 | Compliant | Every wait bounded and fail closed (NFR-IC-08, 09); no retry that could double a write; transactions roll back (NFR-IC-02) |
