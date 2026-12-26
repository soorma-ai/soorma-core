# Infrastructure Design: U4 `trace-data`

**Unit**: U4 `trace-data` (for #64). **S5 `plane-gateway`**, one per environment (E, E2), the first
deployable M2 adds. Its first operations are `submitSpans` and `readTraces`; later units add theirs.
**Built against**: OBS @ `prd-observability-v1.2` (`fbf7be3`), PF @ `prd-platform-foundations-v1.4` (`3bba87f`).
**Decisions from**: the Infrastructure Design plan (`construction/working/trace-data-infrastructure-design-plan.md`,
git-ignored). Its questions were answered by RV108 (audit 2026-12-25T03:27:29Z):
- TD-ID-Q1 A, Q3 A to Q8 A;
- TD-ID-Q2 A, **with D carried to hosting as a residual risk**;
- proposals P-01 to P-18 accepted as written (TD-ID-Q8 A).

Every answer is technology (OBS §15 I11, `prd.md`:2052; M2-TECH-05). No specification gap, nothing
contract-backed.
**Rules applied**: M1's `construction/shared-infrastructure.md` (in `aidlc-docs/platform/m1-walking-skeleton/`).
Every rule applies, except the one this design amends with its reason (§4, TD-ID-Q2 A). What U4 settles is listed
in §17.
**Companion**: [deployment-architecture.md](deployment-architecture.md). **Inputs**: U4's Functional Design and
NFR Requirements (NFR-TD-01 to 17, T-TD-01 to 10). NFR Design was skipped (TD-Q7 A).

M2 runs on the local Compose stack (M2-NFR-11). There is no cloud provider and no IaC.

---

## 1. Decisions

| ID | Decision | Source |
|---|---|---|
| D-ID-TD-01 | **`e-plane-gateway`, `e2-plane-gateway`**, written out in full on a `*plane-gateway` anchor carrying the hardening. Image `soorma/plane-gateway:local`, built once by `e-plane-gateway`. A loopback health listener on 8080. Variables `SOORMA_PROJECT`, `SOORMA_ENVIRONMENT`, `SOORMA_HEALTH_PORT` only. Started after `{env}-secrets-init` and `{env}-migrate`, **never after `org-gateway`, S2, S3 or S4**. **Exactly one per environment, no replicas**: the byte budget and permits are per instance (NFR-TD-01 to 03) | P-01; M1 U7 D-ID-ET-01, 14 |
| D-ID-TD-02 | **Edges `127.0.0.1:8448` (E) and `127.0.0.1:8449` (E2)** to the container's 8443. **Network `{env}` only**, alias `plane-gateway.{env}.soorma.internal`; never `org-internal-{env}` | P-02; M1 U7 D-ID-ET-02 |
| D-ID-TD-03 | **`{env}-plane-gateway-tls`** from the local CA by `stack:certs`; TLS 1.3 at the edge; `verify-full` to the store | P-03; M1 U7 D-ID-ET-03 |
| D-ID-TD-04 | **`plane-gateway/`** holds exactly `{env}-plane-gateway-tls`, `stack-ca-cert`, `{env}-db-plane-password`, `{env}-agent-verify-key-1`, `{env}-seal-key-1` (§3) | P-04; TD-ID-Q2 A, Q6 A |
| D-ID-TD-05 | **The seal ring is mounted into S5**, which verifies and never seals (§4). **This amends M1's rule** that only S4 holds it. **TD-ID-Q2 D is carried** to the first hosted deployment (§16) | TD-ID-Q2 A |
| D-ID-TD-06 | **S5's role `soorma_env_plane`**, granted in `0007`; `0008` grants nothing (§5) | TD-ID-Q7 A |
| D-ID-TD-07 | **`tenancy.yaml`'s `planeGateway` part** and `loadPlaneGateway` (§6) | P-05 |
| D-ID-TD-08 | **P9's no-shared-secret check gains one narrow exception**: S4's and S5's parts of one environment may both name the agent verify halves and the seal ring (§6.1) | TD-ID-Q3 A |
| D-ID-TD-09 | **The image** (§2), with `image-packages --forbid @soorma/org-identity,@soorma/identity-resolution,@soorma/agent-identity,@soorma/abuse-bound` and a no-migrations check | P-06; `component-dependency.md` §2 |
| D-ID-TD-10 | **`mem_limit: 768m`** for each S5, recorded now. S5 is measured at Code Generation; a peak above **691 MiB (90 %)** stops for the user, never raising the limit (§8) | TD-ID-Q1 A; P-07 |
| D-ID-TD-11 | **No log-pseudonym key for S5**, as S4 (§3, §12) | TD-ID-Q6 A; M1 U7 D-ID-ET-09 |
| D-ID-TD-12 | **Smoke**: a new section, S5 in E and E2, at S4's depth (§9) | P-08 |
| D-ID-TD-13 | **`stack:outage` Case 5** (§10) | P-09 |
| D-ID-TD-14 | **Backup**: U5's backup e2e lists gain `e-plane-gateway`; NP-AR-09 (1)'s round trip covers the trace tables and S5's role (§11) | P-10 |
| D-ID-TD-15 | **S5's README `## Operations`** (§12) | P-11 |
| D-ID-TD-16 | **Monitoring** (§13) | P-12 |
| D-ID-TD-17 | **The Compose-model rules** (§14) | P-13 |
| D-ID-TD-18 | **CI: one serial image job**, S5 added; parallel legs deferred again (§15) | TD-ID-Q4 A; P-14 |
| D-ID-TD-19 | **DO-3 over S3 and S4**: both `--forbid` lists gain `@soorma/trace,@soorma/memory,@soorma/eval` (§15). **This widens AD-A4** | TD-ID-Q5 A |
| D-ID-TD-20 | **The local gate** builds the S1 image whenever a group reaches S1's dependencies, and S5's image whenever a group reaches S5's closure (§15) | P-15; the human's rule |
| D-ID-TD-21 | **The seams**: Eval's internal read (P-16), the control face's grants (P-17), the items carried to hosting (P-18), and TD-ID-Q2 D (§16) | P-16 to 18; TD-ID-Q2 |
| D-ID-TD-22 | **S5's start-up checks**, as S4's: it refuses to start unless its session reports `synchronous_commit = on` (NFR-TD-08). It runs S4's `JSON.rawJSON` self-check if its parse carries numbers by their source text; Code Generation decides that with the parse, and CI then runs the self-check in S5's image (P-06) | M1 U7 deployment architecture, *Start-Up Order*; NFR-TD-08; P-06 |

## 2. Component → Infrastructure

| Logical component | Infrastructure |
|---|---|
| S5 `plane-gateway` | `{env}-plane-gateway`, a distroless container per environment, **exactly one** (D-ID-TD-01, 17) |
| `packages/trace` (judge, sampling, capture, identity, read) | In S5's process |
| The request throttle, the byte budget, the read permits (NFR-TD-01 to 03) | S5's memory, within `mem_limit: 768m` (D-ID-TD-10) |
| `trace_identities`, `trace_items`, `trace_settings`; migrations `0007`, `0008` | E's store `{env}-db`, run by `{env}-migrate`, which runs S2's image as in M1. S5's image ships no migrations (D-ID-TD-09) |
| S5's database connection | Role `soorma_env_plane`, password `{env}-db-plane-password` (D-ID-TD-06) |
| Agent credential verification (O1) | `{env}-agent-verify-key-1` in `plane-gateway/` (D-ID-TD-04, 08) |
| Forwarded-context verification (check step 7) | The seal ring `{env}-seal-key-1` in `plane-gateway/`, verify only (D-ID-TD-05) |

**The image**: `services/plane-gateway/Dockerfile`, with S4's two stages as pinned today:
- build: `node:26.15.0`, by digest (`services/event-ingest/Dockerfile`:18);
- run: `gcr.io/distroless/nodejs26-debian13:nonroot`, by digest (:60).

`base-image-pin.test.ts` keeps the pins in step. The `COPY` lines are explicit and name exactly S5's
workspaces: **S4's list** (`contract`, `seams/policy-decision`, `packages/jcs`, `service-kit`, `env-store` with
`src/` only, `registry`, `credentials`, `attribution`, `envelope`, `authority`, `policy-decision`, `config` with
its schema, `perimeter`), **plus `packages/trace`**, plus S5's contract files: `plane-gateway.openapi.yaml`,
`conventions/components.openapi.yaml`, the generated types, and span contract v1's `bounds.json`, schema and
`structure.json`. Then `pnpm deploy --prod`. **Never** `org-identity`, `identity-resolution`, `agent-identity`
or `abuse-bound`, checked by `image-packages --forbid` and the secret scan. Memory and Eval add their
packages to the `COPY` lines at their own units, which is the seam. Code Generation confirms the exact list
against S5's `package.json`.

