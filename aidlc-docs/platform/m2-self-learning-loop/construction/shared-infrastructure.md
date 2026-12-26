# Shared Infrastructure: soorma-core M2 Local Stack

**Base rules**: M1's [shared-infrastructure.md](../../m1-walking-skeleton/construction/shared-infrastructure.md)
(`aidlc-docs/platform/m1-walking-skeleton/construction/shared-infrastructure.md`). Every rule there applies in
M2 and is **not copied here**. This file records only what M2 adds to those rules, or amends in them, each with
its reason and its source.
**Established by**: U4 `trace-data` Infrastructure Design (approved 2026-12-25, RV109-Q1 A), created under
RV109-Q2 A from that design's §17. See `construction/trace-data/infrastructure-design/`.
**Applies to**: every later M2 unit that changes the local stack (M2-NFR-11).

---

## 1. Amendment: The Seal Ring Has a Second Holder (TD-ID-Q2 A)

| Item | Rule |
|---|---|
| **M1's rule amended** | M1 mounts each environment's seal ring only into S4, "copied nowhere else" (M1 U7 D-ID-ET-05, 06; M1's *Secrets* row). **From U4, S4 and S5 of one environment hold it**, and nothing else does |
| **Reason** | `readTraces` on S5 is envelope-bearing, and check step 7 verifies a forwarded envelope's seal ("The platform verifies the seal", `contract/conventions/envelope.md`:57 to :58). The seal is HMAC-SHA-256 (`packages/envelope/src/seal.ts`:8 to :10), so verifying needs the key |
| **Bound** | **S5 verifies and never seals**, asserted by an import check in S5's tests. S4 and S5 rotate the ring together: each of its two phases restarts both (U4 `infrastructure-design.md` §4, §12) |
| **Residual risk, accepted for M2** | **A compromised S5 could forge seals**, because it holds the key that makes them |
| **Carried to the first hosted deployment** | **TD-ID-Q2 D**: keep the seal key in S4 only; S5 asks S4 to verify a forwarded seal over a signed internal call. The seam: S5 verifies through one function taking the inbound envelope and its seal, which uses the ring in M2 and can call S4 at hosting |

*Pointer note on **Bound** (U4 Code Generation, CG-TD-D1 A, RV122)*: the bound is proven on S5's own code: its
sources never import `@soorma/envelope`, never call `seal(` or `createSealer`, and never read the admitted seal.
P3's `admit` seals the stamped envelope at step 10 inside S5, which discards it. That seal-on-admit is carried with
TD-ID-Q2 D to hosting, and the ring S5 hands to `admit` is where verification can call S4 then (U4 Infra §4).

## 2. Amendment: P9's No-Shared-Secret Check, One Narrow Exception (TD-ID-Q3 A)

| Item | Rule |
|---|---|
| **M1's rule** | Each environment's secret names are owned by one deployable's part, and a name in two parts is refused (M1's *Configuration* row; M1 U7 D-ID-ET-19; `packages/config/src/tenancy.ts`:413 to :469) |
| **The exception** | Within **one environment**, the **agent verify halves** and the **seal ring** may be named by **S4's (`eventIngest`) and S5's (`planeGateway`) parts, and by no other** |
| **Unchanged** | Each is still refused in another environment's part, in S2's or S3's part, and at the organization level. S5's TLS and database password are shared with no part |
| **Tests** | A config test per case, accepted and refused (U4 `infrastructure-design.md` §6.1) |

## 3. Extensions: S5 `plane-gateway` (U4)

| Area | Extension |
|---|---|
| **Runtime** | `{env}-plane-gateway`, **exactly one per environment**, asserted (no `deploy.replicas`, no `scale`): its byte budget and permits are per instance |
| **Networks** | S5 joins `{env}` only, never `org-internal-{env}`. Edges **`127.0.0.1:8448` (E's S5)** and **`8449` (E2's S5)**. **Later deployables take `8450` upward** |
| **Hardening** | **`mem_limit: 768m`**, from an estimate of about 565 MiB, to be measured at U4's Code Generation. A peak above 691 MiB (90 %) stops for the user; the limit is never raised (M1's *Hardening* rule) |
| **Secrets** | `plane-gateway/` holds exactly `{env}-plane-gateway-tls`, `stack-ca-cert`, `{env}-db-plane-password`, `{env}-agent-verify-key-1`, `{env}-seal-key-1` (§1). No log-pseudonym key (TD-ID-Q6 A), as S4 |
| **Configuration** | Each environment's part gains `planeGateway` (edge, health, database as `soorma_env_plane`, `keys.agentVerify`); no bound, budget, deadline or time value in it |
| **Stores** | **S5's role `soorma_env_plane`**, created in `env-roles.sql` with M1's attributes; `0007` grants it the trace tables and `0006`'s reads, `0008` grants nothing; **no `UPDATE` or `DELETE`**. Later plane grants to S5 are added to this one role (Memory at U7, Eval at U9) |
| **Images** | S5's image uses S4's two stages as pinned in S4's Dockerfile, ships no migrations, and forbids S4's four packages (`@soorma/org-identity`, `@soorma/identity-resolution`, `@soorma/agent-identity`, `@soorma/abuse-bound`) |
| **CI** | **S3 and S4 each forbid `@soorma/trace,@soorma/memory,@soorma/eval`** (DO-3, widened by TD-ID-Q5 A). **One serial image job**; parallel legs revisited when building and checking the images exceeds half the job's time (TD-ID-Q4 A) |
| **Start-up** | S5 refuses to start unless its session reports `synchronous_commit = on`, as S4 |
| **Carried to the first hosted deployment** | More than one S5 per environment, with the budgets made shared; replication and hosted backups; volume quotas at the hosted edge; TD-ID-Q2 D (§1) |

## 4. Later Units Extend This File

Each later M2 unit whose Infrastructure Design, or whose Code Generation where that stage is skipped, adds to
or changes the local stack records it here:
- a new section, or rows added to §3, citing its own design's section;
- an amendment to an M1 rule as a numbered section like §1 and §2: the rule, the reason, the bound, the
  residual risk if any, and what is carried;
- nothing in M1's file is edited, and no rule here is removed without a recorded decision.

Expected next (`unit-of-work-dependency.md`): U5 adds S2's grants on the trace tables; U7 and U9 add S5's grants
on Memory's and Eval's tables and their operations' budgets on S5.
