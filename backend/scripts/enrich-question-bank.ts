import 'dotenv/config';

import {
  mkdirSync,
  existsSync,
  writeFileSync,
  appendFileSync,
} from 'node:fs';

import { join } from 'node:path';

const reviewDirectory = join(
  process.cwd(),
  'data',
  'question-reviews',
);

import { ConfigService } from '@nestjs/config';

import {
  PrismaService,
} from '../src/prisma/prisma.service.js';

import {
  QuestionGeneratorService,
} from '../src/questions/services/question-generator.service.js';

import {
  QuestionBankService,
} from '../src/questions/services/question-bank.service.js';

import {
  QuestionReviewService,
} from '../src/questions/services/question-review.service.js';

const args = process.argv.slice(2);

function argument(name: string, fallback: string) {
  return args.find(
    value => value.startsWith(`--${name}=`),
  )?.split('=')[1] ?? fallback;
}

const execute = args.includes('--execute');
const approve = args.includes('--approve-reviewed');

const target = Number(argument('target', '20'));
const maxCalls = Number(argument('max-calls', '2'));

const maxBudget = Number(
  argument('max-budget-usd', '0.25'),
);

const maxInputTokens = Number(
  argument('max-input-tokens', '100000'),
);

const maxOutputTokens = Number(
  argument('max-output-tokens', '100000'),
);

const prices = {
  'gpt-4.1-mini': { input: 0.40, output: 1.60 },
  'gpt-5.4-mini': { input: 0.75, output: 4.50 },
};

function getPrice(model: string) {
  for (const [name, price] of Object.entries(prices)) {
    if (model === name || model.startsWith(name + '-')) {
      return price;
    }
  }

  throw new Error('UNKNOWN_MODEL_PRICING: ' + model);
}

function estimateCost(
  model: string,
  input: number,
  output: number,
): number {
  const price = getPrice(model);

  return (
    input * price.input +
    output * price.output
  ) / 1_000_000;
}

const requestedLanguage = argument('language', 'all');
const requestedCategory = argument('category', 'all');

const languages = ['fr', 'en', 'de'] as const;

const difficulties = [
  'EASY',
  'MEDIUM',
  'HARD',
] as const;

type Language = typeof languages[number];
type Difficulty = typeof difficulties[number];