## 3. Secrets: Mounted Files Only

Generated by `pnpm stack:init` (0600, never overwritten). They are listed **only on `{env}-secrets-init`** and
copied by `deploy/local/secrets-init/env.sh {env}`:

| Secret | New | Copied into |
|---|---|---|
| `{env}-plane-gateway-tls` | U4 (by `stack:certs`) | `plane-gateway/` |
| `{env}-db-plane-password` | U4 | `db/`, `plane-gateway/` |
| `{env}-agent-verify-key-1` | M1 U6 | `event-ingest/`, **`plane-gateway/`** |
| `{env}-seal-key-1` | M1 U7 | `event-ingest/`, **`plane-gateway/`** (D-ID-TD-05) |

`env.sh`: `db/`'s list gains the plane password, and one line is added; every other line is unchanged:

```sh
# {env}-plane-gateway (distroless nonroot, 65532; U4 D-ID-TD-04): its own role's
# password; the agent verify half and the seal ring, verified only, never a signing key.
copy plane-gateway 65532 \
  "$env-plane-gateway-tls" stack-ca-cert "$env-db-plane-password" \
  "$env-agent-verify-key-1" "$env-seal-key-1"
```

**Never in `plane-gateway/`**: an agent signing key, the human ring, the caller key, a log-pseudonym key
(TD-ID-Q6 A), or the app, migrator, data or ingest password. **The seal ring and the verify halves are in
exactly two subdirectories**: `event-ingest/` and `plane-gateway/`.

