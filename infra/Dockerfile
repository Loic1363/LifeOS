ARG NODE_IMAGE=public.ecr.aws/docker/library/node:26.13.1-trixie-slim@sha256:e6bedef217677b276c591795e169840edd9096dbf13f29df8ef8d1856b8820bc
ARG POSTGRES_IMAGE=public.ecr.aws/docker/library/postgres:18.6-trixie@sha256:e3d24f6906d0760bf4da0dae872415391ededefad23fd471c47dc53b0ddf3c42
ARG NGINX_IMAGE=public.ecr.aws/docker/library/nginx:1.30.7-alpine@sha256:caf4e1e032a20f9c3c5e28fc7f25ffd768ad8677b4975c54193075997b3a97e3
ARG DOCKER_CLI_IMAGE=public.ecr.aws/docker/library/docker:29.10.1-cli@sha256:6e26c5a09acc481245d6b50836f1f713c609e51ebc88735c08f5aa4b3c91e15a

FROM --platform=$BUILDPLATFORM ${NODE_IMAGE} AS manifests
WORKDIR /app
COPY package.json package-lock.json tsconfig.base.json ./
COPY packages/contracts/package.json packages/contracts/
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
COPY apps/updater/package.json apps/updater/

FROM manifests AS build-dependencies
RUN npm ci --ignore-scripts --no-audit --no-fund

FROM build-dependencies AS contracts
COPY packages/contracts packages/contracts
RUN npm run build -w @lifeos/contracts

FROM contracts AS api-build
ENV DATABASE_URL=postgresql://build@localhost:5432/build
COPY apps/api apps/api
RUN npm run build -w @lifeos/api

FROM contracts AS web-build
COPY apps/web apps/web
RUN npm run build -w @lifeos/web

FROM manifests AS target-dependencies
ARG TARGETARCH
RUN cpu="$([ "$TARGETARCH" = amd64 ] && echo x64 || echo "$TARGETARCH")" \
 && npm ci --ignore-scripts --no-audit --no-fund --os=linux --cpu="$cpu" --libc=glibc
COPY infra/images/copy-dependency-closure.mjs /build/

FROM target-dependencies AS api-dependencies
RUN node /build/copy-dependency-closure.mjs /app /runtime/node_modules zod \
      $(node -p "Object.keys(require('/app/apps/api/package.json').dependencies).filter((name) => !name.startsWith('@lifeos/')).join(' ')")

FROM target-dependencies AS updater-dependencies
RUN node /build/copy-dependency-closure.mjs /app /runtime/node_modules zod

FROM target-dependencies AS tools-dependencies
ARG TARGETARCH
RUN engine="$([ "$TARGETARCH" = amd64 ] && echo debian-openssl-3.0.x || echo linux-arm64-openssl-3.0.x)" \
 && PRISMA_CLI_BINARY_TARGETS="$engine" node node_modules/@prisma/engines/scripts/postinstall.js \
 && test -f "node_modules/@prisma/engines/schema-engine-$engine"
RUN node /build/copy-dependency-closure.mjs /app /tools/node_modules prisma pg

FROM --platform=$BUILDPLATFORM ${NODE_IMAGE} AS tools-sources
WORKDIR /tools/apps/api
COPY apps/api/package.json apps/api/prisma.config.ts ./
COPY apps/api/prisma prisma
COPY apps/api/scripts scripts
COPY apps/api/src/domain src/domain
COPY apps/api/src/infrastructure/backups src/infrastructure/backups
COPY apps/api/src/infrastructure/database/utc-session.ts src/infrastructure/database/
COPY apps/api/src/infrastructure/garmin/garmin-mapping.ts apps/api/src/infrastructure/garmin/json-reader.ts src/infrastructure/garmin/
COPY apps/api/src/infrastructure/files/scrypt-password-hasher.ts src/infrastructure/files/
COPY apps/api/src/interface/configuration/root-environment-file.ts src/interface/configuration/
COPY apps/api/test/integration/test-database-url.ts test/integration/
RUN find . -name "*.spec.ts" -delete \
 && rm scripts/seed-database.ts scripts/demo-seed.ts scripts/reset-database.ts scripts/export-data.ts

FROM ${NODE_IMAGE} AS node-runtime

