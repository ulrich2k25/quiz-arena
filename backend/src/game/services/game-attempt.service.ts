import {
  Injectable,
  ConflictException,
} from '@nestjs/common';

import type {
  GameAttempt,
} from '../types/game-attempt.js';

@Injectable()
export class GameAttemptService {
  private readonly attempts = new Map<
    string,
    GameAttempt
  >();

  private getKey(
    roomId: string,
    gameQuestionId: string,
    playerId: string,
  ): string {
    return `${roomId}:${gameQuestionId}:${playerId}`;
  }

  registerBuzz(
    roomId: string,
    gameQuestionId: string,
    playerId: string,
    buzzedAt: number,
    reactionTimeMs: number,
  ): GameAttempt {
    const key = this.getKey(
      roomId,
      gameQuestionId,
      playerId,
    );

    if (this.attempts.has(key)) {
      throw new ConflictException(
        'ATTEMPT_ALREADY_EXISTS',
      );
    }

    const attempt: GameAttempt = {
      roomId,
      gameQuestionId,
      playerId,
      buzzedAt,
      reactionTimeMs,
      answeredAt: null,
      answerTimeMs: null,
      selectedOptionId: null,
      isCorrect: null,
      points: 0,
    };

    this.attempts.set(key, attempt);

    return { ...attempt };
  }

  completeAttempt(
    roomId: string,
    gameQuestionId: string,
    playerId: string,
    selectedOptionId: string | null,
    isCorrect: boolean,
    points: number,
    answeredAt: number,
  ): GameAttempt {
    const key = this.getKey(
      roomId,
      gameQuestionId,
      playerId,
    );

    const attempt = this.attempts.get(key);

    if (!attempt) {
      throw new ConflictException(
        'ATTEMPT_NOT_FOUND',
      );
    }

    if (attempt.answeredAt !== null) {
      throw new ConflictException(
        'ATTEMPT_ALREADY_COMPLETED',
      );
    }

    attempt.selectedOptionId = selectedOptionId;
    attempt.isCorrect = isCorrect;
    attempt.points = points;
    attempt.answeredAt = answeredAt;

    attempt.answerTimeMs = Math.max(
      0,
      answeredAt - attempt.buzzedAt,
    );

    return { ...attempt };
  }

  getRoomAttempts(roomId: string): GameAttempt[] {
    return [...this.attempts.values()]
      .filter(attempt => attempt.roomId === roomId)
      .map(attempt => ({ ...attempt }));
  }

  shiftPendingAttempt(
    roomId: string,
    durationMs: number,
  ): void {
    for (const attempt of this.attempts.values()) {
      if (
        attempt.roomId === roomId &&
        attempt.answeredAt === null
      ) {
        attempt.buzzedAt += durationMs;
      }
    }
  }

  clearRoom(roomId: string): void {
    for (const [key, attempt] of this.attempts) {
      if (attempt.roomId === roomId) {
        this.attempts.delete(key);
      }
    }
  }
}
