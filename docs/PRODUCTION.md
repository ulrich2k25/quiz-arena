# Quiz Arena - Production deployment

## Architecture

- Frontend: Next.js production build.
- Backend: persistent NestJS and Socket.IO server.
- Database: PostgreSQL on Neon.
- Transport: HTTPS and secure WebSockets.
- Backend replicas: exactly one.

## Backend environment

NODE_ENV=production
PORT=3001
DATABASE_URL=<private PostgreSQL connection string>
CORS_ORIGINS=https://frontend-domain

Never expose DATABASE_URL or session tokens.

The OpenAI API key is not required for gameplay.
Question generation and review are offline operations.

## Frontend environment

NEXT_PUBLIC_API_URL=https://backend-domain

Configure this variable before building the frontend.

## Installation and build

npm ci
npm run db:generate
npm run build

## Database migrations

npm run db:deploy --workspace=backend

Never reset the production database.
Do not execute development migrations in production.

## Start backend

npm run start:prod --workspace=backend

## Start frontend

npm run start --workspace=frontend

## Health monitoring

GET /health

Expected application status: ok.
Expected database status: connected.

## Operational constraints

The game engine stores active matches in memory.

Do not run multiple backend replicas.
Do not enable automatic scale-to-zero.

Restarting the backend cancels interrupted matches.
Completed match results remain in PostgreSQL.

Finished disconnected runtime games are eligible
for cleanup after 24 hours.

Paused abandoned games are eligible for cancellation
after two hours without connected human participants.

## Release validation

npm run validate:release

A successful automated validation must be followed
by the final end-to-end gameplay acceptance test.

Configure trusted reverse proxies and request limits
according to the chosen hosting environment.

## Known limitations

- Active games cannot survive a backend restart.
- Horizontal backend scaling is not supported.
- Historical results are persisted, but full restoration
  of finished game screens is not implemented.
- Question facts and explanations require ongoing review.
- Large-scale concurrent gameplay has not been certified.
- Development dependency advisories must be monitored.