FROM ${NODE_IMAGE} AS api
ARG LIFEOS_VERSION=0.0.0
ARG LIFEOS_RELEASE_DATE=
ARG LIFEOS_COMMIT=
ARG LIFEOS_RELEASES_REPOSITORY=
ENV NODE_ENV=production \
    API_PORT=3000 \
    LIFEOS_VERSION=${LIFEOS_VERSION} \
    LIFEOS_RELEASE_DATE=${LIFEOS_RELEASE_DATE} \
    LIFEOS_COMMIT=${LIFEOS_COMMIT} \
    LIFEOS_RELEASES_REPOSITORY=${LIFEOS_RELEASES_REPOSITORY}
WORKDIR /app
COPY package.json ./
COPY config config
COPY artwork artwork
COPY --from=api-dependencies /runtime/node_modules node_modules
COPY --from=contracts /app/packages/contracts/package.json node_modules/@lifeos/contracts/
COPY --from=contracts /app/packages/contracts/dist node_modules/@lifeos/contracts/dist
COPY --from=api-build /app/apps/api/package.json apps/api/
COPY --from=api-build /app/apps/api/dist apps/api/dist
USER node
EXPOSE 3000
HEALTHCHECK --interval=15s --timeout=5s --start-period=60s --retries=4 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:3000/api/health').then((response) => process.exit(response.ok ? 0 : 1), () => process.exit(1))"]
CMD ["node", "apps/api/dist/main.js"]

FROM ${NGINX_IMAGE} AS web
ARG LIFEOS_VERSION=0.0.0
LABEL org.opencontainers.image.version=${LIFEOS_VERSION}
COPY infra/images/nginx.conf /etc/nginx/nginx.conf
COPY --from=web-build /app/apps/web/dist /usr/share/nginx/html
USER nginx
EXPOSE 8080
HEALTHCHECK --interval=15s --timeout=5s --start-period=10s --retries=4 \
  CMD ["wget", "-q", "-O", "/dev/null", "http://127.0.0.1:8080/healthz"]

FROM ${POSTGRES_IMAGE} AS tools
ARG LIFEOS_VERSION=0.0.0
ENV LIFEOS_VERSION=${LIFEOS_VERSION} \
    LIFEOS_POSTGRES_CLIENT=local \
    HOME=/tmp \
    NODE_OPTIONS=--import=/app/apps/api/scripts/source-imports.ts
COPY --from=node-runtime /usr/local/bin/node /usr/local/bin/node
COPY --from=node-runtime /usr/lib/*-linux-gnu/libatomic.so.1.2.0 /usr/lib/libatomic.so.1
WORKDIR /app
COPY package.json ./
COPY --from=tools-dependencies /tools/node_modules node_modules
COPY --from=tools-sources /tools/apps/api apps/api
USER postgres
ENTRYPOINT ["node", "/app/apps/api/scripts/tools.ts"]
CMD ["backup:list"]

FROM ${DOCKER_CLI_IMAGE} AS docker-cli

FROM ${NODE_IMAGE} AS updater
ARG LIFEOS_VERSION=0.0.0
LABEL org.opencontainers.image.version=${LIFEOS_VERSION}
ENV NODE_ENV=production     UPDATER_VERSION=${LIFEOS_VERSION}     HOME=/tmp
COPY --from=docker-cli /usr/local/bin/docker /usr/local/bin/docker
COPY --from=docker-cli /usr/local/libexec/docker/cli-plugins/docker-compose /usr/local/libexec/docker/cli-plugins/docker-compose
WORKDIR /app
COPY package.json ./
COPY --from=updater-dependencies /runtime/node_modules node_modules
COPY --from=contracts /app/packages/contracts/package.json node_modules/@lifeos/contracts/
COPY --from=contracts /app/packages/contracts/dist node_modules/@lifeos/contracts/dist
COPY apps/updater/package.json apps/updater/
COPY apps/updater/src apps/updater/src
RUN find apps/updater/src -name "*.spec.ts" -delete
COPY infra/compose.prod.yaml infra/stack.json /lifeos-stack/
USER node
EXPOSE 8080
HEALTHCHECK --interval=15s --timeout=5s --start-period=20s --retries=4   CMD ["node", "-e", "fetch('http://127.0.0.1:8080/health').then((response) => process.exit(response.status === 204 ? 0 : 1), () => process.exit(1))"]
ENTRYPOINT ["node", "apps/updater/src/main.ts"]
CMD ["serve"]
