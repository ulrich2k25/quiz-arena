import { randomUUID } from 'node:crypto';

import {
  Injectable,
  ConflictException,
} from '@nestjs/common';

import {
  GAME_RULES,
} from '../config/game-rules.js';

import type {
  GamePhase,
  RuntimeGameState,
  RoundResult,
} from '../types/game-state.js';

@Injectable()
export class GameTransitionService {

  private setPhase(
    state: RuntimeGameState,
    phase: GamePhase,
    durationMs: number | null,
  ): void {
    const now = Date.now();

    state.phase = phase;
    state.phaseStartedAt = now;

    state.phaseEndsAt = durationMs === null
      ? null
      : now + durationMs;

    state.version++;
  }

  startCountdown(
    state: RuntimeGameState,
  ): void {
    if (state.phase !== 'LOBBY') {
      throw new ConflictException(
        'INVALID_COUNTDOWN_TRANSITION',
      );
    }

    this.setPhase(
      state,
      'COUNTDOWN',
      GAME_RULES.COUNTDOWN_MS,
    );
  }

  openQuestion(
    state: RuntimeGameState,
  ): void {
    if (
      state.phase !== 'COUNTDOWN' &&
      state.phase !== 'ROUND_RESULT'
    ) {
      throw new ConflictException(
        'INVALID_QUESTION_TRANSITION',
      );
    }

    if (!state.questions[state.currentQuestionIndex]) {
      throw new ConflictException(
        'NO_ACTIVE_QUESTION',
      );
    }

    state.activePlayerId = null;
    state.attemptedPlayerIds = [];
    state.roundResult = null;

    this.setPhase(
      state,
      'BUZZ_OPEN',
      state.buzzTimeSeconds * 1000,
    );

    state.buzzOpenedAt = state.phaseStartedAt;
  }

  openAnswer(
    state: RuntimeGameState,
    playerId: string,
  ): void {
    if (state.phase !== 'BUZZ_OPEN') {
      throw new ConflictException(
        'BUZZ_NOT_AVAILABLE',
      );
    }

    if (
      state.phaseEndsAt === null ||
      Date.now() >= state.phaseEndsAt
    ) {
      throw new ConflictException(
        'BUZZ_TIME_EXPIRED',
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

    state.activePlayerId = playerId;
    state.attemptedPlayerIds.push(playerId);

    this.setPhase(
      state,
      'ANSWERING',
      state.answerTimeSeconds * 1000,
    );
  }

  reopenBuzz(
    state: RuntimeGameState,
  ): void {
    if (state.phase !== 'ANSWERING') {
      throw new ConflictException(
        'INVALID_BUZZ_REOPEN_TRANSITION',
      );
    }

    state.activePlayerId = null;

    this.setPhase(
      state,
      'BUZZ_OPEN',
      state.buzzTimeSeconds * 1000,
    );

    state.buzzOpenedAt = state.phaseStartedAt;
  }

  showRoundResult(
    state: RuntimeGameState,
    result: RoundResult,
  ): void {
    if (
      state.phase !== 'ANSWERING' &&
      state.phase !== 'BUZZ_OPEN'
    ) {
      throw new ConflictException(
        'INVALID_RESULT_TRANSITION',
      );
    }

    state.roundResult = result;
    state.activePlayerId = null;

    this.setPhase(
      state,
      'ROUND_RESULT',
      GAME_RULES.ROUND_RESULT_MS,
    );
  }

  nextQuestion(
    state: RuntimeGameState,
  ): void {
    if (state.phase !== 'ROUND_RESULT') {
      throw new ConflictException(
        'INVALID_NEXT_QUESTION_TRANSITION',
      );
    }

    const nextIndex =
      state.currentQuestionIndex + 1;

    if (nextIndex >= state.questions.length) {
      if (state.mode !== 'SOLO_TRAINING') {
        const highestScore = Math.max(
          ...state.players.map(player => player.score),
        );

        const leaders = state.players.filter(
          player => player.score === highestScore,
        );

        if (
          leaders.length > 1 &&
          leaders.some(player => player.isConnected)
        ) {
          const reserve = state.reserveQuestions?.shift();

          if (reserve) {
            state.tieBreak = {
              eligiblePlayerIds:
                leaders.map(player => player.id),
              roundNumber:
                (state.tieBreak?.roundNumber ?? 0) + 1,
            };

            state.questions.push({
              ...reserve,
              gameQuestionId: randomUUID(),
            });

            state.currentQuestionIndex = nextIndex;

            this.openQuestion(state);
            return;
          }
        }
      }

      this.finish(state);
      return;
    }

    state.currentQuestionIndex = nextIndex;

    this.openQuestion(state);
  }

  private finish(
    state: RuntimeGameState,
  ): void {
    state.activePlayerId = null;
    state.attemptedPlayerIds = [];
    state.roundResult = null;
    state.buzzOpenedAt = null;
    state.finishedAt = Date.now();

    this.setPhase(
      state,
      'FINISHED',
      null,
    );
  }
}
