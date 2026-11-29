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
  preferExcludeIds?: string[];
  allowPartial?: boolean;
}

type Difficulty = 'EASY' | 'MEDIUM' | 'HARD';

interface QuestionCandidate {
  id: string;
  categoryId: string;
  difficulty: Difficulty;
}

interface QuestionBucket {
  categoryId: string;
  difficulty: Difficulty;
  fresh: QuestionCandidate[];
  previouslySelected: QuestionCandidate[];
}

@Injectable()
export class QuestionSelectionService {
  constructor(
    private readonly prisma: PrismaService,
  ) {}

  private shuffle<T>(items: T[]): T[] {
    const result = [...items];

    for (let i = result.length - 1; i > 0; i--) {
      const j = randomInt(i + 1);

      [result[i], result[j]] =
        [result[j], result[i]];
    }

    return result;
  }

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
        categoryId: true,
        difficulty: true,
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

    const previousIds = new Set(
      input.preferExcludeIds ?? [],
    );

    const buckets = new Map<string, QuestionBucket>();

    for (const candidate of candidates) {
      const key =
        `${candidate.categoryId}:${candidate.difficulty}`;

      let bucket = buckets.get(key);

      if (!bucket) {
        bucket = {
          categoryId: candidate.categoryId,
          difficulty: candidate.difficulty,
          fresh: [],
          previouslySelected: [],
        };

        buckets.set(key, bucket);
      }

      if (previousIds.has(candidate.id)) {
        bucket.previouslySelected.push(candidate);
      } else {
        bucket.fresh.push(candidate);
      }
    }

    for (const bucket of buckets.values()) {
      bucket.fresh = this.shuffle(bucket.fresh);

      bucket.previouslySelected = this.shuffle(
        bucket.previouslySelected,
      );
    }

    const selected: string[] = [];

    const categoryCounts = new Map<string, number>();
    const difficultyCounts = new Map<string, number>();
    const bucketCounts = new Map<string, number>();

    const increment = (
      counts: Map<string, number>,
      key: string,
    ) => {
      counts.set(key, (counts.get(key) ?? 0) + 1);
    };

    while (selected.length < input.count) {
      const available = [...buckets.values()].filter(
        bucket =>
          bucket.fresh.length > 0 ||
          bucket.previouslySelected.length > 0,
      );

      if (!available.length) {
        break;
      }

      const freshAvailable = available.filter(
        bucket => bucket.fresh.length > 0,
      );

      const useFresh = freshAvailable.length > 0;

      const eligible = this.shuffle(
        useFresh ? freshAvailable : available,
      );

      eligible.sort((a, b) => {
        const categoryDifference =
          (categoryCounts.get(a.categoryId) ?? 0) -
          (categoryCounts.get(b.categoryId) ?? 0);

        if (categoryDifference !== 0) {
          return categoryDifference;
        }

        const difficultyDifference =
          (difficultyCounts.get(a.difficulty) ?? 0) -
          (difficultyCounts.get(b.difficulty) ?? 0);

        if (difficultyDifference !== 0) {
          return difficultyDifference;
        }

        return (
          (bucketCounts.get(
            `${a.categoryId}:${a.difficulty}`,
          ) ?? 0) -
          (bucketCounts.get(
            `${b.categoryId}:${b.difficulty}`,
          ) ?? 0)
        );
      });

      const bucket = eligible[0];

      const candidate = useFresh
        ? bucket.fresh.pop()
        : bucket.previouslySelected.pop();

      if (!candidate) {
        throw new Error(
          'QUESTION_SELECTION_INCONSISTENT',
        );
      }

      selected.push(candidate.id);

      increment(
        categoryCounts,
        candidate.categoryId,
      );

      increment(
        difficultyCounts,
        candidate.difficulty,
      );

      increment(
        bucketCounts,
        `${candidate.categoryId}:${candidate.difficulty}`,
      );
    }

    return this.shuffle(selected);
  }
}
