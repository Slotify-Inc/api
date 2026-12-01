# syntax=docker/dockerfile:1

FROM node:24.22.3-alpine AS deps
WORKDIR /app
RUN corepack enable
COPY package.json pnpm-lock.yaml ./
RUN --mount=type=cache,id=pnpm,target=/pnpm/store pnpm install --prod --frozen-lockfile --store-dir /pnpm/store

FROM node:24.22.3-alpine
WORKDIR /app
ENV NODE_ENV=production PORT=3000
COPY --from=deps /app/node_modules ./node_modules
COPY package.json ./
COPY drizzle ./drizzle
COPY src ./src
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=15s CMD node -e "fetch('http://127.0.0.1:'+process.env.PORT+'/api/docs').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"
# Migrations are idempotent: apply them before every start.
CMD ["sh", "-c", "node src/migrate.ts && exec node src/main.ts"]
