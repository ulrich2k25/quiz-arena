import { Injectable } from '@nestjs/common';

import {
  PrismaService,
} from '../../prisma/prisma.service.js';

import {
  QuestionGeneratorService,
  type GenerateQuestionsInput,
} from './question-generator.service.js';

import {
  isDuplicateQuestion,
} from '../validators/duplicate.validator.js';

@Injectable()
export class QuestionBankService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly generator: QuestionGeneratorService,
  ) {}

  async generateAndSave(
    input: GenerateQuestionsInput,
  ) {
    if (
      !Number.isInteger(input.count) ||
      input.count < 1 ||
      input.count > 20
    ) {
      throw new Error('INVALID_GENERATION_COUNT');
    }

    const category = await this.prisma.category.findUnique({
      where: {
        slug_language: {
          slug: input.category,
          language: input.language,
        },
      },
    });

    if (!category || !category.isActive) {
      throw new Error('CATEGORY_NOT_AVAILABLE');
    }

    const batch = await this.prisma.generationBatch.create({
      data: {
        topic: category.name,
        language: input.language,
        difficulty: input.difficulty,
        requestedCount: input.count,
        status: 'RUNNING',
      },
    });

    try {
      const result = await this.generator.generate({
        ...input,
        category: category.name,
      });

      return await this.prisma.$transaction(async tx => {
        const existingQuestions = await tx.question.findMany({
          where: {
            language: input.language,
          },
          select: {
            text: true,
          },
        });

        const knownTexts = existingQuestions.map(
          question => question.text,
        );

        let savedCount = 0;
        let duplicateCount = 0;

        for (const question of result.questions) {
          if (isDuplicateQuestion(question.text, knownTexts)) {
            duplicateCount++;
            continue;
          }

          await tx.question.create({
            data: {
              text: question.text.trim(),
              explanation: question.explanation.trim(),
              language: input.language,
              difficulty: question.difficulty,
              status: 'DRAFT',
              source: 'AI',
              categoryId: category.id,
              generationBatchId: batch.id,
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

          knownTexts.push(question.text);
          savedCount++;
        }

        await tx.generationBatch.update({
          where: {
            id: batch.id,
          },
          data: {
            model: result.model,
            generatedCount: savedCount,
            status: 'COMPLETED',
            completedAt: new Date(),
          },
        });

        return {
          batchId: batch.id,
          model: result.model,
          category: category.name,
          language: input.language,
          difficulty: input.difficulty,
          requestedCount: input.count,
          generatedCount: result.generatedCount,
          savedCount,
          duplicateCount,
          rejectedCount: result.rejectedCount,
          usage: result.usage,
        };
      }, {
        isolationLevel: 'Serializable',
        timeout: 60000,
      });

    } catch (error) {
      await this.prisma.generationBatch.update({
        where: {
          id: batch.id,
        },
        data: {
          status: 'FAILED',
          errorMessage: 'GENERATION_OR_PERSISTENCE_FAILED',
          completedAt: new Date(),
        },
      });

      throw error;
    }
  }
}
