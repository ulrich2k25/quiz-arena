import 'dotenv/config';

import { ConfigService } from '@nestjs/config';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { PrismaService } from '../src/prisma/prisma.service.js';

import {
  QuestionReviewSchema,
} from '../src/questions/schemas/question-review.schema.js';

import {
  QuestionReviewService,
} from '../src/questions/services/question-review.service.js';

import {
  QuestionRevisionService,
} from '../src/questions/services/question-revision.service.js';

import {
  isDuplicateQuestion,
} from '../src/questions/validators/duplicate.validator.js';

import {
  validateQuestion,
} from '../src/questions/validators/question.validator.js';

const args = process.argv.slice(2);

const execute = args.includes('--execute');

function argument(name: string, fallback: string) {
  return args.find(
    value => value.startsWith(`--${name}=`),
  )?.split('=')[1] ?? fallback;
}

const limit = Number(argument('limit', '5'));
const language = argument('language', 'all');
const maxBudget = Number(
  argument('max-budget-usd', '0.25'),
);

const reviewDirectory = join(
  process.cwd(),
  'data',
  'question-reviews',
);

async function main() {
  if (
    !Number.isInteger(limit) ||
    limit < 1 ||
    limit > 20 ||
    !['all', 'fr', 'en', 'de'].includes(language) ||
    !Number.isFinite(maxBudget) ||
    maxBudget <= 0
  ) {
    throw new Error('INVALID_CONFIGURATION');
  }

  const config = new ConfigService();
  const prisma = new PrismaService(config);

  try {
    await prisma.$connect();

    const drafts = await prisma.question.findMany({
      where: {
        status: 'DRAFT',
        ...(language !== 'all' ? { language } : {}),
      },
      include: {
        category: true,
        options: {
          orderBy: { position: 'asc' },
        },
      },
      orderBy: { createdAt: 'asc' },
    });

    const candidates = drafts.flatMap(question => {
      const file = join(
        reviewDirectory,
        `${question.id}.json`,
      );

      if (!existsSync(file)) return [];

      try {
        const parsed = QuestionReviewSchema.safeParse(
          JSON.parse(readFileSync(file, 'utf8')),
        );

        if (
          !parsed.success ||
          parsed.data.verdict !== 'REVISE' ||
          parsed.data.questionId !== question.id
        ) return [];

        return [{
          question: {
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
          },
          review: parsed.data,
        }];

      } catch {
        return [];
      }
    }).slice(0, limit);

    console.log('\n=== REVISION PLAN ===');

    console.table(candidates.map(item => ({
      id: item.question.id,
      language: item.question.language,
      category: item.question.category,
      difficulty: item.question.difficulty,
      question: item.question.text,
    })));

    console.log('Total drafts:', drafts.length);
    console.log('Selected for revision:', candidates.length);
    console.log('Estimated budget USD:', maxBudget);

    if (!execute) {
      console.log(
        'DRY RUN: no API calls, no database writes.',
      );
      return;
    }

    if (!candidates.length) return;

    const model = config.get<string>(
      'OPENAI_REVIEW_MODEL',
      'gpt-5.4-mini',
    );

    if (model !== 'gpt-5.4-mini') {
      throw new Error('UNSUPPORTED_REVISION_MODEL_PRICING');
    }

    const estimateCost = (
      input: number,
      output: number,
    ) => (
      input * 0.75 + output * 4.50
    ) / 1_000_000;

    const revisionEstimate = estimateCost(
      8000 + Buffer.byteLength(
        JSON.stringify(candidates), 'utf8',
      ),
      800 + candidates.length * 700,
    );

    if (revisionEstimate > maxBudget) {
      console.log('BUDGET LIMIT: revision skipped');
      return;
    }

    const reviser = new QuestionRevisionService(config);
    const reviewer = new QuestionReviewService(config);

    const revised = await reviser.revise(candidates);

    if (!revised.usage) {
      throw new Error('MISSING_REVISION_USAGE');
    }

    let estimatedCost = estimateCost(
      revised.usage.input_tokens,
      revised.usage.output_tokens,
    );

    const corrected = revised.revisions.map(revision => {
      const original = candidates.find(
        item => item.question.id === revision.questionId,
      )!.question;

      return {
        ...original,
        ...revision.correctedQuestion,
      };
    });

    if (!corrected.length) return;

    const reviewEstimate = estimateCost(
      8000 + Buffer.byteLength(
        JSON.stringify(corrected), 'utf8',
      ),
      800 + corrected.length * 600,
    );

    if (estimatedCost + reviewEstimate > maxBudget) {
      console.log('BUDGET LIMIT: final review skipped');
      console.log('Estimated cost USD:', estimatedCost);
      return;
    }

    const finalReview = await reviewer.review(corrected);

    if (!finalReview.usage) {
      throw new Error('MISSING_REVIEW_USAGE');
    }

    estimatedCost += estimateCost(
      finalReview.usage.input_tokens,
      finalReview.usage.output_tokens,
    );

    let approved = 0;
    let skipped = 0;

    for (const review of finalReview.reviews) {
      if (review.verdict !== 'PASS') {
        skipped++;
        continue;
      }

      const question = revised.revisions.find(
        item => item.questionId === review.questionId,
      )?.correctedQuestion;

      const original = candidates.find(
        item => item.question.id === review.questionId,
      )?.question;

      if (
        !question ||
        !original ||
        !validateQuestion(question).valid
      ) {
        skipped++;
        continue;
      }

      const saved = await prisma.$transaction(async tx => {
        const current = await tx.question.findUnique({
          where: { id: review.questionId },
          include: {
            options: {
              orderBy: { position: 'asc' },
            },
          },
        });

        if (
          !current ||
          current.status !== 'DRAFT' ||
          current.text !== original.text ||
          current.explanation !== original.explanation ||
          current.difficulty !== original.difficulty ||
          current.language !== original.language ||
          JSON.stringify(current.options.map(option => ({
            text: option.text,
            isCorrect: option.isCorrect,
          }))) !== JSON.stringify(original.options)
        ) return false;

        const used = await tx.gameQuestion.count({
          where: { questionId: current.id },
        });

        if (used > 0) return false;

        const existing = await tx.question.findMany({
          where: {
            language: original.language,
            id: { not: current.id },
          },
          select: { text: true },
        });

        if (isDuplicateQuestion(
          question.text,
          existing.map(item => item.text),
        )) return false;

        await tx.answerOption.deleteMany({
          where: { questionId: current.id },
        });

        await tx.question.update({
          where: { id: current.id },
          data: {
            text: question.text.trim(),
            explanation: question.explanation.trim(),
            difficulty: review.recommendedDifficulty,
            status: 'APPROVED',
            options: {
              create: question.options.map(
                (option, position) => ({
                  text: option.text.trim(),
                  isCorrect: option.isCorrect,
                  position,
                }),
              ),
            },
          },
        });

        return true;
      }, {
        isolationLevel: 'Serializable',
        timeout: 30000,
      });

      if (saved) {
        approved++;

        console.log('APPROVED:', question.text);
      } else {
        skipped++;
      }
    }

    console.log('\n=== REVISION SUMMARY ===');

    console.table([{
      selected: candidates.length,
      revised: revised.revisedCount,
      approved,
      skipped,
      estimatedCostUsd: estimatedCost.toFixed(6),
    }]);

  } finally {
    await prisma.$disconnect();
  }
}

main().catch(error => {
  console.error('REVISION FAILED:', error.message);
  process.exitCode = 1;
});
