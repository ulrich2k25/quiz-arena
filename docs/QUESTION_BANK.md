# Question Bank

## Overview

Questions are stored in PostgreSQL and selected before
a match begins.

The live game does not require AI API calls.

## Question Lifecycle

```mermaid
flowchart LR
    Generation --> Draft
    Draft --> Review
    Review --> Approved
    Review --> Revision
    Revision --> Review
    Review --> Archived
    Approved --> Gameplay
```

## Languages and Categories

French, English and German are supported.

Each language has 16 predefined categories.

Questions have three difficulty levels:
EASY, MEDIUM and HARD.

## Validation

A valid playable question has four answer options and
exactly one correct answer.

Question validation includes structural checks and
duplicate detection.

Only approved questions from active categories are eligible
for normal match selection.

## AI-Assisted Generation

AI generation is an optional administrative workflow.

Generated questions require review before approval.

AI review is not a guarantee of factual accuracy.
Content quality should be checked before publication.

## Commands

Inspect the question bank:

```bash
npm run questions:stats
```

Inspect the enrichment plan:

```bash
npm run questions:enrich --workspace=backend -- --language=fr
```

Enrichment defaults to planning mode.

Explicit execution may consume paid API credits.

Review the available script options before enabling execution.

## Local Review Cache

The local question review cache is excluded from Git.

Database identifiers and cached reviews are environment-specific.

The repository does not distribute a database dump.
