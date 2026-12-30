# Infrastructure Design: U6 `memory-control`

**Unit**: U6 `memory-control` (for #66). The control face of Memory on **S2 `control-gateway`**, one per environment
(E, E2), which gains U6's eight operations and the release-pending sweep; and E's store, which gains migration
`0010`. **No new deployable.**
**Built against**: MEM @ `prd-memory-v1.1` (`1758908`), ID @ `prd-identity-v1.1` (`f16e179`), PF @
`prd-platform-foundations-v1.4` (`3bba87f`).
**Decisions from**: the Infrastructure Design plan (`construction/working/memory-control-infrastructure-design-plan.md`,
git-ignored), answered by RV188 (audit 2026-12-30T08:29:20Z): **MC-ID-Q1 C, MC-ID-Q2 A, MC-ID-Q3 A, MC-ID-Q4 A,
MC-ID-Q5 A, MC-ID-Q6 A** (proposals P-01 to P-12 accepted as written); and by RV189 (audit 2026-12-30T08:34:38Z),
on Step 5's two follow-ups: **MC-ID-P1 B, MC-ID-P2 A**. Every answer is technology (MEM §15 I11; M2-TECH-05). No
specification gap, nothing contract-backed.
**Rules applied**: M1's `construction/shared-infrastructure.md` (in `aidlc-docs/platform/m1-walking-skeleton/`) and
M2's [shared-infrastructure.md](../../shared-infrastructure.md); no rule amended. What U6 adds is in M2's file, §6.
**Companion**: [deployment-architecture.md](deployment-architecture.md). **Inputs**: U6's Functional Design
(BR-MC-01 to 51, 12a, 12b, 15a) and NFR Requirements (NFR-MC-01 to 23, T-MC-01 to 12). NFR Design was skipped
(MC-Q13 A).
**Approved text changed by this stage**, each marked: BR-MC-50's amendment (MC-ID-Q2); pointer notes on NFR-MC-08
(MC-ID-Q2) and NFR-MC-13 (MC-ID-Q1, P1, P2); `nfr-requirements.md` §5, one item added and a pointer note on the
content-bound item (MC-ID-P2). Nothing else.

M2 runs on the local Compose stack (M2-NFR-11). There is no cloud provider and no IaC.

---

## 1. Decisions

| ID | Decision | Source |
|---|---|---|
| D-ID-MC-01 | **Migration `0010_memory_control.sql`**: U6's five tables (§2), their indexes (§3) and S2's grants (§4), in one transaction (the runner's); `REVOKE ALL ... FROM PUBLIC` on each table first. `0001` to `0009` are not edited. It joins `packages/env-store`'s single sequence and is applied by `e-migrate` and `e2-migrate` (S2's image, `dist/migrate.js`, as the migrator) at the next `pnpm stack:up` | P-01; plan D-3; T-MC-09 |
| D-ID-MC-02 | **S2's role `soorma_env_app` gains exactly §4's grants**: column-level `UPDATE` everywhere, `SELECT` and `UPDATE (released_at)` on `trace_pins`; no `DELETE` or `TRUNCATE` anywhere. BR-MC-50 is amended to say so (marked MC-ID-Q2) | P-04; MC-ID-Q2 A; BR-MC-50; NFR-MC-08 |
| D-ID-MC-03 | **No other role gets anything at U6**: S5's grants for U7's `write` and `propose`, on U6's tables and on `trace_pins` (`pin`), are U7's Infrastructure Design's, as D-ID-TC-03 foresees for each caller. U6's tests call `insertAgentRecord` and `openCandidacy` as the store's owner | MC-ID-Q3 A; BR-MC-51; U5 D-ID-TC-03 |
| D-ID-MC-04 | **S2's image** gains `packages/memory` and `seams/promotion-approval` (§6) | P-06 |
| D-ID-MC-05 | **S2 keeps `mem_limit: 256m`**; a peak above **230.4 MiB (90 %)** stops for the human; the limit is never raised. **U6's Code Generation measures S2 idle only**; every list phase and the review phases run at U7's Code Generation (§7) | Plan D-1; NFR-MC-13 with its pointer note; MC-ID-Q1 C, P1 B, P2 A |
| D-ID-MC-06 | **The release-pending sweep runs inside each S2 process**, a self-rescheduling timer (§8) | Plan D-2; P-07; NFR-MC-15; T-MC-07 |
| D-ID-MC-07 | **Monitoring**: five events, three rules, a panel per event (§10) | MC-ID-Q4 A; P-09 |
| D-ID-MC-08 | **Smoke**: per environment, register `smoke-{run}`, read it, grant `memory:approve:smoke-{run}`, list its empty candidates and history (§11) | MC-ID-Q5 A; P-10 |
| D-ID-MC-09 | **S2's README and its docs test** (§12) | P-08 |
| D-ID-MC-10 | **Tests for `0010`** and twelve foreseen changes to earlier tests (§13) | P-05 |
| D-ID-MC-11 | **M2's `shared-infrastructure.md` gains §6** for U6 | P-12 |
| D-ID-MC-12 | **Unchanged**: no new service, port, network, secret, variable, role or `pg_hba` line; `tenancy.yaml` unchanged; S2's start-up check (`synchronous_commit = on`) unchanged; no CI job change; no `stack:outage` case; backup unchanged (§5, §9) | Plan §2, D-4, D-5 |

## 2. `0010`'s Tables (P-02)

Every table keys on the environment's three columns (`organization`, `project`, `environment`, "the triple"), as
U4's and U5's tables. Identifiers are `text` from `newRecordId()`, so there is **no sequence** to grant. The
migrator owns every table. Columns and CHECKs are domain-entities §1's; this section fixes their physical form.

| Table | Key | Foreign keys | CHECKs and defaults |
|---|---|---|---|
| `knowledge_domains` | `(triple, name)` | `attribution_ref` to `attribution_records (id)` | `name` matches `DomainName` (`^[a-z][a-z0-9._-]*$`, 1 to 64 characters); `state` in (`active`, `retired`) |
| `memory_records` | `(triple, id)` | `attribution_ref` to `attribution_records (id)`; `current_candidacy` to `memory_candidacies` | R1 to R8 (domain-entities §1.2): each enumerated column in its values; the approval-state, tier, scope, session, writer and content rules |
| `memory_citations` | `(triple, record, trace_id, span_id)` | `record` to `memory_records`; **no foreign key to `trace_items`** (domain-entities §1.3: a cited span may expire) | `accepted_at NOT NULL` |
| `memory_candidacies` | `(triple, id)` | `record` to `memory_records`; `domain` to `knowledge_domains`; `proposal_attribution_ref` to `attribution_records (id)` | `outcome` in (`open`, `approved`, `rejected`); `reject_reason` at most 1024 characters and set only on `rejected`; `release_pending boolean NOT NULL DEFAULT false`, true only on `rejected`; `settled_at` set exactly when `outcome` is not `open` |
| `approval_records` | `(triple, id)` | `record` to `memory_records`; `candidacy` to `memory_candidacies`; `domain` to `knowledge_domains`; `attribution_ref` to `attribution_records (id)` | `outcome` in (`approved`, `rejected`, `deprecated`); `grant_provenance jsonb` a non-empty array; `decided_by` set on `approved` and `rejected` |

- **The record and its candidacy reference each other.** The record is written with `current_candidacy` null
  (`insertAgentRecord`, which U7 calls); `openCandidacy` then inserts the candidacy and updates the record to name it.
  No deferred constraint is needed.
- **Foreign keys within the environment** use the triple with the identifier (for example `(triple, record)` to
  `memory_records (triple, id)`), so no row can reference another environment's (I1). Attribution foreign keys are to
  `attribution_records (id)`, as M1's tables reference it.
- *The SQL is Code Generation's*, from this table and domain-entities §1.

## 3. Indexes (P-03)

| Index | For |
|---|---|
| **Unique partial** on `memory_candidacies (triple, record) WHERE outcome = 'open'` | At most one open candidacy per record (domain-entities §1.4) |
| `memory_candidacies (triple, domain, proposed_at, id) WHERE outcome = 'open'` | The candidate list, by `proposed_at`, then id (BR-MC-10) |
| `memory_candidacies (triple) WHERE release_pending` | The sweep's selection (NFR-MC-15) |
| `approval_records (triple, domain, recorded_at, id)` | The history, by `recorded_at`, then id (BR-MC-33) |
| The key `(triple, name)` of `knowledge_domains` | The domain list, by name (BR-MC-04) |

## 4. S2's Grants (P-04; MC-ID-Q2 A)

| Object | Privilege for `soorma_env_app` | Why |
|---|---|---|
| `knowledge_domains` | `SELECT, INSERT` | Register, read, list; the validity query (BR-MC-01 to 08) |
| `memory_records` | `SELECT`; `UPDATE (approval_state, tier, scope, session_id, domain, current_candidacy)` | Review reads it; the acts settle it (BR-MC-21, 22) |
| `memory_citations` | `SELECT` | Review reads the citations (BR-MC-12) |
| `memory_candidacies` | `SELECT`; `UPDATE (outcome, settled_at, reject_reason, release_pending)` | The list, review and the acts; the sweep clears `release_pending` (BR-MC-22, 27, 28) |
| `approval_records` | `SELECT, INSERT` | The acts insert; the history reads (BR-MC-31, 33) |
| `trace_pins` | `SELECT`; **`UPDATE (released_at)`** | U5's `release`, called by reject and the sweep; `releasePins` writes only `released_at`, and its `WHERE` and `RETURNING` need `SELECT` (`packages/trace/src/sql.ts`:197 to :201) |
| `trace_items` | `SELECT`, as U5 (`0009`) | `renderSpans` (BR-MC-12a); unchanged |
| `attribution_records` | `SELECT, INSERT`, as M1 (`0001`) | Every operation's record; review reads the proposal's (BR-MC-12, 45); unchanged |
| `grants` | As M1 | `grantProvenance` and `evaluateHuman` (BR-MC-17, 19); unchanged |

**No `INSERT`** on `memory_records`, `memory_citations` or `memory_candidacies` (U7's paths write them); **no
`DELETE` or `TRUNCATE`** on any table; **no `UPDATE`** on `knowledge_domains` or `approval_records`, so a domain is
never renamed and an approval record is immutable (BR-MC-03, 32). On `trace_pins`, a pin's identity (`citing_id`, the
span) cannot be changed by S2. This is the amendment NFR-MC-08 foresaw, written into BR-MC-50 (marked MC-ID-Q2):
`SELECT` is new, and every `UPDATE` is column-level. As D-ID-TC-03 foresees, it is U6, the caller, that grants S2 the
pin access `release` calls.

## 5. What U6 Leaves Unchanged, Checked as Merged

| Item | Evidence |
|---|---|
| S2's start-up refuses without `synchronous_commit = on`, which NFR-MC-06 relies on | `services/control-gateway/src/main.ts`:92 to :94 |
| S2's image check forbids only `@soorma/org-identity`, so `@soorma/memory` and the seam may join S2 | `.github/workflows/ci.yml`:222 |
| S3 and S4 already forbid `@soorma/memory`; S5's list (`:282`) is U7's to consider | `ci.yml`:238, :257 |
| `seams/promotion-approval` and `packages/memory` fall under the workspace's `seams/*` and `packages/*` globs; no third-party dependency | `pnpm-workspace.yaml`; NFR-MC-22 |
| No new secret, variable, port, network, role or `pg_hba` line: S2 reaches E's store as `soorma_env_app` | `deploy/local/db/env-pg_hba.conf` (the `hostssl` lines); `deploy/local/db/env-roles.sql` |
| S5's exact-privilege test derives from the catalogue and `TABLE_GRANTS`, so U6's tables with no S5 grant pass it unedited | `packages/env-store/test/plane-role.test.ts`:176 to :222 |
| `0009`'s own grant test reads only `0009`'s file, so `0010`'s grants do not reach it | `packages/env-store/test/trace-control.test.ts`:251 |

## 6. S2's Image (P-06)

`services/control-gateway/Dockerfile` gains, by explicit `COPY` (M1's rule, `Dockerfile`:8), the manifests, sources and
build configuration of `packages/memory` and `seams/promotion-approval`, as `seams/policy-decision` and
`packages/trace` are copied (`Dockerfile`:28, :40). The base image pin and the image's user, root and capabilities are
unchanged; CI's S2 `image-packages --forbid @soorma/org-identity` is unchanged (§5). The exact lines are Code
Generation's.

## 7. S2's Memory (D-ID-MC-05; MC-ID-Q1 C, P1 B, P2 A)

**The limit**: `mem_limit: 256m` for each S2 (`deploy/local/compose.yaml`:106), unchanged; a peak above **230.4 MiB**
stops for the human, and the limit is never raised (NFR-MC-13).

**My estimate** *(not a measurement)*: about **206 MiB at worst, about 80 %**. U5 measured S2 at one trace-read permit
at 200.9 to 204.1 MiB peak (U5 `code/code-summary.md`, G4.8). Review shares that permit (NFR-MC-12), so at most one
rendering is in flight; its worst case adds one record's content (1 MiB) and the review's own response.

**What is measured, and when** (NFR-MC-13's pointer note):
- **U6's Code Generation measures S2 idle only**, with U6's code in S2's image, by `pnpm stack:control-memory`
  (`deploy/local/scripts/control-memory.ts`) as merged (MC-ID-B1).
- **Every list phase and the review phases run at U7's Code Generation**, as soon as `proposeCandidate` exists on
  S5, before U7's own measurement: four concurrent reviews of a candidate with 64 reached citations, in MC-NFR-B3's
  two phases (the reached spans filling the 4 MiB budget, then a first reached span above it), with one `readTraces`
  alongside, and content **the larger of 1 MiB and U7's content bound** (MC-ID-P2 A). U7's Code Generation does not
  complete until they are measured and reported (`nfr-requirements.md` §5).
- **Why the split is safe**: until U7, nothing can create a candidate on any stack (`openCandidacy` has no surface,
  BR-MC-41; E's store publishes no port), so the review path S2 would render cannot be reached.

Each phase's peak is reported against 230.4 MiB in the code summary of the unit that runs it. Not a CI gate
(M2-NFR-10).

## 8. The Release-Pending Sweep in S2 (D-ID-MC-06; P-07)

| Aspect | Design |
|---|---|
| **Where** | **Inside each S2 process**, one per environment, so each sweeps its own E's store; no new process, container or scheduler |
| **Start** | The first pass after S2's start-up checks pass and the edge listens (`main.ts`:142) |
| **Interval** | The next pass **60 s after the previous ends**, so passes never overlap (NFR-MC-15) |
| **A pass** | At most **64** `rejected` candidacies with `release_pending`, selected `FOR UPDATE SKIP LOCKED` (§3's partial index); each released in its own transaction under the statement timeout, then `release_pending` false; one batch per pass |
| **Failure** | Logged as `memory.release_pending` (§10) and left pending for the next pass; no attribution record (BR-MC-29) |
| **Shutdown** | On `stopping` (`main.ts`:148), the timer is cleared and a running pass is awaited before the store pool closes |
| **Store** | S2's pool and role, with §4's grants |

## 9. Backup, Restore and Outage

- `e-backup` dumps the whole `soorma_env` database (U4 NFR-TD-09), so U6's tables are in every dump with no change to
  the backup service.
- **NP-AR-09 (1)'s round trip** (`packages/env-store/test/restore.test.ts`) gains U6's tables and S2's grants: **T-6**
  (NFR-MC-07; §13).
- **No `stack:outage` case** (plan D-4): S2 verifies an environment credential itself, so S1 being stopped changes
  nothing U6 adds once a credential is issued.

## 10. Monitoring (MC-ID-Q4 A; P-09)

S2's new events (`services/control-gateway/src/security-log.ts`'s list). Each names a human by pseudonym only, never
content, a reject reason or a cursor (SECURITY-03); the fields are the operation, the outcome or code, and the
environment (MC-ID-B2).

| Event | When | Rule (`deploy/monitoring/alerts.yaml`) | Panel (`dashboard.yaml`) |
|---|---|---|---|
| `memory_domain.registered` | A domain registered | **None** | By environment |
| `memory.access_denied` | A `forbidden` answer on any U6 operation, with its name | **`memory-act-denied`**: approve and reject, by pseudonym, **1 in 15 minutes**, warning (as `grant-denied`); **`memory-read-denied-repeated`**: the other operations, by pseudonym, **5 in 15 minutes**, warning | By environment |
| `memory.act_settled` | Approve or reject settled, with its outcome | **None** | By environment |
| `memory.act_not_settled` | The seam gave no settled outcome (BR-MC-23) | **None** | By environment |
| `memory.release_pending` | A release failed, at reject or in the sweep | **`memory-release-pending`**: **1 in 60 minutes**, by environment, warning | By environment |
| `throttle.refused` (S2's codes for the act's deadline) | — | The shared **`throttle-refused`** rule, unchanged: it has no code filter (U5 TC-ID-B1) | The existing panel |

An agent's attempt to approve is refused at S2's credential step and logged by M1's `credential.refused`, unchanged.
Every S2 event has a panel grouped by environment (`deploy/test/monitoring.test.ts`). Nothing evaluates the rules in
M2 (SECURITY-14, carried). The rule IDs are fixed here; their descriptions are Code Generation's.

## 11. Smoke (MC-ID-Q5 A; P-10)

`deploy/local/scripts/smoke.ts`'s section **"S5 in E and E2"** gains, per environment, after U5's checks:

| # | Check | What it proves |
|---|---|---|
| 1 | H is granted `memory:domain-manage` through that environment's S2 | — |
| 2 | **H registers `smoke-{run}`**, `{run}` the run's start time in base 36: 200 | S2's `INSERT` on `knowledge_domains`, the attribution record, on the real stack |
| 3 | H reads `smoke-{run}`: 200, `active`, `registeredBy` H | The read path (BR-MC-05) |
| 4 | **H is granted `memory:approve:smoke-{run}`**: 200 | The validity query wired in `wiringUntilPlanes()` (BR-MC-08) |
| 5 | H lists the domain's candidates and its history: two empty pages | The lists' paging and S2's `SELECT` grants |

The log scan covers the new calls. A domain is never deleted (BR-MC-03), so each run leaves one row on a local stack;
`smoke-{run}` is unique per run, so a second run on the same stack does not meet `name_taken`. CI runs e2e on a stack
from empty volumes after smoke (U5 `infrastructure-design.md` §10), so smoke's rows never reach it.

## 12. S2's README and Docs Test (P-08)

`services/control-gateway/README.md`:
- the operations table gains U6's eight operations, each with what it does and its permission: `registerDomain`
  (`POST /knowledge-domains`), the domain list and one domain (`GET /knowledge-domains`, `GET /knowledge-domains/{D}`),
  the candidate list (`GET /knowledge-domains/{D}/candidates`), review (`GET /memory/candidates/{id}`), approve and
  reject (`POST /memory/candidates/{id}/approval`, `.../rejection`), the history
  (`GET /knowledge-domains/{D}/approval-records`);
- `## Operations` gains **"Knowledge domains and review"**:

| Topic | Note |
|---|---|
| **The limits** | The act's 5 s deadline and the seam's 1000 ms (NFR-MC-01, 03); review shares S2's one trace-read permit, a 1 s wait (NFR-MC-12); lists `limit` 1 to 512 and 4 MiB pages (NFR-MC-09); `Retry-After: 5` |
| **What review renders** | Reached spans up to 4 MiB; the others as references marked `unreached`, `over_budget` or `not_recorded` (NFR-MC-11) |
| **Names** | A domain name is never registered twice in an environment, and a domain is never deleted (BR-MC-03) |
| **The sweep** | A failed pin release is retried every 60 s, at most 64 per pass (NFR-MC-15) |
| **Upgrading a local stack to U6** | `0010` applies at the next `pnpm stack:up`, through its migrate step; nothing to re-create, since U6 adds no role |

`deploy/test/docs.test.ts`'s S2 block (`:60`) gains checks for these values against the code (§13).

## 13. Tests: New, and Foreseen Changes to Earlier Tests (for Code Generation Part 1)

**New** (U6's own): `0010`'s keys, CHECKs, foreign keys and indexes; **S2's exact privileges on U6's tables and on
`trace_pins`**, run as `soorma_env_app` with its real statements, every other privilege refused (42501), including
`UPDATE trace_pins SET citing_id`; `0010`'s `GRANT` statements exactly §4's (as `trace-control.test.ts`:251 pins
`0009`'s); the sweep (NFR-MC-15); the monitoring items (§10); S2's docs values (§12).

**Foreseen changes to earlier units' tests**, each with its class (`code-generation.md`, *Changes to an Earlier
Unit's Tests*: class 1 adds coverage and relaxes nothing; class 2 changes an assertion; class 3 relaxes one). They
are changed only at Code Generation, whose sweep fixes the exact lines. T-5, T-7 and T-8 follow from S2's grant on
`trace_pins`, which **D-ID-TC-03 foresees**: "each caller's unit grants its role the access it calls (U6 to U9)".

| # | Test | Change | Class | From |
|---|---|---|---|---|
| T-1 | `packages/env-store/test/plane-role.test.ts`:138 to :149, the applied migrations | Gains `0010` (ten) | **1** | D-ID-MC-01 |
| T-2 | `packages/env-store/test/ingest-role.test.ts`:57 to :73 (`toHaveLength(9)`) | Gains `0010` (ten) | **1** | D-ID-MC-01 |
| T-3 | `packages/env-store/test/store.test.ts`:125 | Gains `0010` | **1** | D-ID-MC-01 |
| T-4 | `packages/env-store/test/agent-credentials.test.ts`:104 | Gains `0010` | **1** | D-ID-MC-01 |
| T-5 | `plane-role.test.ts`:271 to :275, S2's exact list on the trace tables | Gains `soorma_env_app:trace_pins:SELECT` and `:UPDATE` (the column grant); every other role still nothing; title to match | **3** | D-ID-MC-02; D-ID-TC-03 |
| T-6 | `packages/env-store/test/restore.test.ts` | `TABLES` gains U6's five tables, seeded with a domain, an approved and a rejected candidacy (one with `release_pending`) and their approval records; `checkPrivileges` gains §4's grants and refusals (class 1). **`:246`** (`SELECT * FROM trace_pins`) leaves S2's denied list (class 3); **`:248`** (`UPDATE trace_pins SET citing_id`) **stays** | **1 and 3** | NFR-MC-07, 08; MC-ID-Q2 A |
| T-7 | `packages/env-store/test/trace-control.test.ts`:305, "as soorma_env_app ... anything on trace_pins refused" | Narrowed to what S2 still may not do on `trace_pins`: `INSERT`, `DELETE`, `TRUNCATE`, and `UPDATE` of any column but `released_at`; title to match | **3** | D-ID-MC-02; D-ID-TC-03 |
| T-8 | `packages/trace/test/control-grants.test.ts` (G3.5) | `release` runs as `soorma_env_app` under the new grant, as G3.5's rule asks of every statement; its control moves to a role holding nothing on `trace_pins`; `pin` stays as the owner until U7 | **2** | D-ID-MC-02; D-ID-TC-03 |
| T-9 | `services/control-gateway/test/logs.test.ts`:207, "the list is the ten, the four, the three and the four" | The exact list gains §10's five events; title to match | **1** | D-ID-MC-07 |
| T-10 | `logs.test.ts`:175, "each event was emitted by its flow" | Its flows gain U6's operations and the sweep, so each new event is emitted | **1** | D-ID-MC-07 |
| T-11 | `deploy/test/monitoring.test.ts` (S2's rules and panels) | Gains §10's three rules with their thresholds and five panels | **1** | D-ID-MC-07 |
| T-12 | `deploy/test/docs.test.ts`:60 to :96, "S2's README keeps its operations notes" | Gains §12's values | **1** | D-ID-MC-09 |
| — | `plane-role.test.ts`:176 to :222 (S5's exact privileges) | **No change expected**: confirmed by running them unedited (§5) | — | D-ID-MC-03 |
| — | `trace-control.test.ts`:251 (`0009`'s grants) | **No change**: it reads `0009`'s file only | — | §5 |

## 14. Build-Time Questions Found While Writing (classified before resolving)

| ID | Question | Class | Resolution |
|---|---|---|---|
| MC-ID-P1 | Which list phases can U6's Code Generation measure, when only the domain list can be filled before U7? | **Technology**; an ambiguity in MC-ID-Q1 C (Step 5) | **B** (RV189): U6 measures S2 idle only; every list phase moves to U7 with the review phases (§7) |
| MC-ID-P2 | The content-bound carry, now that the review phases first run at U7 | **Technology** (Step 5) | **A** (RV189): pointer notes; U7's first run uses the larger of 1 MiB and U7's content bound, so no separate re-run (§7) |
| MC-ID-B1 | How does U6 measure S2 idle? | **Technology**: inside MC-ID-P1 B | `pnpm stack:control-memory` as merged, with U6's code in S2's image; its idle phase is the figure NFR-MC-13's note names. Its U5 phases run as they do, and their peaks are reported too, the stop applying to every phase, since U6's code raises S2's idle |
| MC-ID-B2 | Which fields do U6's events carry? | **Technology**: inside MC-ID-Q4 A | The operation, the outcome or code, the environment, the human's pseudonym; never content, reason or cursor (§10) |
| MC-ID-B3 | Which columns are BR-MC-50's "settling columns"? | **Technology**: named by BR-MC-21, 22, 27, 28 | `memory_records`: `approval_state, tier, scope, session_id, domain, current_candidacy`; `memory_candidacies`: `outcome, settled_at, reject_reason, release_pending` (§4) |

None changes a property the PRD states, and none is contract-backed.

## 15. Security Compliance at Infrastructure Design (security-baseline, `local-only`)

*(hosted)* clauses are **N/A for the milestone, carried**, by reference to `aidlc-state.md`, *Carried Security
Obligations*.

| Rule | Clause | Outcome | Basis |
|---|---|---|---|
| SECURITY-01 | Encryption in transit | Compliant | S2's TLS edge and `hostssl` to the store, unchanged (M1) |
| SECURITY-01 | Encryption at rest *(hosted)* | N/A for the milestone, carried | — |
| SECURITY-02 | Access logging on intermediaries | N/A | No load balancer or gateway intermediary |
| SECURITY-03 | Logging framework; fields; no secrets or PII | Compliant | S2's structured logger; §10's events name a human by pseudonym only, never content, reason or cursor; the smoke log scan covers the new calls (§11) |
| SECURITY-03 | Central log service *(hosted)* | N/A for the milestone, carried | — |
| SECURITY-04 | HTTP security headers | N/A | No HTML |
| SECURITY-05 | Input validation; body limits; injection | Compliant | S2's 16 KiB bound and closed schemas (NFR-MC-17); `0010`'s CHECKs (§2); parameterized SQL |
| SECURITY-06 | Least privilege | Compliant | S2 gets exactly what its statements call, every `UPDATE` column-level, no `DELETE` or `TRUNCATE`; no role but S2 gets anything (§4; D-ID-MC-03); no new secret |
| SECURITY-07 | Restrictive network | Compliant | No port or network change |
| SECURITY-07 | Private subnets, private endpoints *(hosted)* | N/A for the milestone, carried | — |
| SECURITY-08 | Application-level access control | Compliant | Every check at S2, deny by default, unchanged; the triple in every key and foreign key backs object-level isolation (§2) |
| SECURITY-09 | Hardening; minimal installation | Compliant | Hardened container unchanged; no default credential; no measurement-only code in S2's image (MC-ID-Q1 C); generic Problems |
| SECURITY-10 | Pinning; scanning; unused; trusted sources; CI/CD integrity | Compliant | No new dependency; S2's image check unchanged; images pinned (§5, §6) |
| SECURITY-10 | SBOM *(hosted)* | N/A for the milestone, carried | — |
| SECURITY-11 | Rate limiting; misuse cases; defense in depth | Compliant | S2's request permits and the shared read permit; the 256m limit with a measured stop (§7); misuse cases in Functional Design and NFR Requirements; the store's CHECKs and grants behind S2's checks |
| SECURITY-12 | Credentials | Compliant | No credential or secret added; secrets stay mounted files |
| SECURITY-13 | Data integrity | Compliant | Checksummed migrations; approval records insert-only and domains never updated (§4); the restore round trip re-runs S2's grants (T-6) |
| SECURITY-14 | Monitoring | Compliant | §10's rules and panels as files |
| SECURITY-14 | Alerting, log integrity, retention *(hosted)* | N/A for the milestone, carried | — |
| SECURITY-15 | Fail closed; resource cleanup | Compliant | Start-up refuses without `synchronous_commit = on` (unchanged); the sweep's pass awaited at shutdown before the pool closes (§8); row locks released on rollback |

**Security findings**: none.

## 16. Invariant Compliance at Infrastructure Design (soorma-platform-invariants)

| Invariant | Status |
|---|---|
| I1 Isolation | Compliant: one S2 and one store per environment; every U6 key and foreign key carries the triple (§2); each S2's sweep reads only its own store (§8) |
| I2 Perimeter enforcement | Compliant: U6's operations on S2's edge only; `insertAgentRecord`, `openCandidacy`, the sweep and `release` have no surface |
| I3 Portable credential | Compliant: nothing reads a network position for identity |
| I4 Attribution recoverable | Compliant: records in E's store with S2 `INSERT` only; approval records immutable (§4) |
| I5 Monotonic authority | Compliant: no infrastructure path evaluates authority |
| I6 Two faces | Compliant: the control face's operations on S2, with **its own events and rules** (§10; M2-NFR-08); S5 unchanged |
| I7 Contract compatibility | Compliant: the contract is unchanged by this stage |
| I8 Packaging rule | Compliant: no commercial capability; no multi-actor routing; no quota in core |
| I9 Mechanism, not instance | Compliant: no tenant name in any file; smoke's `smoke-{run}` is a test fixture |
| I10 Runtime-later | Compliant: one S2 per environment is a deployment fact, never an identity input |
| I11 No technology selection | N/A: Construction selects technology by design |

**Invariant findings**: none.
