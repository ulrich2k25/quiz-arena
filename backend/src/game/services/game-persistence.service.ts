import { Injectable } from '@nestjs/common';

import {
  PrismaService,
} from '../../prisma/prisma.service.js';

import type {
  RuntimeGameState,
} from '../types/game-state.js';

export interface PersistAnswerInput {
  playerId: string;
  gameQuestionId: string;
  selectedOptionId: string | null;
  isCorrect: boolean;
  points: number;
  reactionTimeMs: number | null;
  answerTimeMs: number | null;
  buzzedAt: number | null;
  answeredAt: number;
}

@Injectable()
export class GamePersistenceService {
  constructor(
    private readonly prisma: PrismaService,
  ) {}

  async saveAnswer(input: PersistAnswerInput) {
    return this.prisma.playerAnswer.upsert({
      where: {
        playerId_gameQuestionId: {
          playerId: input.playerId,
          gameQuestionId: input.gameQuestionId,
        },
      },
      create: {
        playerId: input.playerId,
        gameQuestionId: input.gameQuestionId,
        answerOptionId: input.selectedOptionId,
        isCorrect: input.isCorrect,
        points: input.points,
        reactionTimeMs: input.reactionTimeMs,
        answerTimeMs: input.answerTimeMs,
        buzzedAt: input.buzzedAt === null
          ? null
          : new Date(input.buzzedAt),
        answeredAt: new Date(input.answeredAt),
      },
      update: {},
    });
  }

  async saveTieBreakQuestion(input: {
    id: string;
    roomId: string;
    matchId: string;
    questionId: string;
    position: number;
  }) {
    return this.prisma.gameQuestion.upsert({
      where: {
        id: input.id,
      },
      create: {
        ...input,
        status: 'PENDING',
      },
      update: {},
    });
  }

  async completeQuestion(
    gameQuestionId: string,
  ) {
    return this.prisma.gameQuestion.updateMany({
      where: {
        id: gameQuestionId,
        status: {
          not: 'COMPLETED',
        },
      },
      data: {
        status: 'COMPLETED',
        finishedAt: new Date(),
      },
    });
  }

  async cancelGame(
    roomId: string,
    matchId: string,
  ): Promise<void> {
    const finishedAt = new Date();

    await this.prisma.$transaction(async tx => {
      await tx.gameMatch.updateMany({
        where: {
          id: matchId,
          roomId,
          status: 'IN_PROGRESS',
        },
        data: {
          status: 'CANCELLED',
          finishedAt,
        },
      });

      await tx.gameRoom.updateMany({
        where: {
          id: roomId,
          status: 'IN_PROGRESS',
        },
        data: {
          status: 'CANCELLED',
          finishedAt,
        },
      });
    });
  }

  async finishGame(
    state: RuntimeGameState,
  ): Promise<void> {
    if (state.phase !== 'FINISHED') {
      throw new Error('GAME_NOT_FINISHED');
    }

    await this.prisma.$transaction(async tx => {
      const rankedPlayers = [...state.players]
        .sort((a, b) => b.score - a.score);

      for (const player of rankedPlayers) {
        const rank =
          rankedPlayers.filter(
            item => item.score > player.score,
          ).length + 1;

        const result = {
          nickname: player.nickname,
          playerType: player.type,
          score: player.score,
          rank,
          correctAnswers: player.correctAnswers,
          incorrectAnswers: player.incorrectAnswers,
          averageReactionTimeMs:
            player.buzzCount > 0
              ? player.totalReactionTimeMs /
                player.buzzCount
              : null,
        };

        await tx.gameMatchResult.upsert({
          where: {
            matchId_playerId: {
              matchId: state.matchId,
              playerId: player.id,
            },
          },
          create: {
            matchId: state.matchId,
            playerId: player.id,
            ...result,
          },
          update: result,
        });
      }

      await tx.gameMatch.update({
        where: {
          id: state.matchId,
          roomId: state.roomId,
        },
        data: {
          status: 'FINISHED',
          finishedAt: new Date(
            state.finishedAt ?? Date.now(),
          ),
        },
      });

      for (const player of state.players) {
        await tx.player.update({
          where: {
            id: player.id,
            roomId: state.roomId,
          },
          data: {
            score: player.score,
          },
        });
      }

      await tx.gameRoom.update({
        where: {
          id: state.roomId,
        },
        data: {
          status: 'FINISHED',
          finishedAt: new Date(
            state.finishedAt ?? Date.now(),
          ),
        },
      });
    }, {
      timeout: 30000,
    });
  }
}
