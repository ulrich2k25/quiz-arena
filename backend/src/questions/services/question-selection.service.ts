import {
  Injectable,
  BadRequestException,
} from '@nestjs/common';

import { randomInt } from 'node:crypto';

import {
  PrismaService,
} from '../../prisma/prisma.service.js';

export interface QuestionSelectionInput {
  language: string;
  count: number;
  difficulty?: 'EASY' | 'MEDIUM' | 'HARD' | null;
  categoryIds?: string[];
  excludeIds?: string[];
  allowPartial?: boolean;
}

@Injectable()
export class QuestionSelectionService {
  constructor(
    private readonly prisma: PrismaService,
  ) {}

  async select(input: QuestionSelectionInput) {
    if (
      !Number.isInteger(input.count) ||
      input.count < (input.allowPartial ? 1 : 5) ||
      input.count > 50
    ) {
      throw new BadRequestException(
        'INVALID_QUESTION_COUNT',
      );
    }

    const candidates = await this.prisma.question.findMany({
      where: {
        status: 'APPROVED',
        language: input.language,

        ...(input.excludeIds?.length
          ? { id: { notIn: input.excludeIds } }
          : {}),

        ...(input.difficulty
          ? { difficulty: input.difficulty }
          : {}),

        category: {
          isActive: true,
        },

        ...(input.categoryIds?.length
          ? {
              categoryId: {
                in: input.categoryIds,
              },
            }
          : {}),
      },

      select: {
        id: true,
      },
    });

    if (
      !input.allowPartial &&
      candidates.length < input.count
    ) {
      throw new BadRequestException({
        code: 'INSUFFICIENT_QUESTIONS',
        requested: input.count,
        available: candidates.length,
      });
    }

    const shuffled = [...candidates];

    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = randomInt(i + 1);

      [shuffled[i], shuffled[j]] =
        [shuffled[j], shuffled[i]];
    }

    return shuffled
      .slice(0, input.count)
      .map(question => question.id);
  }
}
