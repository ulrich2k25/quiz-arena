import 'dotenv/config';

import {
  readFileSync,
  readdirSync,
} from 'node:fs';
import { resolve, join } from 'node:path';
import { ConfigService } from '@nestjs/config';
import { z } from 'zod';

import {
  PrismaService,
} from '../src/prisma/prisma.service.js';

import {
  GeneratedQuestionSchema,
} from '../src/questions/schemas/generated-question.schema.js';

import {
  validateQuestion,
} from '../src/questions/validators/question.validator.js';

import {
  isDuplicateQuestion,
} from '../src/questions/validators/duplicate.validator.js';

const QuestionPackSchema = z.object({
  version: z.literal(1),
  language: z.enum(['fr', 'en', 'de']),
  category: z.string().min(1),
  questions: z.array(
    GeneratedQuestionSchema,
  ).min(1).max(1000),
});

const args = process.argv.slice(2);

const execute = args.includes('--execute');
const approve = args.includes('--approve');

const filename = args.find(
  arg => arg.startsWith('--file='),
)?.slice('--file='.length);

const directory = args.find(
  arg => arg.startsWith('--directory='),
)?.slice('--directory='.length);

function findJsonFiles(folder: string): string[] {
  return readdirSync(folder, {
    withFileTypes: true,
  }).flatMap(entry => {
    const fullPath = join(folder, entry.name);

    if (entry.isSymbolicLink()) {
      return [];
    }

    if (entry.isDirectory()) {
      return findJsonFiles(fullPath);
    }

    if (
      entry.isFile() &&
      entry.name.endsWith('.json')
    ) {
      return [fullPath];
    }

    return [];
  }).sort();
}

async function importPack(filename: string) {
  console.log('\n=== PROCESSING PACK ===');
  console.log(filename);

  const pack = QuestionPackSchema.parse(
    JSON.parse(
      readFileSync(resolve(filename), 'utf8'),
    ),
  );

  const prisma = new PrismaService(
    new ConfigService(),
  );

  try {
    await prisma.$connect();

    const category =
      await prisma.category.findUniqueOrThrow({
        where: {
          slug_language: {
            slug: pack.category,
            language: pack.language,
          },
        },
      });

    if (!category.isActive) {
      throw new Error('CATEGORY_NOT_ACTIVE');
    }

    const analyze = (existingTexts: string[]) => {
      const knownTexts = [...existingTexts];

      const accepted: typeof pack.questions = [];

      const rejected: {
        text: string;
        reason: string;
      }[] = [];

      let duplicates = 0;

      for (const question of pack.questions) {
        const validation = validateQuestion(question);

        if (!validation.valid) {
          rejected.push({
            text: question.text,
            reason: validation.errors.join(', '),
          });

          continue;
        }

        if (isDuplicateQuestion(
          question.text,
          knownTexts,
        )) {
          duplicates++;
          continue;
        }

        accepted.push(question);
        knownTexts.push(question.text);
      }

      return {
        accepted,
        rejected,
        duplicates,
      };
    };

    const existing = await prisma.question.findMany({
      where: { language: pack.language },
      select: { text: true },
    });

    const plan = analyze(
      existing.map(question => question.text),
    );

    console.log('\n=== QUESTION IMPORT PLAN ===');

    console.table([{
      language: pack.language,
      category: pack.category,
      submitted: pack.questions.length,
      valid: plan.accepted.length,
      duplicates: plan.duplicates,
      rejected: plan.rejected.length,
      targetStatus: approve ? 'APPROVED' : 'DRAFT',
    }]);

    if (plan.rejected.length > 0) {
      console.table(plan.rejected);
    }

    if (!execute) {
      console.log(
        'DRY RUN: no API calls, no database writes.',
      );

      return;
    }

    const result = await prisma.$transaction(async tx => {
      const currentCategory =
        await tx.category.findUniqueOrThrow({
          where: { id: category.id },
        });

      if (!currentCategory.isActive) {
        throw new Error('CATEGORY_NOT_ACTIVE');
      }

      const currentQuestions =
        await tx.question.findMany({
          where: { language: pack.language },
          select: { text: true },
        });

      const finalPlan = analyze(
        currentQuestions.map(
          question => question.text,
        ),
      );

      let inserted = 0;

      for (const question of finalPlan.accepted) {
        await tx.question.create({
          data: {
            text: question.text.trim(),
            explanation: question.explanation.trim(),
            difficulty: question.difficulty,
            language: pack.language,
            categoryId: category.id,
            source: 'IMPORTED',
            status: approve ? 'APPROVED' : 'DRAFT',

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

        inserted++;
      }

      return {
        inserted,
        duplicates: finalPlan.duplicates,
        rejected: finalPlan.rejected.length,
      };

    }, {
      isolationLevel: 'Serializable',
      timeout: 120000,
    });

    console.log('\n=== IMPORT SUMMARY ===');

    console.table([{
      ...result,
      status: approve ? 'APPROVED' : 'DRAFT',
      apiCalls: 0,
      apiCostUsd: 0,
    }]);

    console.log('QUESTION IMPORT COMPLETED');

  } finally {
    await prisma.$disconnect();
  }
}

async function main() {
  if ((!filename && !directory) ||
      (filename && directory)) {
    throw new Error(
      'SPECIFY_EXACTLY_ONE_FILE_OR_DIRECTORY',
    );
  }

  const files = filename
    ? [resolve(filename)]
    : findJsonFiles(resolve(directory!));

  if (!files.length) {
    throw new Error('NO_JSON_PACKS_FOUND');
  }

  console.log('\n=== BATCH IMPORT PLAN ===');
  console.log('Files:', files.length);
  console.log('Mode:', execute ? 'EXECUTE' : 'DRY RUN');

  // Validate all file formats before importing.
  for (const file of files) {
    QuestionPackSchema.parse(
      JSON.parse(readFileSync(file, 'utf8')),
    );
  }

  let completed = 0;

  for (const file of files) {
    try {
      await importPack(file);
      completed++;
    } catch (error) {
      console.error('PACK FAILED:', file);
      console.error('Completed packs:', completed);
      throw error;
    }
  }

  console.log('\n=== BATCH IMPORT COMPLETED ===');

  console.table([{
    totalPacks: files.length,
    completedPacks: completed,
    mode: execute ? 'EXECUTE' : 'DRY RUN',
    apiCalls: 0,
    apiCostUsd: 0,
  }]);
}

main().catch(error => {
  console.error('IMPORT FAILED:', error.message);
  process.exitCode = 1;
});
