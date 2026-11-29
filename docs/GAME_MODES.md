# Game Modes

Quiz Arena supports five game modes.

| Mode | Human players | Bots |
| --- | --- | --- |
| LOCAL | 2-8 | None |
| ONLINE | 2-8 | None |
| SOLO_TRAINING | 1 | None |
| SOLO_BATTLE | 1 | 1-7 |
| HYBRID | At least 1 | At least 1 |

The total number of contestants is limited to eight.

## Local Multiplayer

A shared display presents the game.

Participants join using personal devices and use their
devices to buzz and submit answers.

## Online Multiplayer

Participants connect to the same room using their own devices.

Each participant receives synchronized game state and
interactive controls.

Remote internet play requires a reachable deployment.

## Solo Training

A single participant answers questions without competitors.

The final summary focuses on individual performance rather
than a competitive podium.

## Solo Battle

One human contestant competes against automated opponents.

Bot profiles influence accuracy and reaction behavior.

## Hybrid

Human participants and automated contestants compete in
the same room.

## Shared Rules

All modes use the common game engine and persistence layer.
Competitive modes support tie-break rounds.

The frontend adapts its presentation to the device and role.
