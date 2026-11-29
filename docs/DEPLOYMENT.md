# Deployment

## Services

A deployment requires:

1. Next.js frontend.
2. NestJS backend.
3. PostgreSQL database.

The backend must support persistent Socket.IO connections.

## Environment

Use the provided .env.example files as configuration templates.

Backend configuration includes:

- DATABASE_URL
- PORT
- CORS_ORIGINS
- Optional OpenAI generation settings.

Frontend configuration includes:

- NEXT_PUBLIC_API_URL

Use a publicly reachable HTTPS backend URL for internet play.

Configure frontend environment variables before building.

## Build

```bash
npm ci
npm run build
```

## Database Migrations

```bash
npm run db:deploy --workspace=backend
```

Apply migrations with an appropriate database backup and
environment-specific credentials.

## Start Production Services

Backend:

```bash
npm run start:prod --workspace=backend
```

Frontend:

```bash
npm run start --workspace=frontend -- --hostname 0.0.0.0 --port 3000
```

Verify the generated backend entry point and service
configuration in the target hosting environment.

## Production Considerations

- HTTPS and secure WebSocket transport.
- Restricted CORS origins.
- Secret management.
- Database backups.
- Monitoring and structured logs.
- Rate limiting.
- Reconnection handling.
- Persistence failure recovery.

The current game engine uses process-local memory.

Use a single backend instance until distributed game
coordination is implemented.

A production deployment has not yet been certified.
