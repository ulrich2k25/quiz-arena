FROM node:24-bookworm-slim AS builder

WORKDIR /app

RUN apt-get update \
    && apt-get install -y --no-install-recommends \
       openssl ca-certificates curl \
    && rm -rf /var/lib/apt/lists/*

COPY . .

RUN npm ci

RUN npm run build:backend

FROM node:24-bookworm-slim AS runtime

ENV NODE_ENV=production
ENV PORT=3001

WORKDIR /app

RUN apt-get update \
    && apt-get install -y --no-install-recommends \
       openssl ca-certificates curl \
    && rm -rf /var/lib/apt/lists/*

COPY --from=builder --chown=node:node /app /app

RUN npm prune --omit=dev

WORKDIR /app/backend

USER node

EXPOSE 3001

HEALTHCHECK --interval=30s --timeout=10s --start-period=60s \
  CMD node -e "fetch('http://127.0.0.1:3001/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "dist/main.js"]
