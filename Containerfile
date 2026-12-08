# Multi-stage production image: UI + REST + MCP on one port.
# Build: podman build -t findings .
# Run:  podman run --rm -p 3000:3000 findings

FROM node:20-bookworm-slim AS build

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY tsconfig.json tsconfig.server.json tsconfig.client.json tsconfig.typecheck.json ./
COPY vite.config.ts ./
COPY src ./src

RUN npm run build

FROM node:20-bookworm-slim AS runtime

WORKDIR /app

ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    PORT=3000 \
    FINDINGS_PATH=/app/data/findings.json

COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

COPY --from=build /app/dist ./dist
COPY data ./data

RUN groupadd --system --gid 1001 findings \
  && useradd --system --uid 1001 --gid findings --home-dir /app --shell /usr/sbin/nologin findings \
  && chown -R findings:findings /app

USER findings

EXPOSE 3000

CMD ["node", "dist/server/index.js"]
