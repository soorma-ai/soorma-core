# Build Instructions

The build is unchanged by this initiative; it follows the README's *Getting started*. What
changed are the versions it builds with.

## Prerequisites

- **Node 26.13.0** (`.node-version`) and **pnpm 12.18.0** (`packageManager`), without Corepack.
  The service images build and run on Node 26.15.0 (`node:26.15.0` and distroless
  `nodejs26-debian13`, both pinned by digest); the developer toolchain stays on 26.13.0 until its
  own change (requirements.md, *Follow-ups* 7)
- **Docker Engine 26 or later** and **Docker Compose 2.26.0 or later**, for the test database, the
  image builds and the local stack
- The OpenSSL CLI, for the local stack's certificates
- Network access to the npm registry, Docker Hub and gcr.io for a first install and the image
  pulls

## Build steps

```sh
pnpm install --frozen-lockfile   # the lockfile holds one fastify, 5.12.8
pnpm run build                   # generate the contract's types, typecheck, compile
```

The four service images (S1 to S4):

```sh
docker build -f services/org-gateway/Dockerfile -t soorma/org-gateway:local .
docker build -f services/control-gateway/Dockerfile -t soorma/control-gateway:local .
docker build -f services/data-gateway/Dockerfile -t soorma/data-gateway:local .
docker build -f services/event-ingest/Dockerfile -t soorma/event-ingest:local .
```

`pnpm stack:up` also builds them (`docker compose up --build`).

## Verify

- `pnpm install --frozen-lockfile` reports the lockfile up to date and passing the supply-chain
  policies (the 7-day `minimumReleaseAge`)
- `pnpm run build` exits 0; event-ingest's typecheck passes (the TS2345 that failed #54 and #56
  came from two fastify versions in one tree)
- Each image build's FROM lines resolve `node:26.15.0@sha256:dbb2466c…` and
  `gcr.io/distroless/nodejs26-debian13:nonroot@sha256:98f3e558…`

## Troubleshooting

- **A frozen install refuses a version**: the 7-day cooldown; nothing in this initiative's lockfile
  is inside it (each publish date is in the code summary)
- **A second fastify appears in the lockfile**: a fastify or NestJS update was taken alone;
  `@nestjs/platform-fastify` pins fastify exactly, and the direct fastify must equal it
  (requirements.md, *Follow-ups* 1)
