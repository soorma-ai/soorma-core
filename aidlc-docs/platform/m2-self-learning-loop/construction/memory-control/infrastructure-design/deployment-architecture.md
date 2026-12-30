# Deployment Architecture: U6 `memory-control`

**Unit**: U6 `memory-control` (for #66). The local Compose stack (M2-NFR-11) after U6.
**Decisions**: [infrastructure-design.md](infrastructure-design.md) (D-ID-MC-01 to 12).

U6 adds **no service, port or network**. The stack's shape is U4's and U5's
(`../../trace-control/infrastructure-design/deployment-architecture.md`); what changes is inside S2 and E's store.

---

## What Changes Inside the Stack (environment E; E2 is the same)

```text
 127.0.0.1:8442                             127.0.0.1:8448
       |                                          |
+------------------------------+       +-------------------------+
| e-control-gateway (S2)       |       | e-plane-gateway (S5)    |
|   U5's trace operations      |       |   submitSpans           |
| + 8 domain, review and       |       |   readTraces (agent)    |
|   approval operations        |       |   unchanged by U6       |
| + release-pending sweep      |       |                         |
| + packages/memory            |       |                         |
| + seams/promotion-approval   |       |                         |
| mem_limit 256m               |       | mem_limit 768m          |
+------------------------------+       +-------------------------+
   | soorma_env_app                       | soorma_env_plane
   |                                      |
   +-----------------+--------------------+
                     |      network e
              +-------------------------------------+
              | e-db (soorma_env)                   |
              |   trace_items, trace_settings,      |
              |   trace_identities                  |
              |   trace_pins  + S2: SELECT,         |
              |                 UPDATE (released_at)|
              | + knowledge_domains                 |
              | + memory_records                    |
              | + memory_citations                  |
              | + memory_candidacies                |
              | + approval_records                  |
              +-------------------------------------+
```

*Text alternative*:
- E's S2 (`e-control-gateway`, edge `127.0.0.1:8442`) gains U6's eight operations and the release-pending sweep, and
  carries `packages/memory` and `seams/promotion-approval`. Its memory limit stays 256m.
- E's S5 (`e-plane-gateway`, edge `127.0.0.1:8448`) is unchanged by U6.
- Both reach E's store `e-db` over network `e`: S2 as `soorma_env_app`, S5 as `soorma_env_plane`. They never call
  each other.
- E's store gains five tables. S2 gains `SELECT` and `UPDATE (released_at)` on `trace_pins`.

## Who May Do What on U6's Tables and the Pin Table After U6

| Table | `soorma_env_app` (S2) | `soorma_env_plane` (S5) |
|---|---|---|
| `knowledge_domains` | `SELECT, INSERT` (new) | nothing (U7's Infrastructure Design) |
| `memory_records` | `SELECT`, `UPDATE` of the settling columns (new) | nothing (U7's) |
| `memory_citations` | `SELECT` (new) | nothing (U7's) |
| `memory_candidacies` | `SELECT`, `UPDATE` of the settling columns (new) | nothing (U7's) |
| `approval_records` | `SELECT, INSERT` (new) | nothing (U7's) |
| `trace_pins` | `SELECT`, `UPDATE (released_at)` (new) | nothing (U7's, for `pin`) |

No role has `DELETE` or `TRUNCATE` on any of these tables, and none has `UPDATE` on `knowledge_domains` or
`approval_records`. The migrator owns every table. The columns are listed in `infrastructure-design.md` §4.

## Start-Up, Migration and Shutdown Order

Unchanged from M1, U4 and U5: `{env}-secrets-init`, then `{env}-db`, then `{env}-migrate` (S2's image, applying `0001`
to `0010`), then the services. `0010` applies in one transaction; a stack initialised before U6 takes it at the next
`pnpm stack:up` with nothing re-created, since U6 adds no role.

Inside S2: the start-up checks (`synchronous_commit = on` among them), then the edge and health listeners, then the
sweep's first pass. At shutdown, the sweep's timer is cleared and any running pass is awaited before the store pool
closes.

## S2's Request Paths After U6

| Path | Limits | Store calls |
|---|---|---|
| `registerDomain`, domain reads | S2's 64 request permits (1 s) | One transaction: the attribution record and the row, or the read |
| Candidate list, history | S2's 64 request permits; `limit` 1 to 512, 4 MiB pages | One transaction: a keyset page, one attribution record |
| Review | S2's 64 request permits, then **the one trace-read permit shared with `readTraces`** (1 s) | One transaction: the candidacy, the record, its citations, the proposal's attribution record, `renderSpans` up to 4 MiB, one attribution record |
| Approve, reject | S2's 64 request permits; the act's **5 s** deadline, the seam's **1000 ms** inside it | One transaction: row locks on the candidacy and the record, authority, grant provenance, the seam, the writes, the release under a savepoint, one attribution record |
| The sweep (no request) | At most 64 per pass, every 60 s | One transaction per candidacy: `release`, then `release_pending` false |

Each overload or deadline is `unavailable` (503, `Retry-After: 5`), nothing written (NFR-MC-18).
