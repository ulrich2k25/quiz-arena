#!/usr/bin/env bash

set -e
set -o pipefail

cd "$(dirname "$0")/.."

echo "=== NODE AND NPM ==="
node --version
npm --version

echo "=== PRISMA CLIENT ==="
npm run db:generate

echo "=== BACKEND TYPESCRIPT ==="
(
  cd backend
  npx tsc --noEmit -p tsconfig.build.json
)

echo "=== QUESTION SELECTION TESTS ==="
(
  cd backend
  npx tsx scripts/test-question-selection.ts
)

echo "=== GAME LIFECYCLE TESTS ==="
(
  cd backend
  npx tsx scripts/test-game-lifecycle.ts
)

echo "=== RELEASE PROTECTION TESTS ==="
(
  cd backend
  npx tsx scripts/test-release-protections.ts
)

echo "=== GAME ENGINE BENCHMARK ==="
(
  cd backend
  npx tsx scripts/benchmark-game-engine.ts
)

echo "=== BACKEND UNIT TESTS ==="
npm run test --workspace=backend

echo "=== FRONTEND TYPESCRIPT ==="
(
  cd frontend
  npx tsc --noEmit
)

echo "=== PRODUCTION DEPENDENCY AUDIT ==="
npm audit --omit=dev

echo "=== DATABASE MIGRATION STATUS ==="
npm run db:status

echo "=== QUESTION BANK COVERAGE ==="
coverage=$(
  npm run questions:enrich --workspace=backend -- --target=5
)

printf '%s\n' "$coverage" | grep 'Total missing'

if ! printf '%s\n' "$coverage" | \
  grep -Eq 'Total missing:[[:space:]]*0[[:space:]]*$'; then
  echo "QUESTION BANK COVERAGE INCOMPLETE"
  exit 1
fi

echo "=== COMPLETE PRODUCTION BUILD ==="
npm run build

echo "=== GIT VALIDATION ==="
git diff --check

echo ""
echo "========================================"
echo "RELEASE VALIDATION PASSED"
echo "========================================"