## 4. The Seal Ring in S5 (TD-ID-Q2 A): an Amendment to M1's Rule

**The rule amended**: M1 U7 D-ID-ET-05 and 06 mount each environment's seal ring **only into S4**,
"copied nowhere else". From U4, **S4 and S5** hold it, in the same environment only.

**The reason**:
- `readTraces` is envelope-bearing (BR-TD-23), and its check order is M1's, step 7 included (U1
  `business-logic-model.md`:36).
- Step 7 verifies a forwarded envelope's seal, and the convention says "The platform verifies the seal
  before using the forwarded envelope" (`contract/conventions/envelope.md`:57 to :58).
- The seal is HMAC-SHA-256 (`packages/envelope/src/seal.ts`:8 to :10), so verifying it needs the key.

**What bounds it**:
- **S5 verifies and never seals.** S5 has no Delivery and returns no envelope.
  - **The verify-only test** is an import check in `services/plane-gateway/test/`. It asserts that S5's
    source uses `@soorma/envelope`'s inbound verification (`verify` on the ring) and **never calls the
    sealer's `seal`**. Code Generation writes it red first, against a fixture source that calls `seal`.
  - *Pointer note (Code Generation, CG-TD-D1 A, RV122)*: TC-AE-039 forbids any service importing
    `@soorma/envelope`, and P3's `admit` verifies the forwarded seal (step 7) and seals the stamped envelope
    (step 10) itself. So the bound is proven on **S5's own code**: its sources never import `@soorma/envelope`,
    never call `seal(` or `createSealer`, and never read the admitted seal. P3's seal on admission, computed
    and discarded in S5, is carried with TD-ID-Q2 D to hosting (§16); the ring S5 hands to `admit` is where
    verification can call S4 then. The residual risk is unchanged. See the U4 code generation plan, §6
    decision 12.
- **Rotation runs both services in step**: the seal ring's two phases restart S4 and S5 together (§12).
- **P9 still refuses** the seal ring in any other part, in another environment's part, or at the
  organization level (§6.1).

**The residual risk, accepted for M2**: **a compromised S5 could forge seals**, because it holds the key
that makes them. A forged seal would let it present a forwarded context as if this environment had
stamped it.

**TD-ID-Q2 D, carried** (§16): keep the seal key in S4 only, and have S5 ask S4 to verify a forwarded seal
over a signed internal call. That is the hardening seam for the first hosted deployment. It is not built in
M2.

## 5. S5's Database Role (TD-ID-Q7 A)

**`deploy/local/db/env-roles.sql`** creates `soorma_env_plane` beside the existing roles, with the same
attributes (`LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOREPLICATION NOBYPASSRLS`), only if
absent. It gets `CONNECT` on the target database and `USAGE` on `public`, no `CREATE`. The existing lines
are unchanged. **`db/init/10-soorma-env-roles.sh`** sets its password from `{env}-db-plane-password`.
**`db/env-pg_hba.conf`**: the two `hostssl` lines gain `soorma_env_plane`.

**`0007`** creates `trace_identities`, `trace_items` and `trace_settings` (BR-TD-16, 20, 34). It runs
`REVOKE ALL … FROM PUBLIC` on each and grants S5's role exactly the following:

| Object | Privilege | Why |
|---|---|---|
| `trace_identities` | `SELECT, INSERT` | The identity rule's batched insert and conflict read (BR-TD-20, 34; NFR-TD-07) |
| `trace_items` | `SELECT, INSERT` | Recording and the read (BR-TD-17, 25 to 27, 30) |
| `trace_settings` | `SELECT` | The settings in effect (BR-TD-16); U5 writes them |
| `registrations` | Column-level `SELECT`, `0006`'s eight columns (`organization, project, environment, agent, autonomy_declared, re_broadening_declaration, standing_permissions, sponsor`) | Agent facts and the sponsor (BR-TD-13, 18, 24), as S4 |
| `credential_revocations`, `agent_revocations` | `SELECT` | Revocation state (step 4) |
| `attribution_records` | `INSERT` | One record per accepted submission and per read (BR-TD-18, 29) |

**No `UPDATE` or `DELETE` on anything**, so S5 can rewrite or remove no item or identity (BR-TD-20, 34;
`domain-entities.md`, *Constraints*). The eight columns are confirmed by the privilege test running S5's
real statements as the role. A column S5 does not read is not granted.

