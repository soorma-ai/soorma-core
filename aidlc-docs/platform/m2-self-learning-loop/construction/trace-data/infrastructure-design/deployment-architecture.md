# Deployment Architecture: U4 `trace-data`

**Unit**: U4 `trace-data` (for #64). The local Compose stack (M2-NFR-11) after U4.
**Decisions**: [infrastructure-design.md](infrastructure-design.md) (D-ID-TD-01 to 22).

---

## The Stack After U4 (environment E; E2 is the same, with its own ports)

```text
 host loopback only
 127.0.0.1:8441     8442          8444           8446           8448
     |                |             |              |              |
+----------+   +-----------+  +-----------+  +-----------+  +-----------+
|   org-   |   |    e-     |  |    e-     |  |    e-     |  |    e-     |
| gateway  |   |  control- |  |   data-   |  |  event-   |  |  plane-   |
|   (S1)   |   |  gateway  |  |  gateway  |  |  ingest   |  |  gateway  |
|          |   |   (S2)    |  |   (S3)    |  |   (S4)    |  |   (S5)    |
+----------+   +-----------+  +-----------+  +-----------+  +-----------+
     |          |       |           |              |              |
     |          |       +-----------+--------------+--------------+
     |          |                   |
  org-internal-e               network e
                                    |
                              +-----------+
                              |   e-db    |
                              | soorma_env|
                              +-----------+
```

*Text alternative*:
- On the host's loopback, S1 listens on 8441. E's S2, S3, S4 and S5 listen on 8442, 8444, 8446 and 8448.
  E2's S2, S3, S4 and S5 listen on 8443, 8445, 8447 and 8449.
- S1 and E's S2 share the network `org-internal-e`.
- E's S2, S3, S4 and S5 and E's store `e-db` share the network `e`.
- **S5 joins only network `e`**: it never reaches S1 or E2, and it calls no other service. S5 and S2 share
  E's store and never call each other.

## S5 in Detail

| Aspect | Value |
|---|---|
| Services | `e-plane-gateway`, `e2-plane-gateway`: **exactly one per environment, no replicas** |
| Image | `soorma/plane-gateway:local` (distroless Node 26, pinned by digest, S4's stages); ships no migrations |
| Edge | `127.0.0.1:8448` (E), `8449` (E2) to 8443; TLS 1.3; `plane-gateway.{env}.soorma.internal` |
| Health | Loopback 8080 inside the container, on no network |
| Network | `{env}` only |
| Store | `{env}-db` as `soorma_env_plane` (`verify-full`); `SELECT, INSERT` on `trace_identities` and `trace_items`, `SELECT` on `trace_settings`, `0006`'s reads, `INSERT` on `attribution_records`; no `UPDATE` or `DELETE` |
| Secrets (`/run/secrets`, the `plane-gateway/` subpath) | `{env}-plane-gateway-tls`, `stack-ca-cert`, `{env}-db-plane-password`, `{env}-agent-verify-key-1`, `{env}-seal-key-1` (verify only) |
| Variables | `SOORMA_PROJECT`, `SOORMA_ENVIRONMENT`, `SOORMA_HEALTH_PORT` |
| Configuration | `tenancy.yaml`'s `planeGateway` part; the seal ring from the environment's `sealKeys` |
| Memory | `mem_limit: 768m`; S5's measured peak recorded at Code Generation; above 691 MiB, a stop |
| Hardening | User 65532, read-only root, `tmpfs` `/tmp`, every capability dropped, `no-new-privileges` |
| Starts after | `{env}-secrets-init`, `{env}-migrate`; never after S1, S2, S3 or S4 |

## Start-Up Order (per environment)

1. `{env}-secrets-init` copies each secret into its service's subdirectory, then exits.
2. `{env}-db` starts. Its init script creates the five roles: the migrator's, S2's, S3's, S4's and S5's.
3. `{env}-migrate` runs `0001` to `0008`. `0007` creates the trace tables and grants S5's role; `0008` widens
   the attribution constraints.
4. `{env}-control-gateway`, `{env}-data-gateway`, `{env}-event-ingest` and `{env}-plane-gateway` start, in any
   order.
5. S5 checks `synchronous_commit = on` before it listens, and the `JSON.rawJSON` self-check if its parse needs
   it (D-ID-TD-22). It refuses to start on any configuration error, P9's sharing rule included.
