# Game Engine

## Responsibilities

The backend game engine is responsible for:

- Match initialization.
- Question selection.
- Countdown and phase transitions.
- Server-authoritative buzzer arbitration.
- Answer validation and scoring.
- Automated contestant scheduling.
- Pause and resume.
- Tie-break rounds.
- Match completion and replay.

## State Machine

```mermaid
stateDiagram-v2
    [*] --> LOBBY
    LOBBY --> COUNTDOWN
    COUNTDOWN --> BUZZ_OPEN
    BUZZ_OPEN --> ANSWERING: Accepted buzzer
    ANSWERING --> BUZZ_OPEN: Incorrect answer / eligible players remain
    ANSWERING --> ROUND_RESULT: Round completed
    BUZZ_OPEN --> ROUND_RESULT: Timeout
    ROUND_RESULT --> BUZZ_OPEN: Next question or tie-break
    ROUND_RESULT --> FINISHED: Match completed
    FINISHED --> COUNTDOWN: Replay
```

Pause is an additional state attribute rather than an
independent game phase.

## Buzzer Arbitration

The server accepts the first valid buzzer command.

The active participant receives permission to answer.

Other contestants cannot submit an answer until the
server opens another eligible attempt.

Incorrect choices are not disclosed to competing players
while the round remains open.

## Scoring

| Difficulty | Points for a correct answer |
| --- | --- |
| EASY | 100 |
| MEDIUM | 200 |
| HARD | 300 |

## Timing

The server owns phase deadlines.

The frontend displays time using synchronized server timestamps.

Question result explanations are displayed before the next round.

## Tie-break

Competitive matches may use reserve questions when the
leading contestants have equal scores.

Only eligible finalists may buzz during a tie-break.

If reserve questions are exhausted, tied winners may remain.

## Replay

Replay starts a new match inside the existing room.

Participant identities and room configuration are retained.
Scores and per-match statistics are reset.

Previous match results remain stored separately.

Pending persistence operations must complete before replay.
Failed persistence operations are retried without bypassing
history protection.

Replay currently requires the previous in-memory game state.
