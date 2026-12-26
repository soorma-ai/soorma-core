# Business Logic Model: U5 `trace-control`

**Rules**: `business-rules.md` (BR-TC-nn). **Status**: awaiting approval. Services hold no business rules: each
S2 entry point runs M1's HC path (presenter, credential, contract version, schema, authority), calls one
`packages/trace` method, and returns (`component-methods.md` §6). Pin, release, `reachesSpan` and `spanExists`
have no surface: later units call them in their own transactions.

---

## 1. Setting the Settings (`setTraceSettings`, BR-TC-05 to 09)

```
POST /trace-settings  (S2, environment credential, no envelope)
 |-- 1 body bound ------------------------------------------> 413 payload_too_large
 |-- 2 a soorma_ec_ credential (an agent's is refused) -----> 401 credential_refused
 |-- 3, 4 P5 verify, expiry; O4 environment, O3 revocation -> 401 / 503 unavailable
 |-- 5 contract version (since 0.2.0) ----------------------> 400 unsupported_contract_version
 |-- 6 schema: closed; sampling and/or capture; no effectiveFrom
 |                                                --------> 400 malformed_request / unknown_field
 |-- 9 trace:configure in E (evaluateHuman) ----------------> 403 forbidden
 v  packages/trace setSettings(deps, tx, E, human, change)
 |-- BEGIN
 |   lock E (transaction-scoped advisory lock)
 |   latest row in E (or the defaults); now = S2's clock
 |   11 now later than the latest effective from? no ------> 409 condition_not_met, ROLLBACK
 |   attribution record (setTraceSettings; the human)
 |   insert row: both values (the change, the rest carried), changed, set_by
 |   settingsView(tx, E, now)
 |   COMMIT -------------------------------------------------> 200 the settings view
 |   failure: ROLLBACK --------------------------------------> 503 unavailable
```

Text form: the change runs S2's HC path through `trace:configure`. In one transaction it takes E's write lock,
reads the latest change and the time, refuses a time not later than the latest change, writes the
attribution record and the new row (carrying the unchanged setting), and returns the view read in the same
transaction.

## 2. Reading the Settings (`readTraceSettings`, BR-TC-10 to 12)

```
GET /trace-settings  (S2, environment credential)
 |-- steps 1 to 5 as section 1; no body, no parameter -----> 400 malformed_request on a query string
 |-- 9 held set read once: trace:configure or trace:read --> 403 forbidden
 v  BEGIN; settingsView(tx, E, now); attribution record (readTraceSettings); COMMIT
                                                  --------> 200 { current: { sampling, capture } }
```

`settingsView(tx, E, at)`, per setting: the latest row with `effective_from` at or before `at` whose `changed`
includes the setting; its value, its `effective_from`, and its `set_by` joined to `attribution_records` for the
principal. No such row: the built-in default, `effectiveFrom` and `setBy` null.

## 3. The Human's Read (`readTraces` on S2, BR-TC-13 to 17)

```
POST /trace-reads  (S2, environment credential, no draft)
 |-- steps 1 to 5 as section 1
 |-- 6 schema: S5's selection, limit, cursor; no draft ----> 400 malformed_request / unknown_field
 |-- 9 trace:read in E (evaluateHuman) ---------------------> 403 forbidden
 v  packages/trace readItems(deps, { reader: human, selection, cursor, limit })
 |-- cursor checked (the human's tagged digest) ------------> 400 malformed_request at /cursor
 |-- BEGIN; U4's keyset query keyed on E; the page's items
 |   attribution record (readTraces; the human, no envelope)
 |   COMMIT -------------------------------------------------> 200 TracePage
 |   failure: ROLLBACK --------------------------------------> 503 unavailable
```

One read path for both readers (TC-Q3 A): only the record and the cursor's binding differ by reader.

## 4. Pin and Release (BR-TC-18 to 24)

```
caller's transaction (Memory or Eval, a later unit)
 |-- pin(tx, E, spans[], citing)
 |     each span recorded in E? any not -----> absent (nothing created)
 |     insert a held pin per span not already held for citing ---> pinned
 |-- release(tx, E, citing)
 |     set released_at on every held pin of citing ----------------> released (none: no error)
 |-- isKept(tx, E, trace, span)
       a held pin on span, or on a descendant? (walk parent links up from each held pin
       in (E, trace); stop at an unrecorded parent or a span already visited)
```

No principal and no attribution record (C-2). A store failure throws `unavailable`; the caller's
transaction rolls back with it.

## 5. The *Reaches* Answer (BR-TC-25, 26)

