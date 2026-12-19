# Unit of Work Dependencies: soorma-core M2

**Stage**: INCEPTION - Units Generation (plan approved: UG-Q1 A, UG-Q2 A, UG-Q3 A, UG-Q4 B)

---

## 1. Order

`U1 wire-contract` → `U2 span-contract` → `U3 identity-control` → `U4 trace-data` →
`U5 trace-control` → `U6 memory-control` → `U7 memory-data` → `U8 eval-control` → `U9 eval-data`

One unit at a time, each through its design PR and code PR (the execution plan's *Module Update
Strategy*). U1 and U2 have no dependency on each other; they are sequenced, not parallel, because
each unit lands through its own gates.

---

## 2. Dependency Matrix

A mark means the row unit needs the column unit built. **D** is a direct dependency. **T** means
the dependency is only through another unit. **L** means the column unit is later, and the row
unit's tests use the fixture rule (UG-Q1 A) or a test implementation instead.

| Unit | U1 | U2 | U3 | U4 | U5 | U6 | U7 | U8 | U9 |
|---|---|---|---|---|---|---|---|---|---|
| U1 `wire-contract` | — | | | | | | | | |
| U2 `span-contract` | | — | | | | | | | |
| U3 `identity-control` | D | | — | | | L | | L | |
| U4 `trace-data` | D | D | D | — | L | | | | |
| U5 `trace-control` | T | T | T | D | — | | | | |
| U6 `memory-control` | T | T | D | D | D | — | L | | |
| U7 `memory-data` | T | T | T | T | D | D | — | | |
| U8 `eval-control` | T | T | D | T | D | T | D | — | L |
| U9 `eval-data` | T | T | T | D | T | T | T | D | — |

**What each direct edge carries**:

| From | To | What |
|---|---|---|
| U3 | U1 | The contract version and error codes; `registerHuman` added to the control surface |
| U4 | U1, U2 | The `plane-gateway` surface document; span contract v1, which ingest validates against |
| U4 | U3 | M2's vocabulary (`trace:read` accepted); `isHumanOnly`, which U4's change to `evaluate` calls |
| U5 | U4 | `packages/trace`, the trace store and the settings record U4 reads at ingest |
| U6 | U3 | `FamilyValidity`, `checkGrantCeiling`, `grantProvenance`; the `memory:approve` vocabulary |
| U6 | U4, U5 | Real spans for candidates' citations; `pin`, `release`, `reachesSpan` |
| U7 | U5 | `spanExists`, `reachesSpan` for citations; `pin` in the proposal's transaction |
| U7 | U6 | The record and candidate shape and the approval-state machine; `domainActive`; approval records for recall |
| U8 | U3 | `FamilyValidity`, `grantProvenance`; the `eval:reference` vocabulary |
| U8 | U5 | Citations and pins for items drawn from a run |
| U8 | U7 | Memory's domain query (`recordEvalDomain`, the ceiling answer); `promotedForEval` (*what differed*) |
| U9 | U4 | `traceFactsForEval` for binding |
| U9 | U8 | Evaluations, frozen datasets and items; the run, trial and score shape; `compare` |

**Later-unit edges (L)**:

| Unit | Later unit | What the earlier unit's tests use instead | Proved end to end in |
|---|---|---|---|
| U3 | U6, U8 | A test implementation of `FamilyValidity` (*yes*, *no*, no answer) | U6 (`memory:approve:{D}`), U8 (`eval:reference:{D}`) |
| U4 | U5 | Sampling and capture at their platform defaults | U5 (non-default settings) |
| U6 | U7 | **Fixture candidates**, under the fixture rule in `unit-of-work.md` | U7 (propose → review → approve, reject) |
| U8 | U9 | **Fixture runs, trials and scores**, under the fixture rule in `unit-of-work.md` | U9 (the human's comparison and read on real runs) |

No other unit's tests need a later unit. Only U6 and U8 use fixtures (UG-Q1 A). U3's test
implementation of an interface is ordinary unit-test practice, not a fixture of another unit's
records. U4's defaults are its own behaviour. Neither writes a record a later unit owns.

---

## 3. Contracts Shared Between a Capability's Two Faces (Step 2.5.2, rule 2)

| Capability | Control unit | Data unit | Shared contract | Defined by |
|---|---|---|---|---|
| Observability | U5 | U4 | The trace item and its stamped identifiers; the settings record (written on control, read at ingest; never retroactive, OBS FR-009, FR-010) | U4 (the trace item; the settings record as read, with defaults); U5 adds the write |
| Memory | U6 | U7 | The memory record and candidate shape; the approval-state machine (*none* → *candidate* → *approved* or back to *none*); the domain's *active* answer | **U6**, as the fixture rule requires; U7 adds the propose transition and never changes the shape (a change is a stop) |
| Eval | U8 | U9 | Evaluations, datasets and items (read by runs); the run, trial and score shape; the comparison | **U8**, as the fixture rule requires; U9 writes runs, trials and scores in that shape and never changes it (a change is a stop) |
| Identity | U3 | — (M1's data face) | The human-only class and `evaluate` (U4 changes `evaluate`, UG-Q2 A) | U3 (`isHumanOnly`); U4 (its use at the act) |

---

## 4. Migration Order (`packages/env-store`, one sequence)

M1 ends at `0006_event_ingest_role.sql`. M2's migrations follow in unit order. Each unit's number
is assigned at its Infrastructure Design, after the last merged migration.

| Unit | Migrations (indicative) |
|---|---|
| U3 | None in the environment store expected (grants and registrations are M1's tables); the organization store unchanged in shape |
| U4 | The trace store; the settings record with its defaults; S5's database role; **`0005`'s constraint widened** to span submission (instance actor) by a new migration |
| U5 | The settings write; the pin record; S2's grants on the trace store |
| U6 | Memory's records, candidates, domains and approval records; S2's grants |
| U7 | The full-text index for the `Ranker`; S5's grants on Memory's tables |
| U8 | Eval's domain records, datasets, items, evaluations, runs, trials, scores and comparisons; S2's grants |
| U9 | S5's grants on Eval's tables |

Every internal path's database role is granted exactly its access (AD-Q3 A), in the migration of
the unit that holds the path.

---

## 5. Services, by Unit

| Service | Units that change it |
|---|---|
| S1 `org-gateway` | U3 (`registerHuman` on the internal listener) |
| S2 `control-gateway` | U3, U5, U6, U8 |
| S3 `data-gateway` | U4 (DO-3: its `--forbid` list only; no behaviour change) |
| S4 `event-ingest` | U4 (`evaluate`'s `isHumanOnly` refusal, through the shared package; no operation added) |
| **S5 `plane-gateway`** | **U4 creates it**; U7, U9 add operations |

---

## 6. Contract Tag and `soorma-sdk`

- U1 and U2 produce the cross-surface parts and span contract v1. U3 to U9 each add their
  operations to their surface's document.
- `contract-v0.2.0` is tagged after **U9**'s Code Generation (WP-Q1 A), and `soorma-sdk`'s
  Construction pins it.
- A `soorma-sdk` finding against the contracts is raised against this initiative and changed
  here (the execution plan, *`soorma-sdk` Coordination*).