**`0008`** changes only the attribution constraints (BR-TD-18) and **grants nothing**.

**No other role gets anything on the trace tables at U4.** S2's grants come with U5's migration (P-17).
Eval's internal read is granted by the unit that holds that path (P-16). The migrator owns the tables, as
in M1.

**Tests**:
- the role's attributes (U4's environment-store helper, with the new role);
- **the privilege test**: S5's real statements run as `soorma_env_plane` succeed, and every refusal is
  asserted: no `UPDATE` or `DELETE` on any table, nothing on `grants`, `agent_credentials`,
  `registration_secrets` or `schema_migrations`, and no column of `registrations` beyond the eight;
- the test harness gains the role as an export, its existing constants and connections unchanged
  (class 1, shown by the existing store tests passing unchanged, as M1 U7's).

## 6. `tenancy.yaml`

Each environment's part gains `planeGateway`; every other part is unchanged:

```yaml
        planeGateway:
          edge: { port: 8443, tls: e-plane-gateway-tls }
          health: { port: 8080 }
          database:
            host: env-db.e.soorma.internal
            port: 5432
            name: soorma_env
            user: soorma_env_plane
            password: e-db-plane-password
            ca: stack-ca-cert
          keys:
            agentVerify: [e-agent-verify-key-1]
```

E2's part is the same with `e2-`. S5 reads the seal ring from the environment's `sealKeys`, as S4 does
(`loadSealKeys`). The part has **no bound, budget, deadline or time value**: NFR-TD-01 to 13's values are code
constants, and the bounds come from `bounds.json` (NFR-TD-02). The part is validated by `packages/config`'s
schema. **`loadPlaneGateway`** refuses a `database.user` other than `soorma_env_plane` (never S2's, S3's,
S4's or the migrator's role), as `loadEventIngest` does for S4.

### 6.1 The No-Shared-Secret Check's Exception (TD-ID-Q3 A)

Today, every secret name in an environment's S3 and S4 parts, S4's including the environment's seal ring,
is owned by one part. A name in two parts is refused, whichever parts they are (`packages/config/src/tenancy.ts`:413
to :469).

**The exception, exactly**: within **one environment**, the **agent verify halves** and the **seal ring**
may be named by **S4's (`eventIngest`) and S5's (`planeGateway`) parts, and by no other**. Every other
refusal is unchanged:
- another environment's part;
- S2's (`controlGateway`) or S3's (`dataGateway`) part;
- the organization level.

S5's part pushes its TLS, database password, verify halves and the seal ring into the same check.

**Config tests**, red first:
- accepted: a verify half, and the seal ring, each named by S4's and S5's parts of E;
- refused, naming the secret: a verify half, and the seal ring, each named by S5's part and by another
  environment's part, by S2's part, by S3's part, or at the organization level;
- refused, naming the secret: S5's TLS or database password shared with any other part;
- refused as `database.user`: S2's, S3's, S4's and the migrator's role;
- accepted: the local `tenancy.yaml`.

## 7. Networks and Ports (D-ID-TD-02)

| Network | Members after U4 |
|---|---|
| `{env}` | `{env}-db`, `{env}-migrate`, `{env}-control-gateway`, `{env}-data-gateway`, `{env}-event-ingest`, **`{env}-plane-gateway`**; under the `backup` profile, `{env}-backup`, `{env}-restore` |
| `org-internal-{env}` | `{env}-control-gateway`, `org-gateway` (unchanged) |

Published: `127.0.0.1:8441` (S1); `8442`, `8443` (S2); `8444`, `8445` (S3); `8446`, `8447` (S4); **`8448` (E's
S5)** and **`8449` (E2's S5)**. Nothing on `0.0.0.0`.

## 8. Hardening and Memory (D-ID-TD-10)

S5 inherits the hardening: user 65532, read-only root, `tmpfs` `/tmp`, `cap_drop: [ALL]`,
`no-new-privileges`; restart `unless-stopped`. **`mem_limit: 768m`**. **No `deploy.replicas`, no `scale`.**

**Why 768m** *(estimates are mine, from cited figures)*: about **565 MiB** in the worst case, 74 % of the
limit:
- baseline 67.6 MiB, S4's idle as the proxy (M1 U7 code summary, *S4's Memory*);
- one worst-shape maximum-size submission 341.3 MiB (NFR-SC-21);
- four 4 MiB pages being written, about 32 MiB;
- four oversized single items, about 124 MiB.

**The read-side figures hold only if** the read passes each stored item's JSON text into the response as
text (S4's `JSON.rawJSON` pattern), never parsing it into objects. Parsing a worst-shape item could cost
about 21 times its size, as U2's measurement shows. Code Generation confirms this condition, or stops.

**The measurement at Code Generation** is recorded in U4's code summary beside the limit (cgroup v2,
`memory.peak`):
1. S5 idle on the stack;
2. one worst-shape maximum-size body in flight, with typical exports;
3. then four concurrent reads of maximum pages and oversized items.

**A peak above 691 MiB stops for the user; the limit is never raised.** M1's rule is the same.

## 9. Smoke (D-ID-TD-12)

`deploy/local/scripts/smoke.ts` gains **a new section, "S5 in E and E2"**, after S4's, at S4's depth. Per
environment, in order:

| # | Check | What it proves |
|---|---|---|
| 1 | `{env}-plane-gateway` healthy; published on `127.0.0.1:{8448 \| 8449}` only; hardened | The service as designed |
| 2 | **Its secrets**: `/run/secrets` holds **exactly its five**, owner 65532, mode 0400 | No missing key; nothing extra |
| 3 | TLS 1.3 on its edge | — |
| 4 | `submitSpans` with no credential: `401` `credential_refused`, a well-formed Problem | The edge's refusal path |
| 5 | **Set-up**, as S4's: H's environment credential at that environment's S2; a grant to H of `trace:read`; an agent registered through that S2 with `trace:read` standing, using the existing `registeredAgent` helper; bootstrapped at that environment's S3 | — |
| 6 | **`submitSpans` of one valid fixture item**: `200`, `accepted` 1, `alreadyRecorded` 0, the default settings returned | S5's **agent verify key** (O1), **its store** as `soorma_env_plane`, and the transaction |
| 7 | **`readTraces`** over that trace: the item returned with its stamps (`soorma.environment` this environment's) | The read path and the grants |
| 8 | **Database role**, right after the round trip: `soorma_env_plane` exists with its attributes; **S5's session runs as `soorma_env_plane` over TLS 1.3** (`pg_stat_activity` joined with `pg_stat_ssl`) | The role and password are right, and in use |
| 9 | **Cross-environment**, after both environments' round trips: **E's agent credential at E2's S5** is `401` `credential_refused` | O4 at S5 |
| 10 | **The log scan**, extended: every credential, secret and token the smoke test saw, **and the span's content values**, absent from every container's logs | BR-TD-31 |

**The seal ring at smoke**: the smoke test has no forwarded call, so a missing seal key is caught by check 2,
and a wrong one by S5's configuration check (§6.1) and by U4's contract-runtime test of a forwarded
`readTraces` (Code Generation). A forwarded read in smoke is not added: M1's smoke test has no forwarded
publish either, and the runtime test covers it.

## 10. `stack:outage` Case 5 (D-ID-TD-13)

`deploy/local/scripts/s1-outage.ts` gains **Case 5**, after the four existing cases (unchanged):
1. Stop `org-gateway`.
2. **(a)** With `e-plane-gateway` running: an agent submits one item and reads it back.
3. **(b)** Restart `e-plane-gateway`, S1 still stopped: it becomes healthy; the submission and read again.
4. Start `org-gateway`; wait until healthy.

Its agents and credentials come from the store-owner seeding helpers. Class 1: a case added, the existing
cases and checks unchanged. It runs in CI's S1-stopped demonstration.

*Pointer note (Code Generation, CG-TD-E2 A, RV127)*: no store-owner seeding helper exists in
`deploy/local/scripts/` (the seed helpers are test harness, and a credential needs the agent signing key). Case 5
seeds as Case 4 does: `trace:read` granted to H and registered as the agent's standing through E's S2 before S1
stops, and the agent bootstrapped at E's S3 after.

## 11. Backup and Restore (D-ID-TD-14)

- **U5's backup e2e** (`e2e/agent-registration.test.ts`): the `stop`, `rm -f` and `up -d --wait` lists gain
  `e-plane-gateway`, every assertion unchanged (class 1). The exact lines are confirmed at Code Generation.
- **NP-AR-09 (1)'s round trip** (`pnpm db:test`): the seed gains trace identities, items and one settings
  row. The comparison after restore gains them. **S5's role's privilege test is re-run against the
  restored database**, so a dump that loses `0007`'s grants fails.
- `e-backup` dumps the whole `soorma_env` database (`compose.yaml`:411 to :420), so U4's tables need no change
  to the backup service (NFR-TD-09).

## 12. Operations Notes (D-ID-TD-15)

`services/plane-gateway/README.md` `## Operations`:

| Topic | Note |
|---|---|
| **The limits** | 64 requests in flight, a 1 s wait; the byte budget equal to the body bound (16,777,216 bytes, from `bounds.json`); 4 read permits; the 10 s deadline; `Retry-After: 5` (NFR-TD-01 to 05) |
| **The store down** | Submissions and reads `unavailable` (503, `Retry-After: 5`), nothing recorded (BR-TD-19, 29) |
| **S1 stopped** | No effect (Case 5) |
| **One S5 per environment** | M2 runs exactly one; the budgets are per instance |
| **Agent verify-key rotation** | **In step with S4's**: add the new verify half to both S4's and S5's `agentVerify` when S3 adds the signing key; remove the old one from both only after S3's "wait at least 15 minutes" |
| **Seal-ring rotation** (two phases) | As S4's, **restarting S4 and S5 together at each phase**: (1) add the new key to `sealKeys.keys`, restart both; (2) make it `current`, restart both; (3) wait at least 24 hours, remove the old key, restart both. S5 only verifies, so phase 2 changes nothing S5 does |
| **Upgrading a local stack to U4** | A store initialised before U4 has no `soorma_env_plane`, so `0007` fails on its first grant. Re-create it once: `pnpm stack:down -v`, `pnpm stack:init`, `pnpm stack:up`. CI always starts fresh |

A docs test (`deploy/test/plane-gateway-docs.test.ts`, as S4's) checks the values, both rotations' "in step"
and "both" wording, and the upgrade note against the code.

## 13. Monitoring (D-ID-TD-16)

S5's events join `deploy/monitoring/`:
- `spans.refused` at 20 in 5 minutes, by code;
- `traces.read_denied` at 20 in 5 minutes;
- `spans.accepted` carries no rule;
- the shared `store.unavailable` and `throttle.refused` rules are unchanged, and `throttle.refused` gains
  the codes `bytes` and `reads` (NFR-TD-17).

The monitoring tests gain S5's items (class 1), in `deploy/test/plane-gateway-monitoring.test.ts` as S4's.
Nothing evaluates them in M2 (SECURITY-14, carried).

*Pointer note (Code Generation, CG-TD-E10 A, RV128)*: the `traces.read_denied` rule is grouped by code,
as `spans.refused` and S4's burst rules are.

*Pointer note (Code Generation, CG-TD-E11 A, RV129)*: both rules are `warning`, with the IDs
`spans-refused-burst` and `traces-read-denied-burst`.

*Pointer note (Code Generation, CG-TD-E12 B, RV129)*: `spans.dropped` carries no rule. S4's
`envelope-refused-burst` counts S5's `envelope.refused` too; its description names S5's submissions and reads,
and the rule is otherwise unchanged.

## 14. The Compose-Model Rules (D-ID-TD-17)

**`deploy/test/compose-model.test.ts`**, rendered with every profile; **list items only, class 1**:

| Change | Class |
|---|---|
| The service list gains `plane-gateway` per environment | 1 |
| The `{env}-secrets-init` list gains `{env}-plane-gateway-tls`, `{env}-db-plane-password` | 1 |
| `env.sh`'s copy directories gain `plane-gateway` | 1 |
| The variable allowlist gains `{env}-plane-gateway` (`SOORMA_ENVIRONMENT`, `SOORMA_HEALTH_PORT`, `SOORMA_PROJECT`) | 1 |
| "Each environment service names its own environment and project" gains `plane-gateway` | 1 |
| The `{env}` network's members gain `{env}-plane-gateway` | 1 |
| The published list gains `e-plane-gateway 127.0.0.1:8448->8443` and `e2-plane-gateway 127.0.0.1:8449->8443` | 1 |

If any assertion would need more than an item added, Code Generation stops. **An existing S4 assertion that
the seal or verify keys are copied only into `event-ingest/`** (`deploy/test/event-ingest.test.ts`:106 to :117, M1 U7 §14)
is an exception to that: TD-ID-Q2 A and Q3 A change what it asserts, to "only into `event-ingest/` and
`plane-gateway/`". It is a recorded change, class 2, reported in the completion message with its diff.

**U4's own assertions**, in a new `deploy/test/plane-gateway.test.ts`, with every profile:
- each environment has exactly one service whose role is `plane-gateway`, with no `deploy.replicas` and no
  `scale` above 1;
- each S5's `mem_limit` is 768m;
- `{env}-seal-key-*` and `{env}-agent-verify-key-*` only in their environment's `event-ingest/` and
  `plane-gateway/`;
- no agent signing key, human ring, caller key, log-pseudonym key, or another role's password in
  `plane-gateway/`;
- S5 on its `{env}` network only, never `org-internal-*`;
- S5's variables only from its allowlist.

`stack:init`'s tests gain the plane password and the TLS issuance (`deploy/test/stack-init-plane.test.ts`, as
`stack-init-ingest.test.ts`).

## 15. CI (D-ID-TD-18 to 20)

**One serial image job** (TD-ID-Q4 A). Parallel legs were revisited and are **deferred again**:
- The numbers: the four images take about 1 min 40 s of a job of about 7 min (run 51277711816, U3's code
  PR: 7 min 20 s in all; run 51191281364: 6 min 51 s). S5 adds about 20 s *(mine, from S4's 18 s build and
  its checks)*.
- Both of `ci-image-job`'s reasons hold (`aidlc-docs/tooling/ci-image-job/inception/requirements/requirements.md`:52
  to :59).
- **Revisit when building and checking the images exceeds half the image job's time.**
- `component-dependency.md` §2 read #26's "revisit" as "gains". This design does not follow that sentence,
  for these reasons.

| Job | Steps added or changed |
|---|---|
| Build, check, and test | S5's tests; `packages/trace`'s tests; the config tests of §6.1; the role and privilege tests of §5; `deploy/test/plane-gateway*.test.ts` and `stack-init-plane.test.ts`; the verify-only import check (§4) (class 2) |
| Images, image secret scans, stack smoke test, and the S1-stopped demonstration | **Build S5's image**; its secret scan with `image-packages --forbid @soorma/org-identity,@soorma/identity-resolution,@soorma/agent-identity,@soorma/abuse-bound`; **S5 ships no migrations**, as S3's and S4's checks; the `JSON.rawJSON` self-check in S5's image if D-ID-TD-22 applies; the smoke test's S5 section; Case 5 (class 2) |
| The same job, **DO-3** (D-ID-TD-19) | **S3's** `--forbid` gains `@soorma/trace,@soorma/memory,@soorma/eval` (`ci.yml`:231). **S4's** `--forbid` gains the same three (`ci.yml`:250) (one argument each) |
| E2E (`test:e2e` on a fresh stack) | U4's journey file |

**DO-3, widened (TD-ID-Q5 A)**: AD-A4 A scoped DO-3 to S3's list, because S3 serves no M2 operation. **S4
serves none either** (`services.md` §1, "Unchanged"), and AD-A4 did not consider it. The same reason now
applies to S4. Without it, a later unit could pull `trace` into S4 through a shared package and no check
would fail. DO-3 is made at U4's Code Generation (DO-3's trigger: the first unit that adds a plane package).