`reachesSpan(E, span, effectiveSet)`: P11's containment of `{trace:read}` in the effective set the caller
computed; never widened. `spanExists(tx, E, span)`: an item recorded in E for (trace, span). The caller
combines them into one answer and refuses a citation unless both hold.

## 6. The Store (BR-TC-01, 18, 24, 30)

- **Migration `0009`** (after `0008`; `0007` not edited): `trace_settings.changed` (NOT NULL DEFAULT both,
  CHECK non-empty subset); the pin table (BR-TC-18: foreign key to `trace_items`, the partial unique index of
  held pins); **S2's grants**: `SELECT, INSERT` on `trace_settings`, `SELECT` on `trace_items`. Nothing on the
  pin table for any role. Indexes, names and the lock's key derivation: Infrastructure Design and Code
  Generation.
- **Roles**: S2 as `soorma_env_app`; S5 as `soorma_env_plane`, unchanged by U5.

---

## 7. Security Compliance (per clause, at Functional Design)

Deployment context `local-only`: every *(hosted)* clause is **N/A for the milestone, carried**, by reference to
`aidlc-state.md`, *Carried Security Obligations*.

| Rule | Outcome | Clauses |
|---|---|---|
| SECURITY-01 | Compliant; 1 clause N/A for the milestone, carried | In transit: S2 reaches E's store over TLS as M1 (`hostssl`); S2's listener as M1. At rest with managed keys: carried |
| SECURITY-02 | N/A | U5 designs no network intermediary |
| SECURITY-03 | Compliant; 1 clause N/A for the milestone, carried | M1's structured logger in S2; events with request identifiers (BR-TC-28); no body, credential, cursor, item content or principal in clear logged. Centralized log service: carried |
| SECURITY-04 | N/A | No HTML served |
| SECURITY-05 | Compliant | Every request body closed and typed: the settings body's closed enumeration and `SamplingThreshold` pattern and length (BR-TC-05); the read's selection, cursor and limit as S5's, each bounded (BR-TC-13); the settings read takes no parameter, a query string refused (BR-TC-10); body bounds at NFR Requirements (BR-TC-29); parameterized SQL only (M1's `sql()`); returned content is JSON data, never rendered |
| SECURITY-06 | Compliant | No IAM policy. Database least privilege (TC-Q2 B): S2 gets only what its three operations call, no `UPDATE` or `DELETE` on any trace table, nothing on the pin table (BR-TC-24, 30); confirmed at Infrastructure Design |
| SECURITY-07 | N/A at Functional Design | No new service, port or network (TC-Q8 A); 2 *(hosted)* clauses carried |
| SECURITY-08 | Compliant | Deny by default: each operation names `environmentCredential`; function level: `trace:configure` for the change, `trace:configure` or `trace:read` for the settings read, `trace:read` for the human's read, by P3 (BR-TC-06, 10, 14); `trace:configure` human-only, an agent credential refused at step 2 (TC-TC-008); object level: every query keyed on E, a supplied scope refused (BR-TC-27), a cursor bound to its reader and selection, human and agent cursors disjoint (BR-TC-16); token validation on every request (P1, P5). CORS: N/A (no browser surface) |
| SECURITY-09 | Compliant | Generic Problem bodies (U1 BR-WC2-22); `condition_not_met` names only the condition; no default credential; directory listing, storage, sample apps: N/A |
| SECURITY-10 | Compliant; 1 clause N/A for the milestone, carried | No new dependency designed; the lock file and scanner as M1. SBOM: carried |
| SECURITY-11 | Compliant | Security logic in P1, P3, P11 and `packages/trace`, never in S2's handlers; defence in depth (closed schemas, the credential class, the store's keys, foreign keys and CHECKs, insert-only settings); rate limiting by S2's throttle (BR-TC-29); misuse cases in `business-rules.md` |
| SECURITY-12 | N/A | U5 issues and stores no credential; it verifies M1's environment credential through P1 and P5 |
| SECURITY-13 | Compliant | Untrusted input validated against closed schemas before use; critical changes (each settings change) recorded with actor and time (BR-TC-08); settings rows never updated or deleted (BR-TC-04); the kept rule's walk over agent-asserted parent links bounded by a visited set (BR-TC-21) |
| SECURITY-14 | Compliant; 3 clauses N/A for the milestone, carried | Monitoring as M1 (S2 health and metrics). Alerting, log integrity, retention: carried |
| SECURITY-15 | Compliant | Every store call handled: a failure is `unavailable`, never a pass (BR-TC-08, 12, 19); transactions roll back whole (M1's `withTransaction`); pin's failure rolls back the caller's transaction; the global error handler as M1 |

No blocking security finding.
