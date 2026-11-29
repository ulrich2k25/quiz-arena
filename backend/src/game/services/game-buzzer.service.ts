import {
  Injectable,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';

import {
  GameRuntimeService,
} from './game-runtime.service.js';

import {
  GameTransitionService,
} from './game-transition.service.js';

@Injectable()
export class GameBuzzerService {
  constructor(
    private readonly runtime: GameRuntimeService,
    private readonly transitions: GameTransitionService,
  ) {}

  buzz(
    roomId: string,
    playerId: string,
    gameQuestionId: string,
  ) {
    const state = this.runtime.get(roomId);

    if (state.phase !== 'BUZZ_OPEN') {
      throw new ConflictException(
        'BUZZ_NOT_AVAILABLE',
      );
    }

    const question =
      state.questions[state.currentQuestionIndex];

    if (!question) {
      throw new NotFoundException(
        'NO_ACTIVE_QUESTION',
      );
    }

    if (question.gameQuestionId !== gameQuestionId) {
      throw new ConflictException(
        'QUESTION_CHANGED',
      );
    }

    const player = state.players.find(
      item => item.id === playerId,
    );

    if (!player || !player.isConnected) {
      throw new ConflictException(
        'PLAYER_NOT_AVAILABLE',
      );
    }

    if (
      state.tieBreak &&
      !state.tieBreak.eligiblePlayerIds.includes(playerId)
    ) {
      throw new ConflictException(
        'TIE_BREAK_PLAYER_NOT_ELIGIBLE',
      );
    }

    if (state.attemptedPlayerIds.includes(playerId)) {
      throw new ConflictException(
        'PLAYER_ALREADY_ATTEMPTED',
      );
    }

    const now = Date.now();

    if (
      state.phaseEndsAt === null ||
      now >= state.phaseEndsAt
    ) {
      throw new ConflictException(
        'BUZZ_TIME_EXPIRED',
      );
    }

    const reactionTimeMs = Math.max(
      0,
      now - (state.buzzOpenedAt ?? now),
    );

    this.transitions.openAnswer(
      state,
      playerId,
    );

    player.buzzCount++;
    player.totalReactionTimeMs += reactionTimeMs;

    return {
      accepted: true,
      roomCode: state.roomCode,
      gameQuestionId: question.gameQuestionId,
      playerId: player.id,
      nickname: player.nickname,
      color: player.color,
      reactionTimeMs,
      buzzedAt: now,
      answerDeadline: state.phaseEndsAt,
      version: state.version,
    };
  }
}
