import {
  Injectable,
  ConflictException,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';

import {
  GameRuntimeService,
} from './game-runtime.service.js';

import {
  GameTransitionService,
} from './game-transition.service.js';

import {
  GameScoringService,
} from './game-scoring.service.js';

import {
  GAME_RULES,
} from '../config/game-rules.js';

@Injectable()
export class GameAnswerService {
  constructor(
    private readonly runtime: GameRuntimeService,
    private readonly transitions: GameTransitionService,
    private readonly scoring: GameScoringService,
  ) {}

  answer(
    roomId: string,
    playerId: string,
    gameQuestionId: string,
    optionId: string,
  ) {
    const state = this.runtime.get(roomId);

    if (state.phase !== 'ANSWERING') {
      throw new ConflictException(
        'ANSWER_NOT_AVAILABLE',
      );
    }

    if (state.activePlayerId !== playerId) {
      throw new ConflictException(
        'NOT_YOUR_TURN',
      );
    }

    const now = Date.now();

    if (
      state.phaseEndsAt === null ||
      now >= state.phaseEndsAt
    ) {
      throw new ConflictException(
        'ANSWER_TIME_EXPIRED',
      );
    }

    const question =
      state.questions[state.currentQuestionIndex];

    if (
      !question ||
      question.gameQuestionId !== gameQuestionId
    ) {
      throw new ConflictException(
        'QUESTION_CHANGED',
      );
    }

    const player = state.players.find(
      item => item.id === playerId,
    );

    if (!player || !player.isConnected) {
      throw new NotFoundException(
        'PLAYER_NOT_AVAILABLE',
      );
    }

    const option = question.options.find(
      item => item.id === optionId,
    );

    if (!option) {
      throw new BadRequestException(
        'INVALID_ANSWER_OPTION',
      );
    }

    const correctOption = question.options.find(
      item => item.isCorrect,
    );

    if (!correctOption) {
      throw new ConflictException(
        'NO_CORRECT_OPTION',
      );
    }

    const answerTimeMs = Math.max(
      0,
      now - (state.phaseStartedAt ?? now),
    );

    const points = this.scoring.calculatePoints(
      question.difficulty,
      option.isCorrect,
    );

    if (option.isCorrect) {
      player.correctAnswers++;
      player.score += points;

      this.transitions.showRoundResult(state, {
        playerId,
        correctOptionId: correctOption.id,
        selectedOptionId: option.id,
        isCorrect: true,
        points,
        explanation: question.explanation,
        reason: 'CORRECT_ANSWER',
      });

    } else {
      player.incorrectAnswers++;

      const remainingPlayers = state.players.filter(
        item =>
          item.isConnected &&
          (
            !state.tieBreak ||
            state.tieBreak.eligiblePlayerIds.includes(item.id)
          ) &&
          !state.attemptedPlayerIds.includes(item.id),
      );

      if (
        GAME_RULES.ALLOW_SECOND_CHANCE &&
        remainingPlayers.length > 0
      ) {
        this.transitions.reopenBuzz(state);

      } else {
        this.transitions.showRoundResult(state, {
          playerId,
          correctOptionId: correctOption.id,
          selectedOptionId: option.id,
          isCorrect: false,
          points: 0,
          explanation: question.explanation,
          reason: 'ALL_PLAYERS_FAILED',
        });
      }
    }

    return {
      accepted: true,
      roomCode: state.roomCode,
      gameQuestionId,
      playerId,
      nickname: player.nickname,
      selectedOptionId: option.id,
      isCorrect: option.isCorrect,
      points,
      score: player.score,
      answerTimeMs,
      answeredAt: now,
      phase: state.phase,
      version: state.version,
    };
  }
}
