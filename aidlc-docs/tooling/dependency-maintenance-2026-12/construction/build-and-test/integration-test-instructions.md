# Integration Test Instructions

## Purpose

The four services (S1 org-gateway, S2 control-gateway, S3 data-gateway, S4 event-ingest) run
together on the local stack, on the new framework (NestJS 12.6.3, fastify 5.12.8) and the new base
images (Node 26.15.0). The stack's own checks are the integration tests.

## Scenarios

1. **The image checks** (ci.yml's image job): each image's secret scan and installed packages
   (`node tools/checks/run.ts secrets image-packages` with ci.yml's `--expect` or `--forbid` list);
   S3's and S4's no-migrations checks; S4's `JSON.rawJSON` self-check in its image, and its
   refusal once `JSON.rawJSON` is removed
2. **The smoke test**: `pnpm stack:smoke` on a fresh stack (TLS, hardening, each service's own
   secrets, the cross-environment refusals, a publish and its delivery)
3. **The outage demonstration**: `pnpm stack:outage` on a fresh stack (the environments working
   while the organization level is stopped)

## Run

```sh
pnpm stack:init                              # once per clone; never overwrites a secret
pnpm stack:down -v && pnpm stack:up          # a fresh stack
pnpm stack:smoke
pnpm stack:down -v && pnpm stack:up          # fresh again
pnpm stack:outage
pnpm stack:down -v
```

Run `pnpm stack:up` once per fresh stack. Running it again on a live stack re-runs the secrets
copiers, which empty their volume first, and a running store then sees an empty secrets mount
(inference from `deploy/local/secrets-init/org.sh` L27 and the subpath mounts; requirements.md,
*Follow-ups* 6).

## Expected

Every command exits 0. Logs: `docker compose -f deploy/local/compose.yaml logs --no-color`.
