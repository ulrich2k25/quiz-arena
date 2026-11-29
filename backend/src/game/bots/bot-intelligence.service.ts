import {
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { randomInt } from 'node:crypto';

import {
  BOT_PROFILES,
  type BotProfile,
} from './bot-profiles.js';

import type {
  GameDifficulty,
  GameAnswerOption,
} from '../types/game-state.js';

@Injectable()
export class BotIntelligenceService {
  getProfiles(): BotProfile[] {
    return BOT_PROFILES.map(profile => ({
      ...profile,
      strengths: [...profile.strengths],
    }));
  }

  getProfile(profileId: string): BotProfile {
    const profile = BOT_PROFILES.find(
      item => item.id === profileId,
    );

    if (!profile) {
      throw new NotFoundException(
        'BOT_PROFILE_NOT_FOUND',
      );
    }

    return {
      ...profile,
      strengths: [...profile.strengths],
    };
  }

  private randomBetween(
    min: number,
    max: number,
  ): number {
    return randomInt(
      Math.floor(min),
      Math.floor(max) + 1,
    );
  }

  calculateAccuracy(
    profile: BotProfile,
    difficulty: GameDifficulty,
    categorySlug: string,
  ): number {
    let accuracy = profile.accuracy;

    if (difficulty === 'EASY') {
      accuracy += 0.10;
    }

    if (difficulty === 'HARD') {
      accuracy -= 0.15;
    }

    if (profile.strengths.includes(categorySlug)) {
      accuracy += 0.10;
    }

    return Math.max(
      0.15,
      Math.min(0.98, accuracy),
    );
  }

  getReactionTime(
    profile: BotProfile,
    difficulty: GameDifficulty,
    availableMs = 15000,
    questionLength = 60,
  ): number {
    const baseTime = this.randomBetween(
      profile.minReactionTimeMs,
      profile.maxReactionTimeMs,
    );

    const difficultyMultiplier =
      difficulty === 'HARD'
        ? 1.15
        : 1;

    const readingDelay = Math.min(
      3000,
      Math.max(0, questionLength - 50) * 20,
    );

    const scaledTime =
      (
        baseTime * difficultyMultiplier +
        readingDelay
      ) * Math.min(1, availableMs / 15000);

    const minimum = Math.min(
      4500,
      Math.floor(availableMs * 0.45),
    );

    const maximum = Math.max(
      minimum,
      availableMs - 350,
    );

    return Math.round(
      Math.max(
        minimum,
        Math.min(maximum, scaledTime),
      ),
    );
  }

  getAnswerTime(
    profile: BotProfile,
    difficulty: GameDifficulty,
    availableMs = 10000,
  ): number {
    const baseTime = this.randomBetween(
      profile.minAnswerTimeMs,
      profile.maxAnswerTimeMs,
    );

    const multiplier =
      difficulty === 'HARD'
        ? 1.15
        : 1;

    return Math.round(
      Math.max(
        0,
        Math.min(
          availableMs - 250,
          baseTime * multiplier *
            Math.min(1, availableMs / 10000),
        ),
      ),
    );
  }

  chooseAnswer(
    profile: BotProfile,
    difficulty: GameDifficulty,
    categorySlug: string,
    options: GameAnswerOption[],
  ): string {
    const correctOptions = options.filter(
      option => option.isCorrect,
    );

    const incorrectOptions = options.filter(
      option => !option.isCorrect,
    );

    if (
      correctOptions.length !== 1 ||
      incorrectOptions.length === 0
    ) {
      throw new Error('INVALID_BOT_QUESTION');
    }

    const accuracy = this.calculateAccuracy(
      profile,
      difficulty,
      categorySlug,
    );

    const probability =
      randomInt(0, 10000) / 10000;

    if (probability < accuracy) {
      return correctOptions[0]!.id;
    }

    const index = randomInt(
      0,
      incorrectOptions.length,
    );

    return incorrectOptions[index]!.id;
  }
}
