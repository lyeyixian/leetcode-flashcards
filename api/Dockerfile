# Build from the repo root: docker build -f api/Dockerfile .
FROM node:24-bookworm-slim AS build
RUN corepack enable
WORKDIR /repo
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY shared/package.json shared/
COPY api/package.json api/
RUN pnpm install --frozen-lockfile --filter @lf/api... --ignore-scripts
COPY tsconfig.base.json ./
COPY shared shared
COPY api api
RUN pnpm --filter @lf/api build

FROM node:24-bookworm-slim AS deps
WORKDIR /app
RUN npm init -y >/dev/null && npm install --omit=dev better-sqlite3@13.2.0

FROM node:24-bookworm-slim
ENV NODE_ENV=production \
    API_HOST=0.0.0.0 \
    API_PORT=8787 \
    DATABASE_PATH=/data/progress.db \
    MIGRATIONS_PATH=/app/drizzle
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY --from=build /repo/api/dist ./dist
COPY --from=build /repo/api/drizzle ./drizzle
RUN mkdir -p /data && chown node:node /data
USER node
VOLUME /data
EXPOSE 8787
CMD ["node", "dist/server.js"]
