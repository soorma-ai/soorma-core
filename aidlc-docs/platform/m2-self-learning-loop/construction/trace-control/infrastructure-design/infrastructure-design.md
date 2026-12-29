# Infrastructure Design: U5 `trace-control`

**Unit**: U5 `trace-control` (for #65). The control face of Observability on **S2 `control-gateway`**, one per
environment (E, E2), which gains `setTraceSettings`, `readTraceSettings` and the human's `readTraces`; and E's store,
which gains migration `0009`. **No new deployable.**
**Built against**: OBS @ `prd-observability-v1.2` (`fbf7be3`), PF @ `prd-platform-foundations-v1.4` (`3bba87f`).
**Decisions from**: the Infrastructure Design plan (`construction/working/trace-control-infrastructure-design-plan.md`,
git-ignored), answered by RV141 (audit 2026-12-26T22:11:37Z): **TC-ID-Q1 B, TC-ID-Q2 A, TC-ID-Q3 A** (proposals
P-01 to P-10 accepted as written). Every answer is technology (OBS §15 I11, `prd.md`:2052; M2-TECH-05). No
specification gap, nothing contract-backed.
**Rules applied**: M1's `construction/shared-infrastructure.md` (in `aidlc-docs/platform/m1-walking-skeleton/`) and
M2's [shared-infrastructure.md](../../shared-infrastructure.md); no rule amended. What U5 adds is in M2's file, §5.
**Companion**: [deployment-architecture.md](deployment-architecture.md). **Inputs**: U5's Functional Design
(BR-TC-01 to 30) and NFR Requirements (NFR-TC-01 to 15, T-TC-01 to 10). NFR Design was skipped (TC-Q8 A).

M2 runs on the local Compose stack (M2-NFR-11). There is no cloud provider and no IaC.

---

## 1. Decisions

| ID | Decision | Source |
|---|---|---|
| D-ID-TC-01 | **Migration `0009_trace_control.sql`**: `trace_settings.changed` (§2), the `trace_pins` table (§3), S2's grants (§4), in one transaction (the runner's). `0007` and `0008` are not edited | P-01 to P-03; TC-Q2 B, TC-Q4 A, TC-Q11 A |
| D-ID-TC-02 | **S2's role `soorma_env_app` gains exactly** `SELECT, INSERT` on `trace_settings` and `SELECT` on `trace_items`; **nothing** on `trace_identities` or `trace_pins`; **no `UPDATE`, `DELETE` or `TRUNCATE`** on any trace table (§4) | P-03; BR-TC-30 |
| D-ID-TC-03 | **`trace_pins` has no grant to any role** at U5; each caller's unit grants its role the access it calls (U6 to U9) | P-02; TC-Q2 B; BR-TC-24 |
| D-ID-TC-04 | **S2's image** gains `packages/trace`, the contract files `@soorma/trace`'s closure reads, and `contract/plane-gateway.openapi.yaml` (§6) | P-05 |
| D-ID-TC-05 | **S2 keeps `mem_limit: 256m`** (`deploy/local/compose.yaml`:106, the one definition every S2 uses), measured at Code Generation against it; a peak above **230.4 MiB (90 %)** stops for the human, and the limit is never raised (§7) | RV139-Q1 A; NFR-TC-08; plan D-1 |
| D-ID-TC-06 | **Design constraint: S2's human read passes each stored item's JSON through as text**, never parsing and re-serialising items (§7) | The review's item (a), RV141; U4 `infrastructure-design.md` §8 |
| D-ID-TC-07 | **S2's memory measurement**, `pnpm stack:control-memory` (§7) | P-06 |
| D-ID-TC-08 | **Monitoring**: S2's human-read denial is the distinct event **`traces.human_read_denied`** (BR-TC-28's pointer note); S2's rules and panels as §9 | TC-ID-Q1 B, TC-ID-Q2 A; P-09 |
| D-ID-TC-09 | **Smoke**: S2's checks join the existing "S5 in E and E2" section, with one write of the values already in effect (§10) | P-07; TC-ID-Q3 A |
| D-ID-TC-10 | **S2's README and its docs test** (§11) | P-08 |
| D-ID-TC-11 | **Tests for `0009`** and the foreseen changes to earlier tests (§12) | P-04; TC-Q12 A; NFR-TC-05 |
| D-ID-TC-12 | **M2's `shared-infrastructure.md` gains §5** for U5 (P-10) | P-10 |
| D-ID-TC-13 | **Unchanged**: no new service, port, network, secret, variable, role or `pg_hba` line; `tenancy.yaml` unchanged; S2's start-up check (`synchronous_commit = on`, `services/control-gateway/src/main.ts`:88 to :90) unchanged; no CI job change; no `stack:outage` case; backup unchanged (§8). *Pointer note (Code Generation, CG-TC-A3 A; RV144, 2026-12-26T23:19:21Z): "no CI job change" is amended. S2 gains S5's `JSON.rawJSON` start-up self-check (`src/raw-json-check.ts`, run first in `main.ts`), and CI's image job gains S2's two self-check steps, as `ci.yml`:285 to :288 run S5's* | Plan §2, D-2, D-3 |

