import assert from 'node:assert/strict';

import {
  QuestionSelectionService,
} from '../src/questions/services/question-selection.service.js';

import type {
  PrismaService,
} from '../src/prisma/prisma.service.js';

type Difficulty = 'EASY' | 'MEDIUM' | 'HARD';

interface Candidate {
  id: string;
  categoryId: string;
  difficulty: Difficulty;
}

const difficulties: Difficulty[] = [
  'EASY',
  'MEDIUM',
  'HARD',
];

const categories = [
  'science',
  'history',
  'sports',
  'geography',
];

const candidates: Candidate[] = [];

for (const category of categories) {
  for (const difficulty of difficulties) {
    const count = category === 'science' ? 300 : 20;

    for (let i = 0; i < count; i++) {
      candidates.push({
        id: `${category}-${difficulty}-${i}`,
        categoryId: category,
        difficulty,
      });
    }
  }
}

const byId = new Map(
  candidates.map(question => [
    question.id,
    question,
  ]),
);

const prisma = {
  question: {
    findMany: async ({ where }: any) => {
      return candidates.filter(question => {
        if (
          where.id?.notIn?.includes(question.id)
        ) {
          return false;
        }

        if (
          where.difficulty &&
          question.difficulty !== where.difficulty
        ) {
          return false;
        }

        if (
          where.categoryId?.in &&
          !where.categoryId.in.includes(
            question.categoryId,
          )
        ) {
          return false;
        }

        return true;
      });
    },
  },
} as unknown as PrismaService;

const service = new QuestionSelectionService(prisma);

function distribution(
  ids: string[],
  field: 'categoryId' | 'difficulty',
) {
  const result: Record<string, number> = {};

  for (const id of ids) {
    const question = byId.get(id);

    assert.ok(question);

    const key = question[field];

    result[key] = (result[key] ?? 0) + 1;
  }

  return result;
}

let passed = 0;

async function test(
  name: string,
  fn: () => Promise<void>,
) {
  await fn();
  passed++;
  console.log(`PASS: ${name}`);
}

async function main() {
  await test('Exact question count', async () => {
    const ids = await service.select({
      language: 'fr',
      count: 20,
    });

    assert.equal(ids.length, 20);
  });

  await test('No duplicate questions', async () => {
    const ids = await service.select({
      language: 'fr',
      count: 50,
    });

    assert.equal(new Set(ids).size, 50);
  });

  await test('Balanced categories', async () => {
    for (let i = 0; i < 50; i++) {
      const ids = await service.select({
        language: 'fr',
        count: 20,
      });

      const counts = distribution(
        ids,
        'categoryId',
      );

      for (const category of categories) {
        assert.equal(counts[category], 5);
      }
    }
  });

  await test('Balanced mixed difficulties', async () => {
    for (let i = 0; i < 50; i++) {
      const ids = await service.select({
        language: 'fr',
        count: 12,
      });

      const counts = distribution(
        ids,
        'difficulty',
      );

      for (const difficulty of difficulties) {
        assert.equal(counts[difficulty], 4);
      }
    }
  });

  await test('Category restriction', async () => {
    const ids = await service.select({
      language: 'fr',
      count: 10,
      categoryIds: ['sports'],
    });

    assert.ok(
      ids.every(
        id => byId.get(id)?.categoryId === 'sports',
      ),
    );
  });

  await test('Difficulty restriction', async () => {
    const ids = await service.select({
      language: 'fr',
      count: 15,
      difficulty: 'HARD',
    });

    assert.ok(
      ids.every(
        id => byId.get(id)?.difficulty === 'HARD',
      ),
    );
  });

  await test('Replay avoids previous questions', async () => {
    const first = await service.select({
      language: 'fr',
      count: 20,
    });

    const second = await service.select({
      language: 'fr',
      count: 20,
      preferExcludeIds: first,
    });

    const previous = new Set(first);

    assert.ok(
      second.every(id => !previous.has(id)),
    );
  });

  await test('Reserve excludes regular questions', async () => {
    const regular = await service.select({
      language: 'fr',
      count: 20,
    });

    const reserve = await service.select({
      language: 'fr',
      count: 10,
      excludeIds: regular,
      allowPartial: true,
    });

    const used = new Set(regular);

    assert.equal(reserve.length, 10);

    assert.ok(
      reserve.every(id => !used.has(id)),
    );
  });

  await test('Fallback when fresh stock is exhausted', async () => {
    const ids = await service.select({
      language: 'fr',
      count: 20,
      preferExcludeIds: candidates.map(q => q.id),
    });

    assert.equal(ids.length, 20);
    assert.equal(new Set(ids).size, 20);
  });

  console.log('\n=== DISTRIBUTION EXAMPLE ===');

  const sample = await service.select({
    language: 'fr',
    count: 20,
  });

  console.table(
    distribution(sample, 'categoryId'),
  );

  console.table(
    distribution(sample, 'difficulty'),
  );

  console.log('\n=== TEST SUMMARY ===');
  console.log(`Passed: ${passed}/9`);
  console.log('Database writes: 0');
  console.log('OpenAI API calls: 0');
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
