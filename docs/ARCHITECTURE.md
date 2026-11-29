# Software Architecture

## Overview

Quiz Arena is an npm workspace monorepo containing a Next.js
frontend and a NestJS backend.

The applications communicate through REST endpoints and
Socket.IO events.

PostgreSQL stores durable application data, while active
game sessions are maintained in server memory.

## Backend Responsibilities

| Module | Responsibility |
| --- | --- |
| rooms | Room creation, configuration and participant registration |
| realtime | Socket authentication, presence and event distribution |
| game | Game state, transitions, arbitration and scoring |
| game/bots | Automated contestants and scheduling |
| questions | Question generation, review, validation and selection |
| prisma | Database access and connection lifecycle |
| health | Service availability endpoint |

## Frontend Responsibilities

| Directory | Responsibility |
| --- | --- |
| app | Localized routes and page composition |
| components/game | Interactive gameplay controls |
| components/arena3d | Three-dimensional studio |
| components/lobby | Room membership and game launch |
| components/create | Game configuration |
| components/join | Participant registration |
| hooks | Realtime state, timers, audio and studio adaptation |
| lib | API, sessions, shared client types and utilities |
| i18n | Locale configuration and navigation |
| messages | French, English and German translations |

## Architectural Principles

### Server authority

The server determines valid buzzers, answer eligibility,
points and phase transitions.

Clients do not independently decide game outcomes.

### Presentation separation

The 3D studio and audio director consume game state.
They do not determine gameplay rules.

### Durable persistence

Completed rounds, answers and match results are stored
through a persistence queue.

Replay waits for previous persistence operations to complete.

### Offline question generation

AI-assisted generation and review are separate from
live gameplay.

Only approved questions are selected for matches.

## Current Limitations

- Active game state is held in process memory.
- Restart recovery is not yet implemented.
- Multi-instance coordination is not yet implemented.
- Distributed event ordering and persistence require further work.
- Automated test coverage remains limited.
