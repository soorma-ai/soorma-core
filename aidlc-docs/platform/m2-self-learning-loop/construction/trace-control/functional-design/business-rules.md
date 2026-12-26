# Business Rules: U5 `trace-control`

**Unit**: U5 `trace-control`, the control face of Observability (ticket for #65; depends on U4, #64).
**Answers applied**: TC-Q1 A, TC-Q2 B, TC-Q3 A to TC-Q9 A (RV135, audit 2026-12-26T19:12:16Z); TC-Q10 to
TC-Q12 A (RV136, audit 2026-12-26T19:39:08Z); TC-Q13 A, TC-Q14 A (RV137, audit 2026-12-26T20:12:20Z).
**TC-Q13 A revises TC-Q5 A and TC-Q7 A**: the platform sets effective from; the request states no time, nothing
is scheduled, and the read has no scheduled list.
**PRDs**: OBS @ `prd-observability-v1.2` (`fbf7be3`); PF @ `prd-platform-foundations-v1.4` (`3bba87f`); ID @
`prd-identity-v1.1` (`f16e179`). Each read with `git show` at its tag; OBS lines cite `prd.md` at v1.2.
**Read with**: U4's `business-rules.md` (BR-TD-nn), which this file cites and never restates, and U4's code
as merged at `910aaaf` (PR 86).

Each rule names its implementation target and its verification target. "Step n" is the check order of
`contract/conventions/errors.md` (*Check order*). Test file names are indicative; Code Generation fixes them.
**Status**: awaiting approval.

---

## The settings record (M2-FR-13, 14; OBS §7a *Capture Setting*, *Sampling Setting*, FR-018)

| ID | Rule | Implementation | Verification |
|---|---|---|---|
| BR-TC-01 | **One history per environment, one row per change** (TC-Q4 A). U4's `trace_settings` (`0007`) is kept: each row holds **both** values in effect from its `effective_from`, and its `set_by` (the change's attribution record). U5's migration (`0009`, after `0008`) adds **`changed`**: the settings this row changes, a non-empty subset of {`sampling`, `capture`}, **NOT NULL with the default both** (TC-Q11 A), the meaning of every row written before U5. A row that changes one setting carries the other's value from the latest recorded row, or from the built-in default when there is none | `packages/env-store/migrations/0009_*.sql`; `packages/trace/src/settings.ts` | Migration test: the column, its CHECK and its default; U4's four owner-inserted rows (`plane-role.test.ts`:443, `restore.test.ts`:172, `packages/trace/test/store.ts`:69, `services/plane-gateway/test/flows.test.ts`:76) still insert, unedited |
| BR-TC-02 | **Ingest's read is unchanged** (TC-Q4 A; BR-TD-16): `settingsInEffect(tx, E, at)` still takes the row with the latest `effective_from` at or before `at`, so ingest applies both values of the row in effect, whichever setting it changed | `settings.ts` (unchanged) | U4's `settings.test.ts`, unedited; TC-TC-002 |
| BR-TC-03 | **Effective from is the platform's** (TC-Q13 A; OBS §7a, `prd.md`:748, :791; §10, :1514 to :1516): S2's time at the write, read **after** the environment's write lock is taken (BR-TC-07). The request states no time | `settings.ts` (`setSettings`) | A write's row has `effective_from` equal to the time the response states; a request with `effectiveFrom` is `unknown_field` (BR-TC-05) |
| BR-TC-04 | **Never retroactive** (OBS FR-018, :467; §10 *Failure Modes*, :1530): a row applies from its own `effective_from`; no row is updated or deleted, and an item keeps the content state it was recorded with. The interval in which an ingest transaction that read the settings before the write commits may still apply the earlier row is the **bounded interval** of OBS §10 (:1539); its value is NFR Requirements' (TC-Q8 A) | `trace_settings` insert-only (no `UPDATE` or `DELETE` granted to any role); `settings.ts` | TC-TC-003; the grants test: `UPDATE` and `DELETE` on `trace_settings` refused for `soorma_env_app` and `soorma_env_plane` |

## Setting the settings: `setTraceSettings` (M2-FR-14; OBS FR-018, §8a, §10)

