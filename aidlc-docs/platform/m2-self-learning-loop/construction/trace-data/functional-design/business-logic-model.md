# Business Logic Model: U4 `trace-data`

**Rules**: `business-rules.md` (BR-TD-nn). **Status**: revised under OBS @ `prd-observability-v1.2` (RV104),
awaiting approval; GAP-TD-001 (soorma-prd#57) is Resolved — PRD amended. Every v1.2 change is marked *(v1.2)*. Services hold no business rules: each S5 entry point runs its
perimeter path, calls one `packages/trace` method, and returns (`component-methods.md` §6).

---

## 1. Submitting Spans (`submitSpans`, BR-TD-01 to 22)

```
POST /spans  (S5, credential-only: no draft, no envelope)
 |
 |-- 1 body > body bound (bounds.json) ---------------------> 413 payload_too_large   (refused)
 |-- 2 Soorma-Delegation, or no / malformed credential -----> 401 credential_refused  (refused)
 |-- 3 verification, then expiry ---------------------------> 401 refused / expired   (refused)
 |-- 4 environment is not E, or revoked --------------------> 401 credential_refused  (refused)
 |     revocation state unreadable -------------------------> 503 unavailable         (failed)
 |-- 5 Soorma-Contract-Version, then
 |     Soorma-Span-Contract-Version not in {1} --------------> 400 unsupported_contract_version
 |-- 6 parse: not JSON, or a container above the items ------> 400 malformed_request   (refused)
 |
 v  packages/trace ingest(E, instance, submission)
 |-- count items in submission order; beyond 512 -> rejected beyond_bound, not judged
 |-- judge each other item (SC steps 1 to 9; one reason table; content budget at step 4)
 |       rejected -> listed {pointer, reason, traceId?, spanId?}
 |-- normalize accepted items (drop unknown members, strindex, empty keys; warn)
 |-- BEGIN transaction
 |     read settings in effect (empty table -> th = 0, keep_content)
 |     sample accepted items by R >= T  -> kept, or counted droppedBySampling
 |     for each kept item, in submission order: the identity rule        (v1.2)
 |       identity not recorded or spent in E -> record it:
 |         capture: drop_content removes content by structure.json; set content state
 |         stamp E, logical agent, instance, class asserted, content state,
 |               recorded at (one per transaction), span contract version
 |         insert identity row (trace_identities), then the item (trace_items)
 |       repeat: same logical agent, structure matches -> alreadyRecorded, nothing written
 |       otherwise ------------------------> rejected duplicate
 |     insert ONE attribution record (submitSpans; agent actor; no chain, no origin)
 |   COMMIT  ---------------------------------------------------> 200 SubmissionResult
 |   any failure: ROLLBACK -------------------------------------> 503 unavailable (failed)
```

Text form of the diagram: a submission passes six whole-submission checks in `errors.md`'s order. A
refusal at any of them records nothing and returns no settings. An accepted body goes to `ingest`,
which counts items against the item bound, judges each item within it, and normalises the accepted
ones. One transaction then reads the settings and samples. *(v1.2)* Each kept item, in submission order,
meets the identity rule: an identity not yet recorded in E is recorded (captured, stamped, its identity
row and then its item inserted); a repeat by the same logical agent with matching structure is counted
already recorded and writes nothing; any other item under a recorded identity is rejected duplicate.
The transaction inserts one attribution record and commits. Any failure in the transaction rolls it back and
returns `unavailable`, with no settings.

**Outcomes and what each leaves behind**:

| Outcome | Status | Items recorded | Attribution record | Settings in the response |
|---|---|---|---|---|
| Refused (steps 1 to 6) | 4xx | none | none | none |
| Availability failure (step 4's read, or the transaction) | 503 `unavailable`, `Retry-After` | none | none | none |
| Accepted, any number of items (zero included; all repeats included *(v1.2)*) | 200 | the kept items not already recorded and not `duplicate` *(v1.2)* | exactly one | yes |

**The identity rule** *(v1.2)* (BR-TD-20, 33, 34; OBS @ v1.2 FR-008, `prd.md`:377; §7a *Item Identity*,
`prd.md`:661 to :704):

| Kept item meets | Outcome | Written | In the response |
|---|---|---|---|
| No identity recorded or spent in E (earlier items of the submission included) | Recorded | Its identity row and its item | Counted in `accepted` |
| A recorded asserted item, the same logical agent (any instance), structure matching (BR-TD-33) | Repeat | Nothing; the recorded item keeps its stamps and content | Counted in `alreadyRecorded` |
| A recorded item otherwise, or a spent identity (none in M2) | Rejected | Nothing | Listed in `rejected[]`, reason `duplicate` |

An item rejected before sampling, or dropped by it, never meets the rule and spends no identity. *First*
means first committed: a racing submission waits on the other's uncommitted identity row, then meets
its outcome. The four counts sum to the item count (BR-TD-21).

## 2. Judging One Item (BR-TD-05 to 12)

1. The item's place in submission order is counted first. Beyond the item bound, it is rejected
   `beyond_bound` and nothing else is looked at.
2. Its resource, its scope and the span are judged together against `span-item.schema.json`, under
   the declared version. A failure in the resource or the scope is a failure of every item under it.
3. Errors map to reasons through one table, and the **first** reason in SC §Item judgement's order is
   the item's reason. The order: `missing_member`, `type` (a lone surrogate included),
   `identifier_malformed`, `identifier_zero`, `member_over_bound` (the content budget here: JCS bytes
   of each of the nine content keys' values, against Bc), `reserved_attribute`,
   `attribute_key_repeated`, `reserved_event_name`, then recognition (`missing_member` for a
   continuation without a parent, `continuation_member`, `required_attribute_missing`).
4. Otherwise it is accepted, with its recognised kind (or `unrecognised`) stored for the read's
   filter.

## 3. Settings (BR-TD-16, 22; TD-Q6 A)

- `packages/trace` creates `trace_settings` (environment, sampling threshold, capture value,
  effective from, set-by reference) in migration `0007`. U4 never writes a row.
- `settings(E, at)` returns the row with the latest `effective from` at or before `at`, otherwise the
  built-in defaults. Ingest calls it inside its transaction, with the transaction's time.
- **The seam for U5**: `setSettings(E, human, change, effectiveFrom)` inserts a row, with the set-by
  reference pointing to its attribution record (M2-FR-14). Ingest's read does not change, and
  "never retroactive" holds because a row only applies from its own `effective from`.

## 4. Reading Traces: the Agent (`readTraces`, BR-TD-23 to 29)

```
POST /trace-reads  (S5, envelope-bearing: draft in the body's draft member)
 |-- steps 1 to 5 as M1's S4 (draft-in-body reading at step 5)
 |-- 6 body and draft schema: selection, cursor, limit (amended, TD-NFR-Q9 A); stamped / unknown fields
 |-- admission O5 to O12 (origin stamped under C-4; denied without autonomy, O12)
 |-- evaluate {trace:read}: isHumanOnly first, then containment through P11 --> 403 forbidden
 v  packages/trace readItems(E, selection, page)
 |-- BEGIN; keyset query on (recorded at, trace, span) keyed on E
 |   attribution record (readTraces; agent with chain and origin)
 |   COMMIT ---------------------------------------------------> 200 { items, nextCursor? }
 |   failure: ROLLBACK -------------------------------------------> 503 unavailable
```

Text form: the read runs M1's envelope-bearing path (presenter, draft, admission, authority), then one
query keyed on E for the selection's page, with one attribution record in the same transaction.
`trace:read` reaches every item in E, so nothing is filtered after the query.

## 5. Eval's Internal Read (`traceFactsForEval`, BR-TD-30)

One query keyed on (E, trace): the root item's instance, the distinct logical agents, the earliest
recorded at. No principal, no surface, no attribution record, no content. A failure returns no
answer, which U9's caller treats as refusing.

## 6. P7 and the Store (BR-TD-17 to 20)

- **Migration `0007`**: `trace_identities` (environment, trace, span as its primary key; recorded at) *(v1.2)*,
  the identity kept apart from the item (BR-TD-34); `trace_items` (environment, trace, span as its key, a
  foreign key to `trace_identities` *(v1.2)*; parent; name;
  kind; times; status; the recognised kind; the stamps as columns; resource, scope, span attributes,
  events and links as recorded, after capture), `trace_settings` (§3). Indexes for the read's keyset
  and for `traceFactsForEval` are chosen at Code Generation.
- **Migration `0008`**: drops and recreates `0005`'s `attribution_envelope_bearing_operations` and
  `0004`'s `attribution_envelope_free_operations` with `submitSpans` added. `0004` and `0005` are not
  edited.
- **S5's store role** (grants on `trace_items`, `trace_settings`, the registration and revocation
  reads, `INSERT` on `attribution_records`) is designed at Infrastructure Design (TD-Q7 A), as M1's
  `0006` did for S4.

---

## 7. Security Compliance (per clause, at Functional Design)

Deployment context `local-only`: every *(hosted)* clause is **N/A for the milestone, carried**, by
reference to `aidlc-state.md`, *Carried Security Obligations*.

| Rule | Outcome | Clauses |
|---|---|---|
| SECURITY-01 | Compliant; 1 clause N/A for the milestone, carried | In transit: S5 reaches E's store over TLS as M1's services do (`hostssl`); S5's own listener's TLS is M1's pattern, confirmed at Infrastructure Design. At rest with managed keys: carried |
| SECURITY-02 | N/A | U4 designs no network intermediary; the local stack's routing is Infrastructure Design's |
| SECURITY-03 | Compliant; 1 clause N/A for the milestone, carried | M1's structured logger in S5; events with request identifiers (BR-TD-31); no content, attribute value, body, credential or cursor logged. Centralized log service: carried |
| SECURITY-04 | N/A | No HTML served |
| SECURITY-05 | Compliant | Type, length and format by schema: span contract v1's allowlist schema per item, every member bounded (BR-TD-06, BR-SC-17), `TraceIdentifier` and `SpanIdentifier` patterns, the content budget (BR-TD-09); arrays: the item bound and the schema's count bounds (BR-TD-05); the body bound first (BR-TD-02); `readTraces`' body closed, its arrays and window bounded at NFR (BR-TD-25); parameterized SQL only (M1's `sql()`); sanitization: content is stored and returned as JSON data, never rendered as HTML by U4 |
| SECURITY-06 | N/A | No IAM policy. S5's database role is designed at Infrastructure Design, least privilege as `0006` |
| SECURITY-07 | N/A at Functional Design | S5's ports and the local stack's network are Infrastructure Design's (TD-Q7 A); 2 *(hosted)* clauses carried |
| SECURITY-08 | Compliant | *(v1.2)* `duplicate` discloses only that an identity is recorded or spent in E, never whose item, when or what, and another agent's item never replaces a recorded one (BR-TD-07, 20). Deny by default: both operations name `agentCredential`; `submitSpans` needs a valid unrevoked credential of E (O1 to O4), `readTraces` `trace:read` by P3 (BR-TD-24); object level: every query keyed on E, a supplied scope refused (BR-TD-28), a cursor bound to its caller and selection (BR-TD-26); function level: the human-only class refused first (BR-TD-24); token validation on every request (M1's P1, P5). CORS: N/A (no browser surface) |
| SECURITY-09 | Compliant | Generic Problem bodies (U1 BR-WC2-22); no default credential; directory listing, storage, sample apps: N/A |
| SECURITY-10 | Compliant; 1 clause N/A for the milestone, carried | No new dependency designed: JSON Schema validation and JCS are U2's and M1's (`packages/jcs`); the lock file and scanner as M1. SBOM: carried |
| SECURITY-11 | Compliant | Security logic in P1, P3 and P7 and in `packages/trace`'s judge, never in S5; defence in depth (the body bound, the credential, the schema, the reserved namespace, the store's unique key and CHECKs); rate limiting by S5's throttle (BR-TD-32); misuse cases in `business-rules.md` |
| SECURITY-12 | N/A | U4 issues and stores no credential; it verifies M1's agent credential through P1 |
| SECURITY-13 | Compliant | Untrusted OTLP JSON validated against an allowlist schema before use, unknown members dropped (BR-TD-06, 10); critical changes recorded with actor and time (BR-TD-18); items never rewritten: the first recorded wins, a repeat writes nothing, there is no `UPDATE` path (BR-TD-20, 33; OBS @ v1.2 §7a, `prd.md`:663 to :666) *(v1.2)* |
| SECURITY-14 | Compliant; 3 clauses N/A for the milestone, carried | Monitoring as M1 (S5 health and metrics, Infrastructure Design). Alerting, log integrity, retention: carried |
| SECURITY-15 | Compliant | Every external call handled: E's store and P7 (BR-TD-17, 19, 29), the revocation read (BR-TD-02); fail closed (`unavailable`, never a pass); transactions roll back (M1's `withTransaction`); the global error handler as M1 |

No blocking security finding.
