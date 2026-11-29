# Database

## Technology

Quiz Arena uses PostgreSQL with Prisma ORM and the
PostgreSQL driver adapter.

The Prisma schema is located at:

backend/prisma/schema.prisma

## Main Entities

```mermaid
erDiagram
    CATEGORY ||--o{ QUESTION : contains
    QUESTION ||--o{ ANSWER_OPTION : defines
    GAME_ROOM ||--o{ PLAYER : contains
    GAME_ROOM ||--o{ GAME_MATCH : hosts
    GAME_ROOM ||--o{ GAME_ROOM_CATEGORY : configures
    CATEGORY ||--o{ GAME_ROOM_CATEGORY : selected
    GAME_ROOM ||--o{ GAME_QUESTION : contains
    GAME_MATCH ||--o{ GAME_QUESTION : includes
    QUESTION ||--o{ GAME_QUESTION : selected
    PLAYER ||--o{ PLAYER_ANSWER : submits
    GAME_QUESTION ||--o{ PLAYER_ANSWER : receives
    GAME_MATCH ||--o{ GAME_MATCH_RESULT : records
```

## Match History

GameRoom stores the room configuration.

GameMatch represents an individual match within a room.

GameMatchResult stores historical contestant results,
including scores, rankings and performance statistics.

GameQuestion associates a selected question with its match.

PlayerAnswer records individual attempts.

A new match does not overwrite historical match results.

## Migrations

All schema migrations are stored in version control.

For an existing development database:

```bash
npm run db:migrate --workspace=backend
```

To apply existing migrations:

```bash
npm run db:deploy --workspace=backend
```

Never run development migration reset commands against a
production or shared database.

## Initial Data

The category seed initializes 48 localized categories.

The question seed provides 30 starter questions distributed
across French, English and German.

The starter bank is intended for development and demonstration.

## Persistence

Persistence jobs are processed sequentially per room.

Failed operations are retried.

Replay is prevented while unresolved persistence failures remain.

The current persistence queue is in-memory and is not
a durable distributed job queue.