| ID | Rule | Implementation | Verification |
|---|---|---|---|
| BR-TC-05 | **`setTraceSettings`, `POST /trace-settings` on S2**, control face, security scheme `environmentCredential`, `x-soorma-since: "0.2.0"`, no envelope (HC path). The body is **closed**: `{ sampling?: { threshold: SamplingThreshold }, capture?: 'keep_content' \| 'drop_content' }`, at least one of the two (`minProperties: 1`); **no `effectiveFrom`** (TC-Q13 A). On the request side `capture` is a closed enumeration and `threshold` references `SamplingThreshold` (`components.openapi.yaml`:310, DO-7). A member it does not define is `unknown_field`; `keep half` or a malformed threshold is `malformed_request` at its pointer, nothing written (TC-TC-009) | `contract/control-gateway.openapi.yaml`; S2 `src/edge/edge-handlers.ts` | TC-TC-009 (`/capture`, `/sampling/threshold`); `{}` is `malformed_request`; `effectiveFrom` and `scope` members are `unknown_field` |
| BR-TC-06 | **Check order**, as S2's other HC operations (`edge-handlers.ts`:1 to :40): step 1 the body bound; step 2 a `soorma_ec_` credential (P1), so **an agent's credential is `credential_refused`** (TC-TC-008); steps 3 and 4 P5, O4, O3; step 5 the contract version; step 6 the schema; step 9 **`trace:configure` in E** by `evaluateHuman` (`packages/authority/src/human.ts`:54), else `forbidden` (TC-TC-007); step 11 the ordering condition (BR-TC-07); then the write | S2 edge | TC-TC-007 (no `trace:configure`: 403, history unchanged); TC-TC-008 step 2 (an agent credential: 401, nothing written) |
| BR-TC-07 | **Ordering and serialisation** (TC-Q10 A, as it reads under TC-Q13 A). Writes to E's settings are **serialised per environment**: the write takes a transaction-scoped lock keyed on E before it reads the latest row, so two concurrent changes cannot both carry from the same row (one capture change and one sampling change at once would otherwise leave the second undoing the first). Under the lock it reads S2's time; **that time must be later than every `effective_from` recorded in E**, otherwise `condition_not_met` (step 11), the condition named (`errors[]`: pointer `""`, reason `settings_not_later`), and nothing is written. With platform-set times this refuses only a clock that went back, or a second change in the same instant. There is no cancel, reorder or schedule | `settings.ts` (`setSettings`): the lock is an advisory transaction lock on a key derived from E, which needs no table privilege | Two concurrent writes, one per setting: both rows present, the later one carrying the earlier one's value; a fixed clock at or before the latest row: 409, nothing written |
| BR-TC-08 | **The write**, in one transaction in E's store: the lock, the latest row, the time, the new row (both values, `changed`, `set_by`), and **one attribution record**: operation `setTraceSettings`, actor the human with the environment credential (`credential_kind` `environmentCredential`), no target, no envelope. The row's `set_by` is that record's identifier. A change naming the value already in effect is still a change: it is recorded. Either all is written or nothing (C-1) | `setSettings(deps, tx, E, human, change)` in `packages/trace`; S2 edge | TC-TC-001; the attribution write failing: 503, no row; a repeat of the current value writes a row and a record |
| BR-TC-09 | **The response** is 200 with the settings view (BR-TC-11), as read in the write's transaction after the insert, so the human sees their change (read-your-writes, OBS §10, :1539; US-04) | S2 edge; `settings.ts` (`settingsView`) | TC-TC-001: the response shows the change, `effectiveFrom` the row's, `setBy` the record and the human |

## Reading the settings: `readTraceSettings` (M2-FR-13, 14; OBS §8a, :1211; §10, :1517)

