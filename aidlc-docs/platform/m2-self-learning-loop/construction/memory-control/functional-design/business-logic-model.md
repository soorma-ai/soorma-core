# Business Logic Model: U6 `memory-control`

**Rules**: `business-rules.md` (BR-MC-nn). **Entities**: `domain-entities.md`. **Status**: awaiting approval.
The open points MC-FD-1 to MC-FD-4 are resolved (RV177-Q1 to Q4 A).

Services hold no business rules. Each S2 entry point runs M1's human path (presenter, credential, contract
version, schema, authority; steps 1 to 6 of `contract/conventions/errors.md` *Check order*), calls one
`packages/memory` function, and returns (`component-methods.md` §4). Authority for an operation on a
candidacy is evaluated inside its transaction, because D comes from the candidacy (MC-Q5 A). The
data-access functions (BR-MC-40, 41) and the sweep (BR-MC-28) have no surface.

---

## 1. Register a domain (`registerDomain`, BR-MC-01 to 03)

```
POST /knowledge-domains  (S2, environment credential, no envelope)
 |-- 1 to 5 M1's path (an agent credential: 401 credential_refused at step 2)
 |-- 6 body {name}: DomainName; closed -------------------> 400 malformed_request / unknown_field
 |-- 9 memory:domain-manage in E -------------------------> 403 forbidden
 v  packages/memory registerDomain(deps, E, human, name)
 |-- BEGIN
 |   attribution record (registerDomain; the human; target the domain)
 |   insert knowledge_domains (active, registered_by, attribution_ref)
 |   11 unique (E, name) violated ------------------------> 409 name_taken, ROLLBACK
 |   COMMIT ----------------------------------------------> 200 KnowledgeDomain
 |   store failure: ROLLBACK -----------------------------> 503 unavailable
```

## 2. Read domains (`readDomains`, BR-MC-04 to 06)

```
GET /knowledge-domains[?cursor]
 |-- 9 memory:domain-manage: every domain in E, by name, paged
 |     only memory:approve:{D} members: the domains whose member is held, paged (RV177-Q3 A)
 |     neither -------------------------------------------> 403 forbidden
 |-- one transaction: the page; attribution record (readDomains) -> 200 page

GET /knowledge-domains/{D}
 |-- 6 D against DomainName -------------------------------> 400 malformed_request
 |-- 9 memory:domain-manage or memory:approve:{D}, else ---> 403 forbidden (whether or not D exists)
 |-- 11 D unregistered, holder of domain-manage ----------> 409 condition_not_met (not_registered) (RV177-Q4 A)
 |-- one transaction: the record; attribution record ------> 200 KnowledgeDomain
```

## 3. The grant-validity query (BR-MC-07 to 09)

```
U3 grantToHuman(memory:approve:{D}) -> checkGrantCeiling (deadline 1000 ms)
 |-- FamilyValidity['memory:approve:'] = memoryFamilyValidity (in-process)
 |     domainActive(E, D): yes | no; a store failure: no-answer
 |-- yes -> the grant proceeds (U3, unchanged)
 |-- no -> 400 unknown_permission; no answer -> 503 unavailable
 (no attribution record for the query, C-2)
```

## 4. List and review (`listCandidates`, `review`; BR-MC-10 to 14)

```
GET /knowledge-domains/{D}/candidates[?cursor]
 |-- 9 memory:approve:{D} --------------------------------> 403 forbidden
 |-- one transaction: open candidacies in D by (proposed_at, id), paged; attribution record -> 200

GET /memory/candidates/{id}          ({id}: the candidacy's, RV177-Q2 A)
 |-- BEGIN
 |   read the candidacy in E: absent ----------------------> 403 forbidden
 |   9 memory:approve:{candidacy.domain} -----------------> 403 forbidden (the same answer)
 |   11 outcome not open ---------------------------------> 409 condition_not_met (not_a_candidate)
 |   the record (content, tier, writer); its citations
 |   the proposal's attribution record: origin, chain
 |   per citation: reachesSpan(reviewer's effective set) ?
 |       renderSpans(tx, E, reached spans) (packages/trace, BR-MC-12a) : the reference only
 |   attribution record (reviewCandidate)
 |   COMMIT ----------------------------------------------> 200 CandidateReview (with the widening statement)
```

