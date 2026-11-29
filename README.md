# Quiz Arena

An immersive, real-time multiplayer quiz game inspired by television game shows.

Quiz Arena combines competitive quiz mechanics, synchronized multiplayer sessions, an interactive 3D studio, virtual contestants and a multilingual presentation experience.

## Features

- Five game modes: local, online, solo training, solo battle and hybrid.
- Up to eight contestants.
- Private rooms with access codes and QR-code joining.
- Server-authoritative buzzer arbitration.
- Configurable questions, categories, difficulty and timers.
- Automated contestants with distinct intelligence profiles.
- Dynamic 3D cameras, lighting, avatars and electronic desks.
- Voice announcements and sound effects.
- Responsive interfaces for computers, televisions and smartphones.
- French, English and German language support.
- Automatic tie-break rounds when reserve questions are available.
- Match replay with persistent match history.
- Optional AI-assisted question generation outside live gameplay.

## Technology Stack

| Layer | Technologies |
| --- | --- |
| Frontend | Next.js, React, TypeScript, Tailwind CSS |
| Backend | NestJS, TypeScript |
| Realtime | Socket.IO |
| Database | PostgreSQL, Prisma ORM |
| 3D rendering | Three.js, React Three Fiber, Drei |
| Animation | Motion |
| Audio | Howler.js, Web Speech API |
| Internationalization | next-intl |
| Question generation | OpenAI API, Zod |

## Architecture

```mermaid
flowchart TD
    Clients["Computers / Smartphones / TV displays"]
    Frontend["Next.js Frontend"]
    Studio["3D Studio and Audio"]
    Backend["NestJS Backend"]
    Rooms["Room Management"]
    Engine["Authoritative Game Engine"]
    Bots["Bot Intelligence"]
    Questions["Question Bank"]
    Persistence["Persistence Queue"]
    DB[("PostgreSQL")]
    AI["Optional OpenAI API"]

    Clients --> Frontend
    Frontend --> Studio
    Frontend <-->|REST and Socket.IO| Backend
    Backend --> Rooms
    Backend --> Engine
    Engine --> Bots
    Engine --> Questions
    Engine --> Persistence
    Rooms --> DB
    Questions --> DB
    Persistence --> DB
    AI -. Offline generation and review .-> Questions
```

The backend controls gameplay rules, timing, scoring and match transitions.
The frontend renders the authoritative game state and submits player commands.

AI services are not required during live gameplay.

## Repository Structure

```text
quiz-arena/
├── backend/
│   ├── prisma/
│   │   ├── migrations/
│   │   ├── seeds/
│   │   └── schema.prisma
│   ├── scripts/
│   └── src/
│       ├── game/
│       ├── health/
│       ├── prisma/
│       ├── questions/
│       ├── realtime/
│       └── rooms/
├── frontend/
│   ├── messages/
│   └── src/
│       ├── app/
│       ├── components/
│       ├── hooks/
│       ├── i18n/
│       └── lib/
├── packages/
├── docs/
├── package.json
└── package-lock.json
```

## Getting Started

### Prerequisites

- Node.js 24 and npm 11, matching the development environment.
- A PostgreSQL database.
- A modern browser with WebGL support for immersive rendering.

An OpenAI API key is optional and is not required to play the initial quiz questions.

### 1. Clone and install

```bash
git clone https://github.com/ulrich2k25/quiz-arena.git
cd quiz-arena
npm ci
```

Repository access is required while the project remains private.

### 2. Configure the environment

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env.local
```

Set DATABASE_URL in backend/.env to your own development database.

Never commit actual credentials or API keys.

### 3. Initialize the database

Use a dedicated development database.

```bash
npm run db:setup
```

This command generates the Prisma client, applies migrations and initializes:

- 16 categories per language.
- 10 starter questions per language.
- French, English and German support.

The starter question bank contains easy general knowledge questions.

### 4. Start the backend

```bash
npm run dev:backend
```

Default address: http://localhost:3001

Health endpoint: http://localhost:3001/health

### 5. Start the frontend

In a separate terminal:

```bash
npm run dev:frontend
```

Default address: http://localhost:3000

### Playing on multiple devices

Connect all devices to the same local network.

Start the frontend with network access:

```bash
npm run dev --workspace=frontend -- --hostname 0.0.0.0 --port 3000
```

Add the frontend's LAN origin to CORS_ORIGINS in backend/.env.

Open the frontend using the host computer's LAN address on every device.

Use a reachable backend URL for remote deployments.

## Development Commands

| Command | Purpose |
| --- | --- |
| npm run dev:frontend | Start frontend development server |
| npm run dev:backend | Start backend development server |
| npm run build | Build both applications |
| npm run db:generate | Generate Prisma client |
| npm run db:setup | Initialize a development database |
| npm run db:status | Inspect migration status |
| npm run questions:stats | Inspect question bank statistics |

## Documentation

- [Architecture](docs/ARCHITECTURE.md)
- [Game engine](docs/GAME_ENGINE.md)
- [Game modes](docs/GAME_MODES.md)
- [Database](docs/DATABASE.md)
- [Realtime protocol](docs/REALTIME_PROTOCOL.md)
- [Question bank](docs/QUESTION_BANK.md)
- [3D studio and audio](docs/STUDIO_3D.md)
- [Testing](docs/TESTING.md)
- [Deployment](docs/DEPLOYMENT.md)
- [Roadmap](docs/ROADMAP.md)
- [Contribution guidelines](CONTRIBUTING.md)

## Project Status

Active development.

The core gameplay, multiplayer experience, immersive studio
and match replay have undergone manual development testing.

Production hardening, comprehensive automated testing and
deployment validation remain ongoing engineering tasks.

## License

Private project. No open-source license has been granted.