| ID | Rule | Implementation | Verification |
|---|---|---|---|
| BR-TC-10 | **`readTraceSettings`, `GET /trace-settings` on S2**, control, `environmentCredential`, `x-soorma-since: "0.2.0"`, no body, no parameter (a query string is `malformed_request`). **Authority** (TC-Q1 A): a human holding **`trace:configure` or `trace:read`** in E. One read of the held set (`readHumanAuthority`), then `allows(['trace:configure'])` or `allows(['trace:read'])`; neither is `forbidden`. `trace:read-sponsored` is *Out* (not accepted in M2). Check order as BR-TC-06, no step 6 body, no step 11 | `control-gateway.openapi.yaml`; S2 edge | A holder of `trace:read` only reads (200); of `trace:configure` only reads (200); of neither: 403 |
| BR-TC-11 | **The settings view** (TC-Q7 A as revised by TC-Q13 A; TC-Q14 A): a **new schema in `control-gateway.openapi.yaml`** (its name fixed at Code Generation), received side, **open**: `{ current: { sampling: { threshold, effectiveFrom, setBy }, capture: { value, effectiveFrom, setBy } } }`. `threshold` references `SamplingThreshold`, `value` references `CaptureValue` (open). Per setting: the latest row at or before now whose `changed` includes it, with that row's `effective_from` and `set_by`. **`setBy`** is `{ record, principal }`: the attribution record's identifier and the human principal it names, read from `attribution_records` in E. A setting never changed reads its built-in default with **`effectiveFrom: null` and `setBy: null`**. No `scheduled` list (TC-Q13 A); a later member (the retention window) is an addition. `Settings` (`components.openapi.yaml`:330) stays the submission response's, unchanged | `settings.ts` (`settingsView(tx, E, at)`); the contract | TC-TC-001 (who set each and when); an empty history reads both defaults with nulls; a capture-only change after a both-settings change reads capture's author from the second row and sampling's from the first |
| BR-TC-12 | **Attribution for the read** (OBS §10 *Auditability*, :1542; PF FR-025): one record per read, operation `readTraceSettings`, the human as actor, in the read's transaction; when it cannot be written, `unavailable` and no view (C-1) | S2 edge | A read writes one record; the write failing: 503, no body |

## The human's read: `readTraces` on S2 (M2-FR-15; OBS FR-016, §8a, :1206; §10, :1513)

| ID | Rule | Implementation | Verification |
|---|---|---|---|
| BR-TC-13 | **`readTraces`, `POST /trace-reads` on S2**, control, `environmentCredential`, `x-soorma-since: "0.2.0"`, operationId `readTraces` (as `services.md` row 17). The body is closed: S5's selection, `limit` and `cursor` (BR-TD-25, 26), **with no `draft`** (a human carries no envelope; a `draft` member is `unknown_field`), by reference to S5's definitions where the contract allows (`plane-gateway.openapi.yaml`, `checkRefs`), so the two cannot drift. The response is S5's `TracePage` | `control-gateway.openapi.yaml`; S2 edge | TC-TC-004; a `draft` member: 400 `unknown_field`; a `scope` member: 400 `unknown_field` (TC-TC-013 step 2) |
| BR-TC-14 | **Authority**: step 9, **`trace:read` in E** by `evaluateHuman`, else `forbidden`, no item (TC-TC-010). `trace:read` reaches every item in E; nothing is filtered by sponsorship (*Out*) | S2 edge | TC-TC-010 |
| BR-TC-15 | **One read path** (TC-Q3 A): S2 calls U4's `readItems` with a **human reader**. Selection, order, page bounds (`PAGE_ITEMS` 512, `PAGE_BYTES` 4 MiB), rendering and the store queries are U4's, unchanged. What differs by reader: the attribution record (the human, `environmentCredential`, no envelope, operation `readTraces`) and the cursor's binding (BR-TC-16). **The agent's form is byte-identical**: `ReadRequest`'s `agent` and `envelope` members, its digest input and its record are unchanged, so U4's read tests pass unedited and an agent's cursor written before U5 still reads | `packages/trace/src/read.ts` (foreseen change F-1) | U4's `read.test.ts` and S5's `flows.test.ts`, unedited; new human-reader tests |
| BR-TC-16 | **The human's cursor is tagged**: its digest is SHA-256 of the canonical form of (E, **`['human', principal]`**, the normalised selection, the position), where the agent's has the registration string. An array never equals a string, so a human's cursor never matches an agent's, and another human's or another selection's cursor is `malformed_request` at `/cursor` (BR-TD-26) | `read.ts` (`cursorOf`, `positionOf`) | A human's cursor sent by an agent on S5, and an agent's on S2: 400; another human's: 400 |
| BR-TC-17 | **Store role**: S2 reads as `soorma_env_app`, so S2's read path needs `SELECT` on `trace_items` (the only table `readItems`' queries read, `sql.ts`:56 to :90) | Infrastructure Design (the grant, TC-Q2 B) | The grants test (BR-TC-30) |