## 5. Approve and reject (`approve`, `reject`; BR-MC-15 to 27, 31)

```
POST /memory/candidates/{id}/approval {tier}    |    POST /memory/candidates/{id}/rejection {reason?}
 |-- 6 closed body; tier semantic|procedural; reason <= 1024 chars -> 400
 v  packages/memory approve | reject(deps, E, human, id, act)
 |-- BEGIN
 |   SELECT candidacy, record FOR UPDATE (in E): absent --> 403 forbidden
 |   9 evaluateHuman(memory:approve:{D}) at the act -----> 403 forbidden (O3, O8)
 |   11 outcome not open --------------------------------> 409 condition_not_met (not_a_candidate)
 |   grantProvenance(E, human, memory:approve:{D}): all holding grants, ordered (GAP-MC-001)
 |       empty -------------------------------------------> 403 forbidden
 |   allocate the act's attribution id
 |   settle(references only) under 1000 ms
 |     throw | no answer | other direction | not-settled:
 |       ROLLBACK; new transaction: the act's attribution record
 |                                ------------------------> 409 not_settled (503 if the record fails)
 |     settled-approved (approve act):
 |       record: tier, scope environment, session_id null, approved
 |       candidacy approved; approval record (approved, provenance, core.single-actor.v1)
 |       pins kept
 |     settled-rejected (reject act):
 |       record: none, domain null, current_candidacy null
 |       candidacy rejected, reject_reason (GAP-MC-002); approval record (rejected, ...)
 |       SAVEPOINT; release(E, memory, candidacy)
 |         failure: ROLLBACK TO SAVEPOINT; release_pending true
 |   attribution record (approveCandidate | rejectCandidate)
 |   COMMIT ----------------------------------------------> 200 ApprovalRecord
 |   store failure: ROLLBACK -----------------------------> 503 unavailable
```

## 6. The release sweep (BR-MC-28, 29)

```
S2 start, then every interval (NFR Requirements)
 |-- SELECT rejected candidacies with release_pending FOR UPDATE SKIP LOCKED LIMIT n
 |-- per candidacy, its own transaction: release(E, memory, candidacy); release_pending false
 |-- a failure: logged; left pending; retried next interval (no attribution record)
```

## 7. Approval history (`approvalHistory`, BR-MC-33)

```
GET /knowledge-domains/{D}/approval-records[?cursor]
 |-- 9 memory:approve:{D} --------------------------------> 403 forbidden
 |-- one transaction: approval records in D by (recorded_at, id), paged,
 |     each with its candidacy's reject_reason; attribution record
 |                                ------------------------> 200 page of ApprovalHistoryEntry
```

## 8. U7's path through U6's functions (BR-MC-40 to 42)

```
U7 writeMemoryRecord -> [U7: memory:write, reach per citation] -> insertAgentRecord(tx, E, ...)
U7 proposeCandidate  -> [U7: memory:propose, writer is proposer, reach] -> openCandidacy(tx, E, ...)
                          -> U5 pin(tx, E, record's citations, {memory, candidacy id})
U6 tests             -> insertAgentRecord, openCandidacy (spans submitted through U4), never raw SQL
```

## Misuse and failure cases (SECURITY-11)

| Case | Outcome |
|---|---|
| An agent tries to approve (*done when* 6) | Refused at S2 step 2; `memory:approve:{D}` is human-only and never grantable to an agent (PF §8b); the seam is not called |
| A holder of another domain's member approves (*done when* 7) | `forbidden` before the seam (BR-MC-17) |
| Probing for candidates or domains by id or name | `forbidden` alike for absent, other-environment and unheld (BR-MC-05, 11) |
| A grant revoked between review and act | `forbidden` at the act (O3; BR-MC-17, 19) |
| A routing seam trying to approve a rejection, or to promote to another tier | Not settled (BR-MC-20); tier and scope come from the act only (BR-MC-24) |
| A seam that hangs or is down | Not settled within 1000 ms; nothing changes; the act stays attributed (BR-MC-23) |
| A caller-supplied environment or scope | Refused (O4; BR-MC-15) |
| A failed pin release | The rejection stands; the sweep releases it later (BR-MC-27, 28) |
| An attribution outage | `unavailable`; nothing changes or returns (BR-MC-45, C-1) |
