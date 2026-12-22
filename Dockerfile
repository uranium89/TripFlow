# TripFlow production image (#14) — multi-stage, pinned base, non-root runtime.
# Structure mirrors the Dockerfile Wasp generates (`wasp build` → .wasp/out/Dockerfile)
# with two hardening changes: pinned wasp-build stage in-repo and `USER node`.
# Base image pinned by name+version (never :latest); see DEPLOYMENT.md to bump.

# ---------- Stage 1: build the Wasp app ----------
FROM node:24.22.1-alpine3.23 AS wasp-build
RUN apk --no-cache -U upgrade \
  && apk add --no-cache openssl python3 build-base libtool autoconf automake git
WORKDIR /src
# Pinned Wasp CLI matching package.json "wasp.version" (^0.26.2).
RUN npm install --global @wasp.sh/wasp-cli@0.26.2
COPY . .
# `wasp build` requires well-formed (dummy) DATABASE_URL + non-Dummy email sender.
ENV DATABASE_URL="postgresql://user:pass@localhost:5432/tripflow"
RUN wasp install && wasp build

# ---------- Stage 2: assemble server artifacts from .wasp/out ----------
FROM node:24.22.1-alpine3.23 AS server-builder
RUN apk --no-cache -U upgrade \
  && apk add --no-cache openssl python3 build-base libtool autoconf automake
WORKDIR /app
COPY --from=wasp-build /src/.wasp/out/src ./src
COPY --from=wasp-build /src/.wasp/out/package.json /src/.wasp/out/package-lock.json ./
COPY --from=wasp-build /src/tsconfig.src.json /src/tsconfig.wasp.json ./
COPY --from=wasp-build /src/.wasp/out/server .wasp/out/server
COPY --from=wasp-build /src/.wasp/out/sdk .wasp/out/sdk
COPY --from=wasp-build /src/.wasp/out/types .wasp/out/types
COPY --from=wasp-build /src/.wasp/out/libs .wasp/out/libs
RUN npm install && cd .wasp/out/server && npm install
COPY --from=wasp-build /src/.wasp/out/db/schema.prisma .wasp/out/db/
RUN cd .wasp/out/server && npx prisma generate --schema='../db/schema.prisma'
RUN cd .wasp/out/server && npm run bundle
RUN mkdir -p ./.wasp/out/server/node_modules

# ---------- Stage 3: minimal non-root runtime ----------
FROM node:24.22.1-alpine3.23 AS server-production
RUN apk --no-cache -U upgrade && apk add --no-cache openssl python3
ENV NODE_ENV=production
WORKDIR /app
COPY --from=server-builder /app/node_modules ./node_modules
COPY --from=server-builder /app/.wasp/out/server/node_modules .wasp/out/server/node_modules
COPY --from=server-builder /app/.wasp/out/server/bundle .wasp/out/server/bundle
COPY --from=server-builder /app/.wasp/out/server/package.json .wasp/out/server/
COPY --from=server-builder /app/package-lock.json .wasp/out/server/package-lock.json
COPY --from=wasp-build /src/.wasp/out/db/ .wasp/out/db/
# The `node` user ships with the official Node image; runtime must not be root.
RUN chown -R node:node /app
USER node
EXPOSE 8080
WORKDIR /app/.wasp/out/server
# start-production = `prisma migrate deploy` then start (Wasp-generated script).
ENTRYPOINT ["npm", "run", "start-production"]
