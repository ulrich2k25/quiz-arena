import { Injectable } from '@nestjs/common';

import type {
  GameDifficulty,
  GamePlayer,
} from '../types/game-state.js';

@Injectable()
export class GameScoringService {
  private readonly pointsByDifficulty: Record<
    GameDifficulty,
    number
  > = {
    EASY: 100,
    MEDIUM: 200,
    HARD: 300,
  };

  calculatePoints(
    difficulty: GameDifficulty,
    isCorrect: boolean,
  ): number {
    if (!isCorrect) {
      return 0;
    }

    return this.pointsByDifficulty[difficulty];
  }

  getAccuracy(player: GamePlayer): number {
    const total =
      player.correctAnswers +
      player.incorrectAnswers;

    if (total === 0) {
      return 0;
    }

    return Math.round(
      (player.correctAnswers / total) * 100,
    );
  }

  getAverageReactionTime(
    player: GamePlayer,
  ): number | null {
    if (player.buzzCount === 0) {
      return null;
    }

    return Math.round(
      player.totalReactionTimeMs / player.buzzCount,
    );
  }

  getLeaderboard(players: GamePlayer[]) {
    const sorted = [...players].sort((a, b) => {
      return b.score - a.score;
    });

    let rank = 0;

    return sorted.map((player, index) => {
      if (
        index === 0 ||
        player.score !== sorted[index - 1].score
      ) {
        rank = index + 1;
      }

      return {
        playerId: player.id,
        nickname: player.nickname,
        color: player.color,
        avatar: player.avatar,
        type: player.type,
        botProfileId: player.botProfileId,
        rank,
        score: player.score,
        correctAnswers: player.correctAnswers,
        incorrectAnswers: player.incorrectAnswers,
        accuracy: this.getAccuracy(player),
        averageReactionTimeMs:
          this.getAverageReactionTime(player),
        isConnected: player.isConnected,
      };
    });
  }

  getWinners(players: GamePlayer[]) {
    return this.getLeaderboard(players).filter(
      player => player.rank === 1,
    );
  }
}
