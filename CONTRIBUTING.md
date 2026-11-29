# Contribution Guidelines

## Development Principles

- Preserve validated gameplay behavior.
- Keep presentation logic separate from gameplay rules.
- Maintain server authority over game outcomes.
- Avoid breaking existing clients and room sessions.
- Use explicit TypeScript types.
- Keep modules focused on a single responsibility.
- Never commit credentials or local runtime caches.

## Workflow

1. Create a focused development branch.
2. Implement a cohesive change.
3. Run relevant TypeScript checks and builds.
4. Test affected game modes.
5. Update the corresponding documentation.
6. Review staged changes before committing.

## Commit Convention

Use concise conventional commit messages.

Examples:

```text
feat(game-engine): support competitive tie-break rounds
fix(replay): retry failed persistence operations
feat(studio): adapt camera direction to gameplay phases
docs: document database initialization
test(game-engine): verify simultaneous buzzer arbitration
```

Commits should describe meaningful changes rather than
individual files.

Avoid unrelated modifications in the same commit.

## Database Changes

Include Prisma schema changes and their migrations.

Do not edit migrations that have already been deployed.

Use a dedicated development database.

## Internationalization

Maintain consistency between French, English and German
translation keys.

Do not hardcode new user-facing strings when localized
labels are available.

## Definition of Done

- Relevant compilation checks pass.
- Affected functionality is tested.
- No secrets or generated artifacts are committed.
- Documentation reflects the actual implementation.
- Known limitations are documented.
