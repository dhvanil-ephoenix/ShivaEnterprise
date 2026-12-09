# Build with the repository root as the Docker context:
# docker build -f admin/Dockerfile -t shiva-admin .
FROM node:22-slim AS builder

WORKDIR /app

RUN npm install --global pnpm@12.10.1

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY admin/package.json admin/.npmrc ./admin/
COPY backend/package.json ./backend/package.json

ENV HUSKY=0
RUN pnpm --filter shiva-enterprise-admin install --frozen-lockfile --ignore-scripts

COPY admin/next.config.ts admin/postcss.config.js admin/tsconfig.json ./admin/
COPY admin/src ./admin/src
COPY admin/public ./admin/public

ARG NEXT_PUBLIC_API_URL
ARG NEXT_PUBLIC_APP_URL
ARG PUBLIC_WEBSITE_URL
ARG NEXT_PUBLIC_SENTRY_DISABLED=true

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV BUILD_STANDALONE=true

RUN pnpm --filter shiva-enterprise-admin build

FROM node:22-slim AS runner

WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3000
ENV HOSTNAME=0.0.0.0
ENV NEXT_TELEMETRY_DISABLED=1

COPY --from=builder --chown=node:node /app/admin/.next/standalone ./
COPY --from=builder --chown=node:node /app/admin/.next/static ./admin/.next/static
COPY --from=builder --chown=node:node /app/admin/public ./admin/public

USER node
EXPOSE 3000

CMD ["node", "admin/server.js"]
