import {
  Injectable,
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';

import { randomInt, randomUUID } from 'node:crypto';

import { RoomsService } from '../../rooms/rooms.service.js';
import type { CreateRoomDto } from '../../rooms/dto/create-room.dto.js';

import {
  PrismaService,
} from '../../prisma/prisma.service.js';

import {
  QuestionSelectionService,
} from '../../questions/services/question-selection.service.js';

import {
  GameRuntimeService,
} from './game-runtime.service.js';

import {
  GAME_RULES,
} from '../config/game-rules.js';

import type {
  RuntimeGameState,
  GameMode,
  GamePlayerType,
} from '../types/game-state.js';

@Injectable()
export class GameInitializationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly selection: QuestionSelectionService,
    private readonly runtime: GameRuntimeService,
    private readonly roomsService: RoomsService,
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

  private validateParticipants(
    mode: GameMode,
    players: {
      type: GamePlayerType;
      isConnected: boolean;
    }[],
  ): void {
    const humans = players.filter(
      player =>
        player.type === 'HUMAN' &&
        player.isConnected,
    ).length;

    const bots = players.filter(
      player =>
        player.type === 'BOT' &&
        player.isConnected,
    ).length;

    const total = humans + bots;

    if (total > GAME_RULES.MAX_PLAYERS) {
      throw new BadRequestException(
        'TOO_MANY_PLAYERS',
      );
    }

    let valid = false;

    switch (mode) {
      case 'SOLO_TRAINING':
        valid = humans === 1 && bots === 0;
        break;

      case 'SOLO_BATTLE':
        valid = humans === 1 && bots >= 1;
        break;

      case 'LOCAL':
      case 'ONLINE':
        valid = humans >= 2 && bots === 0;
        break;

      case 'HYBRID':
        valid = humans >= 1 && bots >= 1;
        break;
    }

    if (!valid) {
      throw new BadRequestException(
        'INVALID_PARTICIPANTS_FOR_GAME_MODE',
      );
    }
  }

  async initialize(
    roomId: string,
    replay = false,
    configuration?: CreateRoomDto,
  ) {
    const previousState = this.runtime.find(roomId);

    if (
      previousState &&
      (!replay || previousState.phase !== 'FINISHED')
    ) {
      throw new ConflictException(
        'GAME_ALREADY_EXISTS',
      );
    }

    const room = await this.prisma.gameRoom.findUnique({
      where: {
        id: roomId,
      },
      include: {
        players: true,
        categories: true,
      },
    });

    if (!room) {
      throw new NotFoundException(
        'ROOM_NOT_FOUND',
      );
    }

    const expectedStatus =
      replay ? 'FINISHED' : 'WAITING';

    if (room.status !== expectedStatus) {
      throw new ConflictException(
        'ROOM_NOT_WAITING',
      );
    }

    const connectedPlayers = room.players.filter(
      player => player.isConnected,
    );

    if (configuration) {
      if (!replay || configuration.mode !== room.mode) {
        throw new BadRequestException('INVALID_RECONFIGURATION');
      }

      await this.roomsService.validateReconfiguration(configuration);
    } else {
      this.validateParticipants(
        room.mode,
        connectedPlayers,
      );
    }

    const language = configuration?.language ?? room.language;
    const questionCount = configuration?.questionCount ?? room.questionCount;
    const difficulty = configuration
      ? (configuration.difficulty === 'MIXED'
          ? null
          : configuration.difficulty)
      : room.difficulty;

    const categoryIds = configuration?.categoryIds ??
      room.categories.map(category => category.categoryId);

    const buzzTimeSeconds =
      configuration?.buzzTimeSeconds ?? room.buzzTimeSeconds;

    const answerTimeSeconds =
      configuration?.answerTimeSeconds ?? room.answerTimeSeconds;

    const previousQuestions =
      await this.prisma.gameQuestion.findMany({
        where: {
          roomId: room.id,
        },
        select: {
          questionId: true,
        },
        distinct: ['questionId'],
      });

    const previouslySelectedIds = previousQuestions.map(
      question => question.questionId,
    );

    const selectedIds = await this.selection.select({
      language,
      count: questionCount,
      difficulty,
      preferExcludeIds: previouslySelectedIds,
      categoryIds,
    });

    const reserveIds =
      room.mode === 'SOLO_TRAINING'
        ? []
        : await this.selection.select({
            language,
            count: 10,
            difficulty,
            preferExcludeIds: previouslySelectedIds,
            categoryIds,
            excludeIds: selectedIds,
            allowPartial: true,
          });

    const state = await this.prisma.$transaction(async tx => {
      if (configuration) {
        await this.roomsService.reconfigureRoom(
          roomId,
          configuration,
          tx,
        );
      }

      const startedAt = new Date();

      const updatedRoom = await tx.gameRoom.updateMany({
        where: {
          id: room.id,
          status: expectedStatus,
        },
        data: {
          status: 'IN_PROGRESS',
          startedAt,
          finishedAt: null,
        },
      });

      if (updatedRoom.count !== 1) {
        throw new ConflictException(
          'GAME_ALREADY_STARTED',
        );
      }

      const players = await tx.player.findMany({
        where: {
          roomId: room.id,
          isConnected: true,
        },
      });

      this.validateParticipants(
        room.mode,
        players,
      );

      const questions = await tx.question.findMany({
        where: {
          id: { in: selectedIds },
          status: 'APPROVED',
          language,
          category: {
            isActive: true,
          },
        },
        include: {
          category: true,
          options: true,
        },
      });

      if (questions.length !== selectedIds.length) {
        throw new ConflictException(
          'QUESTION_SELECTION_CHANGED',
        );
      }

      const previousMatch =
        await tx.gameMatch.findFirst({
          where: { roomId: room.id },
          orderBy: { number: 'desc' },
          select: { number: true },
        });

      const match = await tx.gameMatch.create({
        data: {
          roomId: room.id,
          number: (previousMatch?.number ?? 0) + 1,
          status: 'IN_PROGRESS',
          startedAt,
        },
      });

      const gameQuestions = [];

      const gameQuestionRows: {
        id: string;
        roomId: string;
        matchId: string;
        questionId: string;
        position: number;
        status: 'PENDING';
      }[] = [];

      const questionsById = new Map(
        questions.map(question => [
          question.id,
          question,
        ]),
      );

      for (const [position, questionId] of selectedIds.entries()) {
        const question = questionsById.get(questionId)!;

        if (
          question.options.length !== 4 ||
          question.options.filter(
            option => option.isCorrect,
          ).length !== 1
        ) {
          throw new BadRequestException(
            'INVALID_QUESTION_OPTIONS',
          );
        }

        const gameQuestion = {
          id: randomUUID(),
          roomId: room.id,
          matchId: match.id,
          questionId,
          position,
          status: 'PENDING' as const,
        };

        gameQuestionRows.push(gameQuestion);

        gameQuestions.push({
          id: question.id,
          gameQuestionId: gameQuestion.id,
          text: question.text,
          explanation: question.explanation,
          category: question.category.name,
          categorySlug: question.category.slug,
          difficulty: question.difficulty,
          options: this.shuffle(
            question.options.map(option => ({
              id: option.id,
              text: option.text,
              isCorrect: option.isCorrect,
            })),
          ),
        });
      }

      await tx.gameQuestion.createMany({
        data: gameQuestionRows,
      });

      await tx.player.updateMany({
        where: {
          roomId: room.id,
        },
        data: {
          score: 0,
        },
      });

      const reserveQuestions = reserveIds.length > 0
        ? await tx.question.findMany({
            where: {
              id: { in: reserveIds },
              status: 'APPROVED',
              language,
              category: { isActive: true },
            },
            include: {
              category: true,
              options: true,
            },
          })
        : [];

      const runtimeState: RuntimeGameState = {
        regularQuestionCount: questionCount,
        tieBreak: null,

        reserveQuestions: this.shuffle(
          reserveQuestions
            .filter(question =>
              question.options.length === 4 &&
              question.options.filter(
                option => option.isCorrect,
              ).length === 1,
            )
            .map(question => ({
            id: question.id,
            text: question.text,
            explanation: question.explanation,
            category: question.category.name,
            categorySlug: question.category.slug,
            difficulty: question.difficulty,
            options: this.shuffle(
              question.options.map(option => ({
                id: option.id,
                text: option.text,
                isCorrect: option.isCorrect,
              })),
            ),
          })),
        ),

        roomId: room.id,
        matchId: match.id,
        roomCode: room.code,
        mode: room.mode,

        phase: 'LOBBY',

        questions: gameQuestions,
        currentQuestionIndex: 0,

        players: players.map(player => ({
          id: player.id,
          nickname: player.nickname,
          color: player.color,
          avatar: player.avatar,
          type: player.type,
          botProfileId: player.botProfileId,
          score: 0,
          isConnected: player.isConnected,
          correctAnswers: 0,
          incorrectAnswers: 0,
          totalReactionTimeMs: 0,
          buzzCount: 0,
        })),

        buzzTimeSeconds,
        answerTimeSeconds,

        phaseStartedAt: null,
        phaseEndsAt: null,
        buzzOpenedAt: null,

        activePlayerId: null,
        attemptedPlayerIds: [],

        roundResult: null,

        startedAt: startedAt.getTime(),
        finishedAt: null,

        version: (previousState?.version ?? 0) + 1,
      };

      return runtimeState;
    }, {
      isolationLevel: 'Serializable',
      timeout: 30000,
    });

    if (previousState) {
      this.runtime.remove(roomId);
    }

    this.runtime.create(state);

    return state;
  }
}