## 2. `trace_settings.changed` (P-01)

```sql
ALTER TABLE trace_settings
  ADD COLUMN changed text[] NOT NULL DEFAULT ARRAY['sampling', 'capture'],
  ADD CONSTRAINT trace_settings_changed CHECK (
    changed IN (ARRAY['sampling'], ARRAY['capture'], ARRAY['sampling', 'capture'])
  );
```

*Shown for its meaning; Code Generation writes the file.* Existing rows take the default, which states what a row
written before U5 means: it set both values (TC-Q11 A). The CHECK admits exactly the three non-empty subsets, in one
order, so a row's meaning has one spelling. U4's four owner-inserted test rows, which do not name `changed`, insert
unedited. U5's write always names it (BR-TC-01).

## 3. `trace_pins` (P-02)

| Column | Type | Rule |
|---|---|---|
| `id` | `text` primary key | `newRecordId()`, so there is **no sequence** to grant |
| `organization`, `project`, `environment`, `trace_id`, `span_id` | `text` | **Foreign key to `trace_items`** on the five, so no pin names an unrecorded item or another environment's (BR-TC-18, 22) |
| `citing_plane` | `text` | CHECK in (`memory`, `eval`); widened by a later migration if a plane is added |
| `citing_id` | `text` | CHECK length 1 to 128 |
| `pinned_at` | `timestamptz NOT NULL` | — |
| `released_at` | `timestamptz` | Null while held; CHECK null or at or after `pinned_at` |

- **A partial unique index** on (`organization, project, environment, citing_plane, citing_id, trace_id, span_id`)
  where `released_at IS NULL`: at most one held pin per citing record and span (BR-TC-18, 19)
- **An index** on (`organization, project, environment, trace_id`) where `released_at IS NULL`, for `isKept`
  (BR-TC-21)
- `REVOKE ALL ON trace_pins FROM PUBLIC`; **no grant** (D-ID-TC-03). The migrator owns it, as every table

## 4. S2's Grants (P-03; TC-Q2 B)

| Object | Privilege for `soorma_env_app` | Why |
|---|---|---|
| `trace_settings` | `SELECT, INSERT` | The settings write and read (BR-TC-07, 08, 11) |
| `trace_items` | `SELECT` | The human's read through `readItems`, the only table its queries read (BR-TC-15, 17); `spanExists` for S2's later callers (U6, U8) |
| `attribution_records` | `SELECT, INSERT`, as M1 (`0001`) | The records and the view's `setBy` join (BR-TC-08, 11, 12); unchanged |

