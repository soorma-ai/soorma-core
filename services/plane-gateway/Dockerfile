# SPDX-License-Identifier: FSL-1.1-ALv2
#
# S5 plane-gateway (U4 Infrastructure Design; D-ID-TD-22). Build from the
# repository root:
#   docker build -f services/plane-gateway/Dockerfile -t soorma/plane-gateway .
#
# - Both images pinned by digest, the same as S1's to S4's
#   (deploy/test/base-image-pin.test.ts). S5's JSON.rawJSON self-check runs at
#   every start, so S5 refuses to start on a runtime without it
# - Explicit COPY paths only, for exactly S5's production closure;
#   .dockerignore keeps out everything else, deploy/local/.secrets/ above all
# - The shared reason module's project (contract/tsconfig.span.json and
#   contract/span/, CG-TD-B1 A) is copied, so tsc -b builds
#   @soorma/contract/span-contract first; the span contract's v1 files and
#   all five OpenAPI documents are copied, which packages/trace reads at start
# - pnpm deploy --prod: the service and its production dependencies only.
#   The image holds no @soorma/org-identity, @soorma/identity-resolution,
#   @soorma/agent-identity, or @soorma/abuse-bound
# - No migrations: env-store's migrations/ is never copied, so none can ship.
#   {env}-migrate (S2's image) applies 0007

FROM node:26.15.1@sha256:92161bd46fb90ae229ff170d73c37f231bb152f52d2264b72b8ac5d00c760f21 AS build
WORKDIR /src
RUN npm install --global --ignore-scripts pnpm@12.18.0
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.base.json tsconfig.build.json ./
COPY tools/package.json tools/package.json
COPY deploy/package.json deploy/package.json
COPY contract/package.json contract/tsconfig.json contract/tsconfig.build.json contract/tsconfig.span.json contract/LICENSE contract/
COPY seams/LICENSE seams/LICENSE
COPY seams/policy-decision/package.json seams/policy-decision/tsconfig.json seams/policy-decision/tsconfig.build.json seams/policy-decision/
COPY packages/jcs/package.json packages/jcs/tsconfig.json packages/jcs/tsconfig.build.json packages/jcs/
COPY packages/service-kit/package.json packages/service-kit/tsconfig.json packages/service-kit/tsconfig.build.json packages/service-kit/
COPY packages/env-store/package.json packages/env-store/tsconfig.json packages/env-store/tsconfig.build.json packages/env-store/
COPY packages/registry/package.json packages/registry/tsconfig.json packages/registry/tsconfig.build.json packages/registry/
COPY packages/credentials/package.json packages/credentials/tsconfig.json packages/credentials/tsconfig.build.json packages/credentials/
COPY packages/attribution/package.json packages/attribution/tsconfig.json packages/attribution/tsconfig.build.json packages/attribution/
COPY packages/envelope/package.json packages/envelope/tsconfig.json packages/envelope/tsconfig.build.json packages/envelope/
COPY packages/authority/package.json packages/authority/tsconfig.json packages/authority/tsconfig.build.json packages/authority/
COPY packages/policy-decision/package.json packages/policy-decision/tsconfig.json packages/policy-decision/tsconfig.build.json packages/policy-decision/
COPY packages/config/package.json packages/config/tsconfig.json packages/config/tsconfig.build.json packages/config/
COPY packages/perimeter/package.json packages/perimeter/tsconfig.json packages/perimeter/tsconfig.build.json packages/perimeter/
COPY packages/trace/package.json packages/trace/tsconfig.json packages/trace/tsconfig.build.json packages/trace/
COPY services/plane-gateway/package.json services/plane-gateway/tsconfig.json services/plane-gateway/tsconfig.build.json services/plane-gateway/
RUN pnpm install --frozen-lockfile
COPY contract/generated/ contract/generated/
COPY contract/span/ contract/span/
COPY contract/span-contract/v1/bounds.json contract/span-contract/v1/span-item.schema.json contract/span-contract/v1/structure.json contract/span-contract/v1/
COPY contract/conventions/components.openapi.yaml contract/conventions/
COPY contract/org-gateway.openapi.yaml contract/control-gateway.openapi.yaml contract/data-gateway.openapi.yaml contract/event-ingest.openapi.yaml contract/plane-gateway.openapi.yaml contract/
COPY contract/envelope.schema.json contract/delivery.schema.json contract/
COPY seams/policy-decision/src/ seams/policy-decision/src/
COPY packages/jcs/src/ packages/jcs/src/
COPY packages/service-kit/src/ packages/service-kit/src/
COPY packages/env-store/src/ packages/env-store/src/
COPY packages/registry/src/ packages/registry/src/
COPY packages/credentials/src/ packages/credentials/src/
COPY packages/attribution/src/ packages/attribution/src/
COPY packages/envelope/src/ packages/envelope/src/
COPY packages/authority/src/ packages/authority/src/
COPY packages/policy-decision/src/ packages/policy-decision/src/
COPY packages/config/src/ packages/config/src/
COPY packages/config/schema/ packages/config/schema/
COPY packages/perimeter/src/ packages/perimeter/src/
COPY packages/trace/src/ packages/trace/src/
COPY services/plane-gateway/src/ services/plane-gateway/src/
RUN pnpm exec tsc -b services/plane-gateway/tsconfig.build.json \
 && pnpm --filter @soorma/plane-gateway deploy --prod --legacy /out

FROM gcr.io/distroless/nodejs26-debian13:nonroot@sha256:98f3e55809fbef854a14bbcfc7a83e70906ff818643b60ff1c997a1c9ff49ac9
WORKDIR /app
COPY --from=build /out/ /app/
ENV NODE_ENV=production \
    SOORMA_CONFIG=/etc/soorma/tenancy.yaml
USER nonroot
EXPOSE 8443
CMD ["dist/main.js"]
