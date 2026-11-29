FROM node:24-bookworm-slim AS builder

WORKDIR /app

ARG NEXT_PUBLIC_API_URL

ARG CSP_ENFORCE=false

ENV PRODUCTION_DEPLOYMENT=true
ENV CSP_ENFORCE=${CSP_ENFORCE}


ENV NEXT_PUBLIC_API_URL=${NEXT_PUBLIC_API_URL}
ENV NEXT_TELEMETRY_DISABLED=1

COPY . .

RUN npm ci

RUN node -e "const u=new URL(process.env.NEXT_PUBLIC_API_URL);if(u.protocol!=='https:')throw new Error('Production API must use HTTPS')"

RUN npm run build:frontend

FROM node:24-bookworm-slim AS runtime

RUN apt-get update && apt-get install -y --no-install-recommends curl && rm -rf /var/lib/apt/lists/*

WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME=0.0.0.0

COPY --from=builder --chown=node:node /app /app

RUN npm prune --omit=dev

WORKDIR /app/frontend

USER node

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=10s --start-period=60s \
  CMD node -e "fetch('http://127.0.0.1:3000/fr').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["npm", "run", "start"]