**Nothing** on `trace_identities` or `trace_pins`; **no `UPDATE`, `DELETE` or `TRUNCATE`** on any trace table, so
`trace_settings` stays insert-only (BR-TC-04). The environment write lock is a `pg_advisory_xact_lock` (T-TC-05),
which needs no table privilege. **S5's role is unchanged**: its table-level `SELECT` on `trace_settings` covers
`changed`, which ingest does not read (BR-TC-02).

## 5. What U5 Leaves Unchanged, Checked as Merged

| Item | Evidence |
|---|---|
| S2's start-up refuses without `synchronous_commit = on`, which NFR-TC-04 relies on | `services/control-gateway/src/main.ts`:88 to :90 |
| S2's image check forbids only `@soorma/org-identity`, so `@soorma/trace` may join S2 | `.github/workflows/ci.yml`:222 |
| No other image's `--forbid` list changes; S3 and S4 still forbid `@soorma/trace` | `ci.yml`:231, :250 |
| No new secret, variable, port, network, role or `pg_hba` line: S2 reaches E's store as `soorma_env_app` with its existing password | `deploy/local/compose.yaml`:100 to :106; `deploy/local/db/env-roles.sql` |
| S5's privilege tests pass unedited: they derive S5's expected privileges from the catalogue and `TABLE_GRANTS` | `packages/env-store/test/plane-role.test.ts`:176 to :222 |
| The base-image pin test reads only `FROM` pins, so S2's new `COPY` lines do not reach it | `deploy/test/base-image-pin.test.ts` |

## 6. S2's Image (P-05)

`services/control-gateway/Dockerfile` gains, by explicit `COPY` (M1's rule, `Dockerfile`:8):
- `packages/trace` (its manifest, sources and build configuration), as S5's Dockerfile copies it;
- the contract files `@soorma/trace`'s closure reads at run time (span contract v1's bounds and structure lists and
  the reasons table), as S5's Dockerfile copies them;
- `contract/plane-gateway.openapi.yaml`, which S2's `readTraces` request and response reference across files
  (BR-TC-13).

`@soorma/trace`'s other dependencies (`attribution`, `env-store`, `jcs`, `service-kit`, `contract`'s manifest) are in
S2's image already. The base image pin and the image's user, root and capabilities are unchanged. CI's S2
`image-packages --forbid @soorma/org-identity` is unchanged (§5). The exact lines are Code Generation's, against
S5's Dockerfile as merged.

## 7. S2's Memory (D-1; RV139-Q1 A; the review's item a)

**The limit**: `mem_limit: 256m` for each S2, unchanged (D-ID-TC-05). M1 set it for 64 × 16 KiB of bodies (M1
`env-human-access/infrastructure-design/infrastructure-design.md`:289); U5 adds S2's first large read.

