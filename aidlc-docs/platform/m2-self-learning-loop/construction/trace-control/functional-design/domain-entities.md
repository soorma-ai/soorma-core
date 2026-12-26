# Domain Entities: U5 `trace-control`

**Rules**: `business-rules.md` (BR-TC-nn). Read with U4's `domain-entities.md` (the trace item, its identity,
and the settings history as U4 created it). **Status**: awaiting approval.

| Entity | Attributes | Key | Owner | Source |
|---|---|---|---|---|
| **Settings change** (a row of `trace_settings`) | environment; effective from (the platform's time at the write); sampling threshold and capture value **in effect from it** (both); **changed** (a non-empty subset of {sampling, capture}, default both); set-by (an attribution record) | (environment, effective from) | `packages/trace`; written by S2 | OBS §7a *Capture Setting* (:739 to :755), *Sampling Setting* (:782 to :794); BR-TC-01, 03 |
| **Setting in effect** (derived) | per setting: its value, effective from, set-by: from the latest change at or before now that **changed** it; or the built-in default, effective from and set-by null | — | `settingsView` | OBS §10 (:1517); BR-TC-11 |
| **Settings view** (wire) | `current.sampling { threshold, effectiveFrom, setBy }`, `current.capture { value, effectiveFrom, setBy }`; `setBy` = `{ record, principal }` or null; open | — | S2's contract | TC-Q7 A, TC-Q13 A, TC-Q14 A; BR-TC-11 |
| **Citation pin** | environment; cited span (trace, span); citing record (plane, identifier); pinned at; released at | a surrogate identifier; at most one held pin per (environment, citing record, span) | `packages/trace` | OBS §7a *Citation Pin* (:719 to :738); BR-TC-18 |
| **Citing record reference** (value) | plane (`memory`, `eval`; an open set at the wire, a CHECK in the store, widened by migration); identifier (the record's, opaque to U5) | — | the citing plane | OBS §7a; BR-TC-19 |
| **Reader** (value, in `readItems`) | an **agent** (registration, instance, credential, envelope facts: U4's form, unchanged), or a **human** (principal, environment credential) | — | `packages/trace` | TC-Q3 A; BR-TC-15 |

## Relationships

- A settings change **is set by** exactly one attribution record (operation `setTraceSettings`, actor the
  human): `set_by` is a foreign key to `attribution_records` (U4, `0007`).
- Each environment has **zero or more** settings changes, ordered by effective from; with none, both settings
  are their built-in defaults (`th = 0`, `keep_content`).
- A citation pin **pins** exactly one recorded trace item of its environment (a foreign key to `trace_items`).
  An item has zero or more pins, from one or many citing records.
- A citing record **holds** zero or more pins; releasing it releases all of them.
- A pinned item's **ancestors** are the items reached by following parent links within (environment, trace);
  they are derived, never stored, and are **kept** with it.

## Constraints

| Constraint | Where | Rule |
|---|---|---|
| One change per (environment, effective from) | primary key (U4) | BR-TC-07 |
| Effective from later than every earlier change in the environment | the write, under the environment's lock | BR-TC-07 |
| `changed` non-empty, a subset of {sampling, capture}, NOT NULL DEFAULT both | `0009` CHECK and default | BR-TC-01 |
| Settings changes never updated or deleted | grants: no `UPDATE`, `DELETE`, `TRUNCATE` | BR-TC-04, 30 |
| A pin's item recorded in the pin's environment | foreign key to `trace_items` | BR-TC-18, 22 |
| At most one held pin per (environment, citing record, span) | partial unique index (released at null) | BR-TC-18, 19 |
| `released_at` set once, never cleared | `release` only sets a null `released_at` | BR-TC-20 |

## State Transitions

- **Citation pin**: `held` (released at null) → `released` (released at set), by `release`, internally, with
  no principal. No other transition; a released pin is never held again.
- **Settings change**: none. A change is recorded and never altered; a later change supersedes it from its own
  effective from.
