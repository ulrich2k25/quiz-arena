# Realtime Communication

## REST API

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | /health | Backend health |
| POST | /rooms | Create a room |
| POST | /rooms/join | Register a participant |
| GET | /rooms/:code | Retrieve room information |
| GET | /rooms/categories | Retrieve available categories |

## WebSocket Namespace

Socket.IO namespace: /game

Host and player sessions use separate role-based tokens.

Participant permissions are validated on the backend.

## Client Commands

| Event | Responsibility |
| --- | --- |
| game:start | Start a match |
| game:buzz | Request the right to answer |
| game:answer | Submit an answer |
| game:pause | Pause gameplay |
| game:resume | Resume gameplay |
| game:replay | Start another match |
| game:ping | Synchronize timing |

## Server Events

| Event | Responsibility |
| --- | --- |
| game:connected | Connection initialization |
| lobby:state | Room membership and status |
| game:state | Authoritative gameplay snapshot |
| game:buzz-accepted | Accepted buzzer |
| game:phase-changed | Phase transition |
| game:finished | Match completion |
| game:pong | Timing synchronization |

## Synchronization Principles

The server owns the game clock and state transitions.

Versioned state snapshots help clients reject outdated updates.

Clients render the current state rather than computing
independent game outcomes.

## Security Considerations

- Validate room membership and participant permissions.
- Never expose correct answer metadata before permitted phases.
- Keep authentication tokens out of logs and source control.
- Restrict allowed origins to trusted frontend deployments.
- Add rate limiting and stronger operational controls
  before public production deployment.