**The local gate** (D-ID-TD-20; the human's rule): at Code Generation, the pre-commit gate builds the S1
image whenever a group reaches S1's dependencies, and S5's image whenever a group reaches S5's closure.
Completion comes only with green PR checks.

## 16. Seams and Carried Items (D-ID-TD-21)

| Item | Now | Later |
|---|---|---|
| **P-16, Eval's internal read** | `traceFactsForEval` takes its caller's store handle. U4 grants no role for that path | The unit that holds the path grants its role exactly that access (AD-Q3 A; `unit-of-work-dependency.md`:95 to :96) |
| **P-17, the control face** | S2's role gets nothing on the trace tables | U5's migration grants S2 the settings write and the human's read (`unit-of-work-dependency.md`:89) |
| **Memory and Eval on S5** | The 64 permits are S5-wide; the byte budget and read permits are per operation; one role | U7 and U9 grant S5's role on their tables and set their own operations' budgets, without changing U4's values (NFR-TD seam) |
| **P-18, carried to the first hosted deployment** | M2 runs one S5 per environment, with budgets per instance; no replication or hosted backups; no quotas | More than one S5 per environment, with the budgets made shared; replication and hosted backups (NFR-TD-09); volume quotas at the hosted edge (OBS §9 *Volume*, CF-23) |
| **TD-ID-Q2 D, carried to the first hosted deployment** | S5 holds the seal ring and verifies only (§4); **residual risk: a compromised S5 could forge seals** | The seal key in S4 only; S5 asks S4 to verify a forwarded seal over a signed internal call. The seam: S5 verifies through one function taking the inbound envelope and its seal. In M2 that function uses the ring; at hosting it calls S4. Nothing else in S5 changes |

## 17. What U4 Settles for the Shared Rules

*(moved, RV109-Q2 A)* U4's extensions to M1's shared rules are in M2's [shared-infrastructure.md](../../shared-infrastructure.md) (`construction/shared-infrastructure.md`): the seal ring's second holder and its residual risk (§1), P9's S4/S5 sharing exception (§2), and S5's ports, memory limit, role, image and CI rules (§3). Later units extend that file (§4).

## 18. Obligations Discharged

| From | Obligation | Where |
|---|---|---|
| TD-Q7 A | S5's image and `--forbid` list; `e-plane-gateway`, `e2-plane-gateway`; E's store role for S5; the CI image leg and the parallel legs; DO-3 | §1, §2, §5, §15 |
| NFR-TD-04 | S5's memory limit | §8 |
| NFR-TD-08, 09 | `synchronous_commit` checked at start-up; the backup covers U4's tables | D-ID-TD-22; §11 |
| M2-TECH-05 | The trace tables reachable only by S5's role | §5 |
| DO-3 | S3's list, **and S4's** (TD-ID-Q5 A) | §15; marked at Code Generation, where it is made |
| BR-TD-32 | S5's throttle values in the README and the docs test | §12 |

## 19. Build-Time Questions Found While Writing (classified before resolving)

| ID | Question | Class | Resolution |
|---|---|---|---|
| TD-ID-B1 | Which build image does S5 pin? P-06 named `node:26.13.0`; S4's Dockerfile pins `node:26.15.0` today (`services/event-ingest/Dockerfile`:18) | **Technology** | S4's stages as pinned in its Dockerfile today, kept in step by `base-image-pin.test.ts` (§2). The pin, not P-06's text, is the source |
| TD-ID-B2 | Does S5 check `synchronous_commit` at start-up? | **Technology**: M1's pattern (S4 checks it before it listens) | Yes (D-ID-TD-22), because NFR-TD-08's durability depends on it |
| TD-ID-B3 | S4's existing test asserting the seal and verify keys go only into `event-ingest/` | **Technology**: a test whose assertion TD-ID-Q2 A and Q3 A change | A recorded class-2 change to that assertion (§14), reported with its diff at Code Generation |
| TD-ID-B4 | Does smoke exercise a forwarded `readTraces`? | **Technology** | No, as M1's smoke test has no forwarded publish; covered by U4's contract-runtime test (§9) |

None changes a property a PRD states, and none is contract-backed.

## 20. Security Compliance at Infrastructure Design (security-baseline, `local-only`)

*(hosted)* clauses are **N/A for the milestone, carried**, by reference to `aidlc-state.md`, *Carried Security
Obligations*.

| Rule | Status | Basis |
|---|---|---|
| SECURITY-01 | Compliant in transit; at rest N/A for the milestone, carried | TLS 1.3 at S5's edge; `verify-full` and `hostssl` to the store (D-ID-TD-03; §5) |
| SECURITY-02 | N/A | No load balancer or gateway intermediary; S5's own edge on loopback |
| SECURITY-03 | Compliant; centralized log service N/A for the milestone, carried | JSON to stdout; no human field and no pseudonym key (D-ID-TD-11); content never logged, checked by the smoke log scan (§9) |
| SECURITY-04 | N/A | No HTML |
| SECURITY-05 | Compliant | The body bound per route; S5's schemas (NFR Requirements) |
| SECURITY-06 | Compliant | S5's own role: column-level reads, `INSERT` only, **no `UPDATE` or `DELETE`** (§5); its own secrets subdirectory; verify halves and the seal ring only, never a signing key (§3) |
| SECURITY-07 | Compliant; private subnets and endpoints N/A for the milestone, carried | Loopback edges; `{env}` network only (§7) |
| SECURITY-08 | Compliant | Every check at S5; deny by default unchanged |
| SECURITY-09 | Compliant | Hardened container; no default credential; generic Problems |
| SECURITY-10 | Compliant; SBOM N/A for the milestone, carried | Images pinned by digest; secret scan and `image-packages` on S5; DO-3 over S3 and S4 (§15) |
| SECURITY-11 | Compliant | The limits and the memory limit with a measured stop (§8); the seal ring's risk recorded and bounded by the verify-only test (§4) |
| SECURITY-12 | Compliant | Secrets as mounted files, never variables; one key per environment; P9's exception admits only S4 and S5 of one environment (§6.1) |
| SECURITY-13 | Compliant | Checksummed migrations; the backup round trip re-runs S5's privilege test (§11) |
| SECURITY-14 | Monitoring compliant (rules as files, §13); alerting, log integrity, retention N/A for the milestone, carried | — |
| SECURITY-15 | Compliant | Start-up refuses without `synchronous_commit = on` (D-ID-TD-22); fail closed; a memory limit with a measured peak |

**Security findings**: none blocking. **Recorded risk**: a compromised S5 could forge seals (§4), accepted
for M2 by TD-ID-Q2 A, with D carried to hosting.

## 21. Invariant Compliance at Infrastructure Design (soorma-platform-invariants)

| Invariant | Status |
|---|---|
| I1 Isolation | Compliant: one S5, store, seal ring and verify ring per environment; P9 refuses either key in another environment's part (§6.1); no network spans two environments |
| I2 Perimeter enforcement | Compliant: S5 on its own edge; no internal path bypasses it |
| I3 Portable credential | Compliant: nothing reads a network position for identity |
| I4 Attribution recoverable | Compliant: the records in E's store; S5 `INSERT` only; the backup round trip (§11) |
| I5 Monotonic authority | Compliant: no infrastructure path evaluates authority |
| I6 Two faces | Compliant: S5 is the data face only, with its own port and limits; settings writes stay on S2 (P-17) |
| I7 Contract compatibility | Compliant: the contract is unchanged by this stage; the seal format unchanged (TD-ID-Q2 C not chosen) |
| I8 Packaging rule | Compliant: no commercial capability; no quota in core (P-18) |
| I9 Mechanism, not instance | Compliant: no tenant name in any file |
| I10 Runtime-later | Compliant: one S5 per environment is a deployment fact, never an identity input |
| I11 No technology selection | N/A: Construction selects technology by design |

**Invariant findings**: none.
