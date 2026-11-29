# Testing and Quality Assurance

## Compilation Checks

```bash
npm run build
```

Backend TypeScript check:

```bash
cd backend
npx tsc --noEmit
```

Frontend TypeScript check:

```bash
cd frontend
npx tsc --noEmit
```

## Automated Tests

```bash
npm run test --workspace=backend
```

```bash
npm run test:e2e --workspace=backend
```

Existing automated coverage is limited.

These commands are provided for development; full suite
success has not yet been established for the current version.

## Manual Regression Matrix

| Area | Expected behavior |
| --- | --- |
| Local multiplayer | Shared display and personal controls synchronize |
| Online multiplayer | Participants receive consistent state |
| Solo training | Individual performance summary |
| Solo battle | Bot opponents react and answer |
| Hybrid | Human players and bots compete together |
| Buzzer | Only one valid first buzzer is accepted |
| Incorrect answer | Eligible opponents receive another opportunity |
| Timeout | Server advances the round correctly |
| Pause and resume | Game deadlines remain consistent |
| Tie-break | Only eligible finalists participate |
| Replay | Same room, new match, reset scores |
| Persistence | Previous match history remains available |
| Internationalization | French, English and German |
| Audio | Presenter and effects follow game phases |
| Responsive UI | Controls remain readable and usable |
| Victory | Final podium and actions remain accessible |

## Device Testing

Development testing has included desktop and mobile browsers.

The core game and replay have been manually exercised.

A formal device-by-device regression report should be
recorded before a public release.

## Recommended Future Automated Tests

- Simultaneous buzzer commands.
- Invalid and duplicate answer attempts.
- Timer and pause transitions.
- Bot eligibility.
- Tie-break persistence.
- Replay with failed persistence operations.
- Reconnection and session restoration.
- Fresh database initialization.
