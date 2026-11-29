import { Injectable } from '@nestjs/common';

import type {
  GamePhase,
} from '../types/game-state.js';

export interface GameTimeoutResult {
  roomCode: string;
  previousPhase: GamePhase;
  phase: GamePhase;
  version: number;
  phaseEndsAt: number | null;
}

import {
  GameRuntimeService,
} from './game-runtime.service.js';

import {
  GameTransitionService,
} from './game-transition.service.js';

import {
  GAME_RULES,
} from '../config/game-rules.js';

@Injectable()
export class GameTimeoutService {
  constructor(
    private readonly runtime: GameRuntimeService,
    private readonly transitions: GameTransitionService,
  ) {}

  handleTimeout(
    roomId: string,
    expectedVersion: number,
  ): GameTimeoutResult | null {
    const state = this.runtime.find(roomId);

    if (!state) {
      return null;
    }

    if (state.version !== expectedVersion) {
      return null;
    }

    if (
      state.phaseEndsAt === null ||
      Date.now() < state.phaseEndsAt
    ) {
      return null;
    }

    const previousPhase = state.phase;

    if (state.phase === 'COUNTDOWN') {
      this.transitions.openQuestion(state);

    } else if (state.phase === 'ROUND_RESULT') {
      this.transitions.nextQuestion(state);

    } else if (
      state.phase === 'BUZZ_OPEN' ||
      state.phase === 'ANSWERING'
    ) {
      const question =
        state.questions[state.currentQuestionIndex];

      if (!question) {
        throw new Error('NO_ACTIVE_QUESTION');
      }

      const correctOption = question.options.find(
        option => option.isCorrect,
      );

      if (!correctOption) {
        throw new Error('NO_CORRECT_OPTION');
      }

      if (state.phase === 'ANSWERING') {
        const activePlayer = state.players.find(
          player => player.id === state.activePlayerId,
        );

        if (
          activePlayer &&
          state.mode !== 'SOLO_TRAINING'
        ) {
          activePlayer.incorrectAnswers++;
        }

        const remainingPlayers = state.players.filter(
          player =>
            player.isConnected &&
            (
              !state.tieBreak ||
              state.tieBreak.eligiblePlayerIds.includes(player.id)
            ) &&
            !state.attemptedPlayerIds.includes(player.id),
        );

        if (
          GAME_RULES.ALLOW_SECOND_CHANCE &&
          remainingPlayers.length > 0
        ) {
          this.transitions.reopenBuzz(state);

        } else {
          this.transitions.showRoundResult(state, {
            playerId: state.activePlayerId,
            correctOptionId: correctOption.id,
            selectedOptionId: null,
            isCorrect: false,
            points: 0,
            explanation: question.explanation,
            reason: 'ALL_PLAYERS_FAILED',
          });
        }

      } else {
        this.transitions.showRoundResult(state, {
          playerId: null,
          correctOptionId: correctOption.id,
          selectedOptionId: null,
          isCorrect: null,
          points: 0,
          explanation: question.explanation,
          reason: 'BUZZ_TIMEOUT',
        });
      }

    } else {
      return null;
    }

    return {
      roomCode: state.roomCode,
      previousPhase,
      phase: state.phase,
      version: state.version,
      phaseEndsAt: state.phaseEndsAt,
    };
  }
}