async function main() {
  if (
    !Number.isInteger(target) ||
    target < 1 ||
    target > 500 ||
    !Number.isInteger(maxCalls) ||
    maxCalls < 1 ||
    maxCalls > 100
  ) {
    throw new Error('INVALID_CONFIGURATION');
  }

  if (
    requestedLanguage !== 'all' &&
    !languages.some(
      language => language === requestedLanguage,
    )
  ) {
    throw new Error('INVALID_LANGUAGE');
  }

  if (
    !Number.isFinite(maxBudget) ||
    maxBudget <= 0 ||
    !Number.isSafeInteger(maxInputTokens) ||
    maxInputTokens <= 0 ||
    !Number.isSafeInteger(maxOutputTokens) ||
    maxOutputTokens <= 0
  ) {
    throw new Error('INVALID_BUDGET_CONFIGURATION');
  }

  const config = new ConfigService();

  const generatorModel = config.get<string>(
    'OPENAI_QUIZ_MODEL',
    'gpt-4.1-mini',
  );

  const reviewerModel = config.get<string>(
    'OPENAI_REVIEW_MODEL',
    'gpt-4.1-mini',
  );

  let estimatedSpent = 0;
  let reservedCost = 0;
  let reservedInput = 0;
  let reservedOutput = 0;

  const usageLog = join(
    process.cwd(),
    'data',
    'question-reviews',
    'usage.jsonl',
  );
  const prisma = new PrismaService(config);

  let calls = 0;

  const usageByModel = new Map<
    string,
    {
      calls: number;
      inputTokens: number;
      outputTokens: number;
    }
  >();
  let inputTokens = 0;
  let outputTokens = 0;

  let generated = 0;
  let approved = 0;
  let archived = 0;
  let revisionRequired = 0;

  function reserveRequest(
    model: string,
    estimatedInput: number,
    outputLimit: number,
  ): boolean {
    const cost = estimateCost(
      model,
      estimatedInput,
      outputLimit,
    );

    if (
      estimatedSpent + reservedCost + cost > maxBudget ||
      inputTokens + reservedInput + estimatedInput > maxInputTokens ||
      outputTokens + reservedOutput + outputLimit > maxOutputTokens
    ) {
      console.log('BUDGET LIMIT: request skipped');
      return false;
    }

    appendFileSync(
      usageLog,
      JSON.stringify({
        type: 'reservation',
        timestamp: new Date().toISOString(),
        model,
        estimatedInput,
        outputLimit,
        estimatedCostUsd: cost,
      }) + '\\n',
    );

    reservedCost += cost;
    reservedInput += estimatedInput;
    reservedOutput += outputLimit;

    return true;
  }

  function recordUsage(
    model: string,
    usage?: {
      input_tokens: number;
      output_tokens: number;
    },
  ) {
    if (!usage) {
      throw new Error('MISSING_API_USAGE');
    }

    const cost = estimateCost(
      model,
      usage.input_tokens,
      usage.output_tokens,
    );

    estimatedSpent += cost;

    appendFileSync(
      usageLog,
      JSON.stringify({
        type: 'usage',
        timestamp: new Date().toISOString(),
        model,
        inputTokens: usage.input_tokens,
        outputTokens: usage.output_tokens,
        estimatedCostUsd: cost,
      }) + '\\n',
    );

    reservedCost = 0;
    reservedInput = 0;
    reservedOutput = 0;

    inputTokens += usage.input_tokens;
    outputTokens += usage?.output_tokens ?? 0;

    const current = usageByModel.get(model) ?? {
      calls: 0,
      inputTokens: 0,
      outputTokens: 0,
    };

    current.calls++;
    current.inputTokens += usage?.input_tokens ?? 0;
    current.outputTokens += usage?.output_tokens ?? 0;

    usageByModel.set(model, current);
  }

  try {
    await prisma.$connect();

    const categories =
      await prisma.category.findMany({
        where: {
          isActive: true,

          ...(requestedLanguage !== 'all'
            ? { language: requestedLanguage }
            : {}),

          ...(requestedCategory !== 'all'
            ? { slug: requestedCategory }
            : {}),
        },

        orderBy: [
          { language: 'asc' },
          { slug: 'asc' },
        ],
      });

    if (categories.length === 0) {
      throw new Error('NO_MATCHING_CATEGORIES');
    }

    const plan: {
      categoryId: string;
      category: string;
      language: Language;
      difficulty: Difficulty;
      approved: number;
      drafts: number;
      missing: number;
    }[] = [];

    for (const category of categories) {
      if (
        !languages.some(
          value => value === category.language,
        )
      ) continue;

      for (const difficulty of difficulties) {
        const where = {
          categoryId: category.id,
          language: category.language,
          difficulty,
        };

        const [approvedCount, draftCount] =
          await Promise.all([
            prisma.question.count({
              where: {
                ...where,
                status: 'APPROVED',
              },
            }),

            prisma.question.count({
              where: {
                ...where,
                status: 'DRAFT',
              },
            }),
          ]);

        plan.push({
          categoryId: category.id,
          category: category.slug,
          language: category.language as Language,
          difficulty,
          approved: approvedCount,
          drafts: draftCount,
          missing: Math.max(
            0,
            target - approvedCount,
          ),
        });
      }
    }

    console.log('\n=== GENERATION PLAN ===\n');

    console.table(plan.map(item => ({
      language: item.language,
      category: item.category,
      difficulty: item.difficulty,
      approved: item.approved,
      drafts: item.drafts,
      missing: item.missing,
    })));

    console.log(
      'Total missing:',
      plan.reduce(
        (sum, item) => sum + item.missing,
        0,
      ),
    );

    console.log('Target per combination:', target);
    console.log('API call limit:', maxCalls);
    console.log('Estimated budget USD:', maxBudget);
    console.log('Input token budget:', maxInputTokens);
    console.log('Output token budget:', maxOutputTokens);

    if (!execute) {
      console.log(
        '\nDRY RUN: no API calls, no database writes.',
      );
      return;
    }

    mkdirSync(reviewDirectory, {
      recursive: true,
    });

    const generator =
      new QuestionGeneratorService(config);

    const bank = new QuestionBankService(
      prisma,
      generator,
    );

    const reviewer =
      new QuestionReviewService(config);

    for (const item of plan) {
      if (calls >= maxCalls) break;
      if (item.missing === 0) continue;

      const scope = {
        categoryId: item.categoryId,
        language: item.language,
        difficulty: item.difficulty,
      };

      const existingDrafts =
        await prisma.question.findMany({
          where: {
            ...scope,
            status: 'DRAFT',
          },
          select: { id: true },
          orderBy: { createdAt: 'asc' },
        });

      let draftIds = existingDrafts
        .filter(question =>
          !existsSync(
            join(
              reviewDirectory,
              `${question.id}.json`,
            ),
          ),
        )
        .slice(0, Math.min(20, item.missing))
        .map(question => question.id);

      if (draftIds.length === 0) {
        const remaining = maxCalls - calls;

        if (remaining < 2) break;

        console.log(
          '\nGENERATING:',
          item.language,
          item.category,
          item.difficulty,
        );

        const count = Math.min(20, item.missing);

        if (!reserveRequest(
          generatorModel,
          8000,
          600 + count * 500,
        )) break;

        calls++;

        const result = await bank.generateAndSave({
          category: item.category,
          language: item.language,
          difficulty: item.difficulty,
          count: Math.min(20, item.missing),
        });

        recordUsage(result.model, result.usage);
        generated += result.savedCount;

        const newDrafts =
          await prisma.question.findMany({
            where: {
              generationBatchId: result.batchId,
              status: 'DRAFT',
            },
            select: { id: true },
          });

        draftIds = newDrafts.map(
          question => question.id,
        );
      }

      if (
        draftIds.length === 0 ||
        calls >= maxCalls
      ) continue;

      const questions =
        await prisma.question.findMany({
          where: {
            id: { in: draftIds },
            status: 'DRAFT',
          },
          include: {
            category: true,
            options: {
              orderBy: { position: 'asc' },
            },
          },
        });

      if (questions.length === 0) continue;

      console.log(
        'REVIEWING:',
        questions.length,
        'questions',
      );

      const reviewInputEstimate =
        8000 + Buffer.byteLength(
          JSON.stringify(questions),
          'utf8',
        );

      if (!reserveRequest(
        reviewerModel,
        reviewInputEstimate,
        800 + questions.length * 600,
      )) break;

      calls++;

      const review = await reviewer.review(
        questions.map(question => ({
          id: question.id,
          text: question.text,
          explanation: question.explanation,
          language: question.language,
          difficulty: question.difficulty,
          category: question.category.name,
          options: question.options.map(option => ({
            text: option.text,
            isCorrect: option.isCorrect,
          })),
        })),
      );

      recordUsage(review.model, review.usage);

      console.log(
        JSON.stringify(review.reviews, null, 2),
      );

      for (const result of review.reviews) {
        const report = {
          ...result,
          model: review.model,
          reviewedAt: new Date().toISOString(),
        };

        if (
          result.verdict === 'REVISE' ||
          approve
        ) {
          writeFileSync(
            join(
              reviewDirectory,
              `${result.questionId}.json`,
            ),
            JSON.stringify(report, null, 2),
          );
        }

        if (result.verdict === 'PASS' && approve) {
          const updated =
            await prisma.question.updateMany({
              where: {
                id: result.questionId,
                status: 'DRAFT',
              },
              data: {
                status: 'APPROVED',
              },
            });

          approved += updated.count;

        } else if (
          result.verdict === 'REJECT' &&
          approve
        ) {
          const updated =
            await prisma.question.updateMany({
              where: {
                id: result.questionId,
                status: 'DRAFT',
              },
              data: {
                status: 'ARCHIVED',
              },
            });

          archived += updated.count;

        } else if (result.verdict === 'REVISE') {
          revisionRequired++;
        }
      }

      console.log({
        calls,
        generated,
        approved,
        archived,
        revisionRequired,
        inputTokens,
        outputTokens,
      });
    }

  } finally {
    console.log('\n=== EXECUTION SUMMARY ===\n');

    console.table([{
      apiCalls: calls,
      generated,
      approved,
      archived,
      revisionRequired,
      inputTokens,
      outputTokens,
      totalTokens: inputTokens + outputTokens,
      estimatedCostUsd: estimatedSpent.toFixed(6),
      unresolvedReservationUsd: reservedCost.toFixed(6),
      estimatedBudgetUsd: maxBudget,
    }]);

    console.log('\\n=== USAGE BY MODEL ===\\n');

    console.table(
      [...usageByModel.entries()].map(
        ([model, usage]) => ({
          model,
          ...usage,
        }),
      ),
    );

    await prisma.$disconnect();
  }
}

main().catch(error => {
  console.error(
    'QUESTION BANK ENRICHMENT FAILED:',
    error.message,
  );

  process.exitCode = 1;
});
