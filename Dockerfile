FROM node:22-bookworm-slim
WORKDIR /app
RUN corepack enable
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY packages ./packages
COPY apps ./apps
COPY config ./config
COPY tsconfig.base.json ./
RUN pnpm install --frozen-lockfile && pnpm --filter @gameque/client build
RUN mkdir -p /app/data && chown -R node:node /app/data
ENV NODE_ENV=production HOST=0.0.0.0 PORT=3000
EXPOSE 3000
USER node
CMD ["node","--import","tsx","apps/server/src/index.ts"]