**My estimate** *(from U4's figures, U4 `infrastructure-design.md` §8; not a measurement)*: about **192 MiB at
worst, 75 %** of the limit, about 38 MiB under the 230.4 MiB stop:
- S2 idle, about 68 MiB (S4's idle, 67.6 MiB, as the proxy, as U4 used);
- at most 4 reads at once (NFR-TC-06): either four oversized single items, about 124 MiB, or four 4 MiB pages being
  written, about 32 MiB.

**Design constraint (D-ID-TC-06)**: **S2's human read passes each stored item's JSON through as text** (U4's
`JSON.rawJSON` pattern in `readItems`), **never parsing and re-serialising items**. The estimate holds only under
it: parsing a worst-shape item could cost about 21 times its size (U2's measurement, cited in U4 §8). S2 reuses
`readItems` unchanged in this respect (BR-TC-15); Code Generation confirms the condition holds in S2's path, or
stops.

> **Pointer note (Code Generation, CG-TC-A1 A; RV144, 2026-12-26T23:19:21Z)**: D-ID-TC-06 does not hold in
> `readItems` as merged. `packages/trace/src/read.ts`:170 parses each stored item (`parseRawNumbers`; only its
> numbers stay raw text), and :233 serialises it again with `JSON.stringify` to measure the page: U4's accepted
> departure (RV118, accepted RV119), which this section misdescribed. The estimate above therefore has no basis.
> `readItems` stays as merged, and D-ID-TC-07's measurement decides. It runs at the end of Code Generation's G4
> (RV144-Q1 A). A peak above 230.4 MiB stops for the human's choice of CG-TC-A1 B (change `readItems`) or C (lower
> S2's exposure) (RV139-Q1 A). The answers are in `audit.md`, keyed CG-TC-A1 and RV144-Q1.
>
> **Pointer note (Code Generation, CG-TC-F1 A; RV159, 2026-12-28T08:59:11Z)**: with NFR-TC-06's 4 read permits,
> G4.8 measured S2 idle 82.9 MiB, four concurrent oversized reads 256.0 MiB (the limit, `memory.events` `max 318`,
> `oom_kill 0`) and four page reads 256.0 MiB: above 230.4 MiB. The human chose C's first part: S2 runs **1** read
> permit (`TRACE_READ_PERMITS`), `readItems` unchanged; "at most 4 reads at once" above is kept as approved. The
> measurement keeps four concurrent requests per phase, at most one read in flight; its re-run's figures are in
> U5's code summary. A peak still above 230.4 MiB stops again, for B. The answer is in `audit.md`, keyed CG-TC-F1.

**The measurement (D-ID-TC-07)**: `pnpm stack:control-memory`, modelled on `stack:plane-memory`
(`deploy/local/scripts/plane-memory.ts`), on the local stack, cgroup v2 `memory.peak`:
1. S2 idle;
2. four concurrent human reads of oversized single items;
3. then four of maximum pages.

Each phase's peak is reported in U5's code summary against **230.4 MiB**. **A peak above it stops for the human; the
limit is never raised** (RV139-Q1 A; NFR-TC-08). Not a CI gate (M2-NFR-10).

## 8. Backup, Restore and Outage

- `e-backup` dumps the whole `soorma_env` database (U4 NFR-TD-09; `compose.yaml`), so `trace_pins` and
  `changed` are in every dump with no change to the backup service.
- **NP-AR-09 (1)'s round trip** (`packages/env-store/test/restore.test.ts`) gains the pin table, a single-setting
  row and S2's grants: **T-6**, class 1 (NFR-TC-05; §12).
- **No `stack:outage` case** (plan D-2): S2 verifies an environment credential itself, so S1 being stopped changes
  nothing U5 adds once a credential is issued.

## 9. Monitoring (TC-ID-Q1 B, TC-ID-Q2 A; P-09)

S2's new events (`services/control-gateway/src/security-log.ts`'s list): `trace_settings.set`,
`trace_settings.refused`, `trace_settings.read_denied`, **`traces.human_read_denied`**. S5's `traces.read_denied`
and its rule are unchanged, and S2's and S5's events stay disjoint but for the shared names U4's test pins
(`deploy/test/plane-gateway-monitoring.test.ts`:62 to :69).

| Event | Rule (`deploy/monitoring/alerts.yaml`) | Panel (`dashboard.yaml`) |
|---|---|---|
| `trace_settings.refused` | **`trace-settings-refused`**: codes `forbidden`, by pseudonym, **1 in 15 minutes**, warning (as `grant-denied`) | By environment |
| `trace_settings.read_denied` | **`trace-settings-read-denied-repeated`**: by pseudonym, **5 in 15 minutes**, warning | By environment |
| `traces.human_read_denied` | **`traces-human-read-denied-repeated`**: by pseudonym, **5 in 15 minutes**, warning | By environment |
| `trace_settings.set` | **None** | By environment |
| `throttle.refused` (S2's codes `reads`, `deadline`) | The shared **`throttle-refused`** rule, **unchanged**: it has no code filter and counts every code (CG-TD-E7 A), so S2's new codes are counted as they are | The existing panel |

`trace_settings.refused` with `condition_not_met` (a clock that went back) carries no rule. Every S2 event has a
panel grouped by environment, as `deploy/test/monitoring.test.ts`:107 requires. Nothing evaluates the rules in M2
(SECURITY-14, carried). The rule IDs are fixed here; their descriptions are Code Generation's.

## 10. Smoke (TC-ID-Q3 A; P-07)

`deploy/local/scripts/smoke.ts`'s section **"S5 in E and E2"** (section 13) gains, per environment, after its
`readTraces` check:

| # | Check | What it proves |
|---|---|---|
| 1 | H, already holding `trace:read`, is granted `trace:configure` through that environment's S2 | — |
| 2 | **H reads the item through S2's `readTraces`**: 200, the item with its stamps | S2's read path, its `SELECT` on `trace_items`, the read permits |
| 3 | **H reads the settings**: 200, both defaults, `effectiveFrom` and `setBy` null | The view; S2's `SELECT` on `trace_settings` |
| 4 | **H sets the values already in effect** (`sampling.threshold` `"0"`, `keep_content`): 200, `setBy` naming H | S2's `INSERT`, the environment lock, the attribution record, on the real stack |
| 5 | H reads the settings back: the change, its `effectiveFrom` and `setBy` | Read-your-writes (NFR-TC-03) |

The log scan covers the new calls. **The write-back changes nothing later checks see**: it sets the values already
in effect, so a later submission still gets the defaults' values, and a second smoke run on the same stack writes a
later row, which BR-TC-07 accepts.

**The review's item (b): CI runs e2e on a fresh stack after smoke**, so the write-back row cannot reach an e2e
assumption about defaults (`.github/workflows/ci.yml`, the image job):
- `:294` to `:295` start the stack, and `:297` to `:298` run `pnpm stack:smoke`;
- `:302` to `:305` run `docker compose -f deploy/local/compose.yaml down -v` and `pnpm stack:up`, a stack from empty
  volumes, before the S1-stopped demonstration (`:307` to `:308`);
- `:312` to `:315` run `down -v` and `pnpm stack:up` again, **"Restart the stack from empty volumes, for e2e"**;
- `:322` to `:323` run `pnpm test:e2e`.

So e2e's store has no row of smoke's. Locally, e2e also needs a fresh stack, since it makes the first
authentication itself (`ci.yml`:310 to :311).

## 11. S2's README and Docs Test (P-08)

`services/control-gateway/README.md`:
- the operations table gains `setTraceSettings` (`POST /trace-settings`), `readTraceSettings` (`GET /trace-settings`)
  and `readTraces` (`POST /trace-reads`), each with what it does and its permission;
- `## Operations` gains **"Trace settings and human reads"**:

| Topic | Note |
|---|---|
| **The limits** | 4 human trace reads in flight, inside the 64 requests, a 1 s wait; the settings write's 5 s deadline; `Retry-After: 5` (NFR-TC-02, 06) *Pointer note (Code Generation, CG-TC-F1 A; RV159, 2026-12-28T08:59:11Z): S2 runs **1** read permit (`TRACE_READ_PERMITS`), not 4: with 4, G4.8 measured 256.0 MiB, above 230.4 MiB (CG-TC-F1). The wording here is kept as approved; the 1 s wait and 503 stand; see U5 `infrastructure-design.md` §7* |
| **When a change takes effect** | From the time S2 records it; never scheduled, back-dated or cancelled (BR-TC-03, 07). Ingest picks it up within the write's window (NFR-TC-01) |
| **The store down** | Every trace operation `unavailable` (503, `Retry-After: 5`), nothing written |
| **Upgrading a local stack to U5** | `0009` applies at the next `pnpm stack:up`, through its migrate step; nothing to re-create, since U5 adds no role |

`deploy/test/docs.test.ts`'s S2 block (`:52`) gains checks for these values against the code (§12).

## 12. Tests: New, and Foreseen Changes to Earlier Tests (for Code Generation Part 1)

**New** (U5's own): `0009`'s column, CHECK and default; `trace_pins`' key, foreign key, partial and plain indexes;
**S2's exact privileges on the trace tables**, run as `soorma_env_app` with its real statements (the settings write
and read, the human's read), every other privilege on them refused (42501); no role but the owner has anything on
`trace_pins`; `0009` grants only §4's; the monitoring items (TC-ID-Q1 B, Q2 A); S2's docs values.

**Foreseen changes to earlier units' tests**, each with its class (`code-generation.md`, *Changes to an Earlier
Unit's Tests*: class 1 adds coverage and relaxes nothing; class 2 changes an assertion; class 3 relaxes one). The exact
lines are fixed by Code Generation's sweep:

| # | Test | Change | Class | From |
|---|---|---|---|---|
| T-1 | `packages/env-store/test/plane-role.test.ts`:237, "no other role gets anything on the trace tables at U4" | Allow exactly §4's grants to `soorma_env_app`; every other role still nothing; title to match | **3** | TC-Q12 A; BR-TC-30 |
| T-2 | `plane-role.test.ts`:134 to :150, the applied migrations | Gains `0009` | **1** | TC-Q12 A |
| T-3 | `packages/env-store/test/ingest-role.test.ts`:57 to :72 (`toHaveLength(8)`) | Gains `0009` (nine) | **1** | TC-Q12 A |
| T-4 | `packages/env-store/test/store.test.ts`:116 to :122 | Gains `0009` | **1** | TC-Q12 A |
| T-5 | `packages/env-store/test/agent-credentials.test.ts`:95 to :101 | Gains `0009` | **1** | TC-Q12 A |
| T-6 | `packages/env-store/test/restore.test.ts` | `TABLES` gains `trace_pins` (one held, one released pin); the seed a single-setting row; `checkPrivileges` S2's §4 grants and refusals | **1** | TC-NFR-Q2 A; NFR-TC-05 |
| T-7 | `services/control-gateway/test/logs.test.ts`:188 to :212, "S2's source emits exactly its ten events, and U5's four" | The exact list gains U5's four events (as M2 U3 added three, E-16); title to match | **1** | D-ID-TC-08; BR-TC-28 |
| T-8 | `logs.test.ts`:157 to :160, "each of the ten events was emitted by its flow" | Its flows gain U5's operations, so each new event is emitted; the assertion is unchanged | **1** | D-ID-TC-08 |
| T-9 | `deploy/test/monitoring.test.ts` (S2's rules and panels) | Gains §9's three rules with their thresholds; the panel check (`:107`) covers the four new events unchanged | **1** | TC-ID-Q1 B, Q2 A |
| T-10 | `deploy/test/docs.test.ts`:52, "S2's README keeps its operations notes" | Gains §11's values | **1** | P-08 |
| — | `plane-role.test.ts`:176 to :222 (S5's exact privileges) | **No change expected**: confirmed by running them unedited (§5) | — | BR-TC-24 |
| — | `deploy/test/plane-gateway-monitoring.test.ts`:62 to :69 (S5's overlap) | **No change**: S2's events are distinct (TC-ID-Q1 B) | — | TC-ID-Q1 B |

## 13. Build-Time Questions Found While Writing (classified before resolving)

| ID | Question | Class | Resolution |
|---|---|---|---|
| TC-ID-B1 | TC-ID-Q2 A says the shared `throttle-refused` rule "gains the codes `reads` and `deadline`". The rule has no code list: it counts every code (CG-TD-E7 A, asserted by `plane-gateway-monitoring.test.ts`:103) | **Technology**: the mechanism of an answered point | No edit: the rule already counts S2's new codes. Its description and the comment above it are unchanged, as A's "unchanged otherwise" says (§9) |
| TC-ID-B2 | Does S2's log test pin its event list? | **Technology** | Yes, exactly (`logs.test.ts`:188 to :212), and each listed event must be emitted by its flows (`:157`): T-7, T-8, class 1 |
| TC-ID-B3 | Does smoke's write-back reach e2e? | **Technology** (the review's item b) | No: e2e runs on a stack from empty volumes (§10) |

None changes a property the PRD states, and none is contract-backed.

## 14. Security Compliance at Infrastructure Design (security-baseline, `local-only`)

*(hosted)* clauses are **N/A for the milestone, carried**, by reference to `aidlc-state.md`, *Carried Security
Obligations*.

| Rule | Status | Basis |
|---|---|---|
| SECURITY-01 | Compliant in transit; at rest N/A for the milestone, carried | S2's TLS edge and `verify-full`/`hostssl` to the store, unchanged (M1) |
| SECURITY-02 | N/A | No load balancer or gateway intermediary |
| SECURITY-03 | Compliant; centralized log service N/A for the milestone, carried | S2's structured logger; the new events name a human only by pseudonym; the smoke log scan covers the new calls (§10) |
| SECURITY-04 | N/A | No HTML |
| SECURITY-05 | Compliant | S2's 16 KiB body bound and closed schemas (NFR-TC-10, 11); `0009`'s CHECKs (§2, §3) |
| SECURITY-06 | Compliant | S2's role gets exactly what its operations call, no `UPDATE`, `DELETE` or `TRUNCATE`; `trace_pins` granted to no role (§3, §4); no new secret |
| SECURITY-07 | Compliant; private subnets and endpoints N/A for the milestone, carried | No port or network change |
| SECURITY-08 | Compliant | Every check at S2, deny by default, unchanged; the store's foreign key and keys back object-level isolation (§3) |
| SECURITY-09 | Compliant | Hardened container unchanged; no default credential; generic Problems |
| SECURITY-10 | Compliant; SBOM N/A for the milestone, carried | No new dependency; S2's image check unchanged; images pinned (§5, §6) |
| SECURITY-11 | Compliant | S2's read permits and the 256m limit with a measured stop and its design constraint (§7); misuse cases in Functional Design and NFR Requirements |
| SECURITY-12 | Compliant | No credential or secret added; secrets stay mounted files |
| SECURITY-13 | Compliant | Checksummed migrations; the restore round trip re-runs S2's grants (T-6); settings insert-only (§4) |
| SECURITY-14 | Monitoring compliant (§9's rules and panels as files); alerting, log integrity, retention N/A for the milestone, carried | — |
| SECURITY-15 | Compliant | Start-up refuses without `synchronous_commit = on` (unchanged); fail closed; the advisory lock released on rollback |

**Security findings**: none.

## 15. Invariant Compliance at Infrastructure Design (soorma-platform-invariants)

| Invariant | Status |
|---|---|
| I1 Isolation | Compliant: one S2 and one store per environment; `trace_pins` keyed on the environment with a foreign key to its items (§3) |
| I2 Perimeter enforcement | Compliant: the three operations on S2's edge only; pin and release have no surface |
| I3 Portable credential | Compliant: nothing reads a network position for identity |
| I4 Attribution recoverable | Compliant: records in E's store, S2 `INSERT` only; `trace_settings` insert-only (§4) |
| I5 Monotonic authority | Compliant: no infrastructure path evaluates authority |
| I6 Two faces | Compliant: the control face's operations on S2, with **its own events and rules** (TC-ID-Q1 B; M2-NFR-08); S5 unchanged |
| I7 Contract compatibility | Compliant: the contract is unchanged by this stage |
| I8 Packaging rule | Compliant: no commercial capability; no quota in core |
| I9 Mechanism, not instance | Compliant: no tenant name in any file |
| I10 Runtime-later | Compliant: one S2 per environment is a deployment fact, never an identity input |
| I11 No technology selection | N/A: Construction selects technology by design |

**Invariant findings**: none.