## Citation pins (M2-FR-16; OBS FR-013, :418; §7a *Citation Pin*, :719 to :738)

| ID | Rule | Implementation | Verification |
|---|---|---|---|
| BR-TC-18 | **The pin record** (TC-Q6 A): environment; the cited span (trace, span); the citing record (plane, identifier); pinned at; released at (null while **held**). A **foreign key to `trace_items`** on (environment, trace, span), so no pin names an unrecorded item. At most one held pin per (E, citing record, span): a partial unique index over held pins. **Ancestors are derived, never stored** | `0009` (the pin table); `packages/trace/src/pins.ts` | Migration test: the key, the foreign key, the partial unique index |
| BR-TC-19 | **`pin(tx, E, spans[], citing)`**, internal, no principal, in the **caller's transaction**: every span must be an item recorded in E, otherwise it answers **`absent`** and creates nothing for any span; otherwise it inserts one held pin per span not already held for that citing record and answers `pinned`. A repeat for a held pin is a no-op. A store failure throws `unavailable`, and the caller's transaction rolls back | `pins.ts` | TC-TC-005; an unrecorded span among three: `absent`, no pin; a repeat: one row |
| BR-TC-20 | **`release(tx, E, citing)`**: sets `released_at` on every held pin of that citing record, in the caller's transaction; releasing none is not an error (the caller may retry until done, `component-methods.md`:75). A released pin is never held again; a new citation pins anew | `pins.ts` | TC-TC-005 (after release, X's pin no longer holds); a release with none held: no error |
| BR-TC-21 | **The kept rule** (OBS FR-013, :422; §7a, :735): a span is kept while any held pin is on it or on a descendant. Computed by following parent links within (E, trace) from each held pin to the root, **stopping at a parent not recorded in E** and **at a span already visited** (a cycle in agent-asserted parent links cannot loop). So an ancestor recorded after the pin is kept, and siblings and descendants of a pinned span are not. With expiry *Out*, nothing in M2 calls it but tests and later units: it is the seam expiry will call (OBS §10, :1531, "a pin takes effect before expiry can remove its spans") | `pins.ts` (`isKept(tx, E, trace, span)`, one recursive query) | TC-TC-005 (leaf, child and root kept; a sibling not); a later-arriving ancestor kept; a two-span parent cycle terminates |
| BR-TC-22 | **Isolation** (OBS §6, :588; FR-023): `pin`, `release` and `isKept` key on E (`environmentParams`); a span recorded only in E2 is `absent` in E, and nothing is created in either environment | `pins.ts` | TC-TC-012 |
| BR-TC-23 | **No attribution record** for pin or release (C-2; M1 GAP-INT-009, #28): they are internal, with no principal; the citing record's own operation is attributed by its plane | `pins.ts` | TC-TC-005: no record written by pin or release |
| BR-TC-24 | **Roles** (TC-Q2 B): U5 grants no role anything on the pin table; U5's pin tests run as the table owner. Each caller's unit grants its role the pin access it calls (U6: S2 release; U7: S5 pin; U8: S2 pin; U9: S5 pin) | `0009` | The grants test: `soorma_env_app` and `soorma_env_plane` have nothing on the pin table |

## The *reaches* answer (M2-FR-17; OBS FR-022, :499; §8b *Laundering Access*, :1322 to :1339)

| ID | Rule | Implementation | Verification |
|---|---|---|---|
| BR-TC-25 | **`reachesSpan(E, span, effectiveSet)`**: the one answer to who may read a span. The caller computes the citer's effective authority (P3, under its own origin) and passes it; `reachesSpan` asks P11's containment whether a trace read, `trace:read` in M2, is contained in it. It never widens the set (I5). It reads nothing in M2: `trace:read` reaches every item in E. Its parameters (E, span) are the seam for `trace:read-sponsored`, which will read the span's logical agent | `packages/trace/src/reach.ts`; P11 (`packages/policy-decision`) | TC-TC-006 (yes); TC-TC-011 (no) |
| BR-TC-26 | **`spanExists(tx, E, span)`**: whether an item is recorded in E for (trace, span); a span of E2 is `false` in E. The caller combines it with `reachesSpan` into one answer (`component-methods.md`:74); Memory and Eval enforce the combination (U6 to U9) | `reach.ts` | A recorded span: true; unrecorded or E2's: false |

## Environment keying, logging and limits (OBS FR-023; SECURITY-03, 05, 11)

| ID | Rule | Implementation | Verification |
|---|---|---|---|
| BR-TC-27 | **Environment keying** (I1): every query of U5 keys on E (`environmentParams`); S2 serves one environment; another environment's credential is refused at step 4 (O4); a scope supplied beside the credential is `unknown_field` (closed bodies). A human of E2 reading E's trace identifier receives nothing of E | `packages/trace`; S2 edge | TC-TC-013; TC-TC-012 |
| BR-TC-28 | **Security events**: `trace_settings.set`, `trace_settings.refused` (with its code), `trace_settings.read_denied`, `traces.read_denied` *(U5 Infrastructure Design, TC-ID-Q1 B, RV141: S2's event is **`traces.human_read_denied`**, distinct from S5's `traces.read_denied`, so each face keeps its own events and rules (M2-NFR-08); `infrastructure-design/infrastructure-design.md` D-ID-TC-08)*; the actor by E's log pseudonym. Never a setting value's author's principal in clear, the body, the credential or the cursor | S2 `security-log.ts` | `logs.test.ts`: a refused change logs the code and the pseudonym only |
| BR-TC-29 | **Limits**: S2's existing throttle covers the three operations; each body's bound and the read's budget are NFR Requirements' (OBS §10 *Human-in-the-loop latency*, :1541) | S2 `throttle.ts`, `settings.ts` | NFR Requirements |
| BR-TC-30 | **S2's grants** (TC-Q2 B): exactly what U5's S2 operations call: `SELECT, INSERT` on `trace_settings` (the read, the write), `SELECT` on `trace_items` (the human's read); `attribution_records` as M1 (`SELECT, INSERT`). No `UPDATE`, `DELETE` or `TRUNCATE` on any trace table, nothing on `trace_identities` or the pin table. Decided at Infrastructure Design (TC-Q8 A), in `0009` | Infrastructure Design; `0009` | The grants test: each granted statement runs as `soorma_env_app`, each other is refused (42501) |

---

## Foreseen Changes to U4 (for approval at Code Generation Part 1)

**Code** (TC-Q3 A; TC-Q4 A, TC-Q11 A):

| # | Change | Why | U4's tests |
|---|---|---|---|
| F-1 | `packages/trace/src/read.ts`: `readItems`' reader becomes an agent **or** a human (a union in `ReadRequest`); the human form carries the principal and the environment credential, no envelope; the attribution record and the cursor's digest input follow the reader (BR-TC-15, 16). `ReadDeps.store` is E's store as the caller's role (S5's or S2's) | One read path (TC-Q3 A) | Pass unedited |
| F-2 | `trace_settings` gains `changed` in a **new migration `0009`**; `0007` is not edited | TC-Q4 A, TC-Q11 A | The four owner-inserted rows pass unedited (the default) |

**Tests** (TC-Q12 A; `code-generation.md`, *Changes to an Earlier Unit's Tests*). Functional Design changes no
test; each is listed with its class and design item, and the exact lines are fixed by Code Generation's sweep:

| # | Test | Change | Class | Design item |
|---|---|---|---|---|
| T-1 | `packages/env-store/test/plane-role.test.ts`:237, "no other role gets anything on the trace tables at U4 (:158)" | Allow exactly BR-TC-30's grants to `soorma_env_app`, every other role still nothing; title to match | **3** (relaxed), like U4's E-14 | BR-TC-30; TC-Q2 B |
| T-2 | `plane-role.test.ts`:134 to :150, "the store has applied all eight" | The migration list gains `0009` | **1** | F-2; BR-TC-18 |
| T-3 | `packages/env-store/test/ingest-role.test.ts`:57 to :72 (`toHaveLength(8)` at :72) | Gains `0009` (nine) | **1** | F-2 |
| T-4 | `packages/env-store/test/store.test.ts`:116 to :122 | Gains `0009` | **1** | F-2 |
| T-5 | `packages/env-store/test/agent-credentials.test.ts`:95 to :101 | Gains `0009` | **1** | F-2 |
| — | `plane-role.test.ts`:176 and :193 (S5's exact privileges, from the catalogue) | **No change expected**: the pin table and `changed` appear with no grant to S5; confirmed by running them unedited | — | BR-TC-24 |
| — | `restore.test.ts` | **No change needed**: it asserts no S2 privilege on the trace tables and compares only the tables it lists. Whether it should also cover the pin table and S2's new grants is a durability question for NFR Requirements (OBS §10: pins and settings durable, high, :1540); if so, it is listed there | — | NFR Requirements |

---

## Misuse Considered (SECURITY-11)

| Misuse | What U5 does |
|---|---|
| An agent configures its own environment's capture to keep content, or its sampling to hide runs | S2 accepts only environment credentials (step 2); `trace:configure` is human-only and never in a standing set (U3; TC-TC-008) |
| A Developer holding `trace:read` changes the settings | `setTraceSettings` requires `trace:configure` (BR-TC-06) |
| Backdating a change to rewrite what was recorded | No time is taken from the request (BR-TC-03); rows are insert-only (BR-TC-04) |
| Two Admins racing so one change silently undoes the other | Writes serialised per environment, each carrying from the latest row (BR-TC-07) |
| A human reading another environment's traces with a supplied scope | `unknown_field`; another environment's credential refused (BR-TC-27) |
| A human replaying an agent's cursor, or the reverse | Tagged digests never match (BR-TC-16) |
| Pinning another environment's span through a citation | `absent`, nothing created (BR-TC-22) |
| A citing record laundering a span its author cannot read | One `reachesSpan` answer, enforced by Memory and Eval (BR-TC-25) |
| Agent-asserted parent links forming a cycle to hang the kept rule | The walk stops at a span already visited (BR-TC-21) |
| An attribution outage turned into unattributed changes or reads | `unavailable`, nothing written or returned (BR-TC-08, 12) |

---

## Departures and Additions, Recorded

1. **`readTraceSettings`' authority follows the PRD** (TC-Q1 A): `trace:configure` or `trace:read`, where
   `services.md`:59 and `contract-design.md`:95 said `trace:configure`. Pointer notes on both rows.
2. **Effective from is the platform's** (TC-Q13 A): `contract-design.md`:94 listed "effective from" among the
   inputs. Pointer note on :94.
3. **The settings view is a new schema, not `Settings`** (TC-Q14 A): `contract-design.md`:94 and :95 answered
   "The `Settings`". Pointer notes on both rows.
4. **`setSettings` reads its own time** (BR-TC-03, 07): `component-methods.md`:71's
   `setSettings(E, human, change, effectiveFrom)` names `effectiveFrom` as an input. The method reads S2's
   time under the lock and returns it, so lock order and time order agree; reading it before the lock could
   refuse the later of two concurrent writes. A refinement of the indicative signature; its pointer note is on
   `component-methods.md`:71 (`f2cde0c`).
5. **`pin` answers `pinned` or `absent`, and throws `unavailable`** (TC-Q6 A), where `component-methods.md`:75
   says `ok | failed`: `absent` is the case the caller must act on (refuse the citation).
6. **S2's `readTraces` is "as S5's" without the draft** (TC-Q7 A): `contract-design.md`:96 reads "As S5's"; a
   human carries no envelope, so the draft is not part of it.
7. **TC-TC-001's "effective time T"** is read as the time the response states (TC-Q13 A); the test case is not
   edited.

**Build-time questions classified** (`prd-gap-classification.md` Step 1): every question TC-Q1 to TC-Q14 was
classified before its answer (plan §3 to §5): technology, workflow or records, except TC-Q1 and TC-Q13, which
are not gaps (the PRD is determinate and the approved design or answer departed from it; both now follow the
PRD). No specification gap; no contract-backed question.
