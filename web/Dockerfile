# Build from the repo root: docker build -f web/Dockerfile .
FROM node:24-bookworm-slim AS build
RUN corepack enable
WORKDIR /repo
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY shared/package.json shared/
COPY web/package.json web/
RUN pnpm install --frozen-lockfile --filter @lf/web... --ignore-scripts
COPY tsconfig.base.json ./
COPY shared shared
COPY content content
COPY web web
ENV NEXT_TELEMETRY_DISABLED=1
RUN pnpm --filter @lf/web build

FROM node:24-bookworm-slim
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    HOSTNAME=0.0.0.0 \
    PORT=3000
WORKDIR /app
COPY --from=build --chown=node:node /repo/web/.next/standalone ./
COPY --from=build --chown=node:node /repo/web/.next/static ./web/.next/static
COPY --from=build --chown=node:node /repo/web/public ./web/public
COPY --from=build --chown=node:node /repo/content ./content
USER node
EXPOSE 3000
CMD ["node", "web/server.js"]
