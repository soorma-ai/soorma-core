# Deployment Architecture: U5 `trace-control`

**Unit**: U5 `trace-control` (for #65). The local Compose stack (M2-NFR-11) after U5.
**Decisions**: [infrastructure-design.md](infrastructure-design.md) (D-ID-TC-01 to 13).

U5 adds **no service, port or network**. The stack's shape is U4's
(`../../trace-data/infrastructure-design/deployment-architecture.md`); what changes is inside S2 and E's store.

---

## What Changes Inside the Stack (environment E; E2 is the same)

```text
 127.0.0.1:8442                           127.0.0.1:8448
       |                                        |
+-------------------------+          +-------------------------+
| e-control-gateway (S2)  |          | e-plane-gateway (S5)    |
| + setTraceSettings      |          |   submitSpans           |
| + readTraceSettings     |          |   readTraces (agent)    |
| + readTraces (human)    |          |   unchanged by U5       |
| + packages/trace        |          |                         |
| mem_limit 256m          |          | mem_limit 768m          |
+-------------------------+          +-------------------------+
   | soorma_env_app                     | soorma_env_plane
   |                                    |
   +----------------+-------------------+
                    |      network e
              +---------------------------------+
              | e-db (soorma_env)               |
              | trace_settings  + changed       |
              | trace_items                     |
              | trace_identities                |
              | + trace_pins (no role granted)  |
              +---------------------------------+
```

*Text alternative*:
- E's S2 (`e-control-gateway`, edge `127.0.0.1:8442`) gains three operations and carries `packages/trace`. Its
  memory limit stays 256m.
- E's S5 (`e-plane-gateway`, edge `127.0.0.1:8448`) is unchanged by U5.
- Both reach E's store `e-db` over network `e`: S2 as `soorma_env_app`, S5 as `soorma_env_plane`. They never call
  each other.
- In E's store, `trace_settings` gains the column `changed`, and the new table `trace_pins` is granted to no role.

## Who May Do What on the Trace Tables After U5

| Table | `soorma_env_app` (S2) | `soorma_env_plane` (S5) |
|---|---|---|
| `trace_settings` | `SELECT, INSERT` (new) | `SELECT` (U4) |
| `trace_items` | `SELECT` (new) | `SELECT, INSERT` (U4) |
| `trace_identities` | nothing | `SELECT, INSERT` (U4) |
| `trace_pins` | nothing | nothing |

No role has `UPDATE`, `DELETE` or `TRUNCATE` on any trace table. The migrator owns every table.

## Start-Up and Migration Order

Unchanged from M1 and U4: `{env}-secrets-init`, then `{env}-db`, then `{env}-migrate` (S2's image, applying `0001`
to `0009`), then the services. `0009` applies in one transaction; a stack initialised before U5 takes it at the
next `pnpm stack:up` with nothing re-created, since U5 adds no role.

## S2's Request Paths After U5

| Path | Limits | Store calls |
|---|---|---|
| `setTraceSettings` | S2's 64 request permits (1 s); the 5 s write deadline | One transaction: advisory lock on E, latest row, attribution record, row, view |
| `readTraceSettings` | S2's 64 request permits | One transaction: the view, one attribution record |
| `readTraces` (human) | S2's 64 request permits, then 4 read permits (1 s) | One transaction: `readItems`' keyset query and items, one attribution record *Pointer note (Code Generation, CG-TC-F1 A; RV159, 2026-12-28T08:59:11Z): S2 runs **1** read permit (`TRACE_READ_PERMITS`), not 4: with 4, G4.8 measured 256.0 MiB, above 230.4 MiB (CG-TC-F1). The wording here is kept as approved; the 1 s wait and 503 stand; see U5 `infrastructure-design.md` §7* |

Each overload or deadline is `unavailable` (503, `Retry-After: 5`), nothing written (NFR-TC-15).
