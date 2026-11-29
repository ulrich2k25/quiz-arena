import { Injectable } from '@nestjs/common';

import type {
  RuntimeGameState,
} from '../types/game-state.js';

import {
  GameScoringService,
} from './game-scoring.service.js';

@Injectable()
export class GameStateService {
  constructor(
    private readonly scoring: GameScoringService,
  ) {}

  toPublicState(state: RuntimeGameState) {
    const currentQuestion =
      state.questions[state.currentQuestionIndex];

    const showQuestion =
      state.phase === 'BUZZ_OPEN' ||
      state.phase === 'ANSWERING' ||
      state.phase === 'ROUND_RESULT';

    const showResult =
      state.phase === 'ROUND_RESULT';

    const finished =
      state.phase === 'FINISHED';

    return {
      roomCode: state.roomCode,
      mode: state.mode,
      phase: state.phase,
      version: state.version,
      matchId: state.matchId,

      regularQuestionCount:
        state.regularQuestionCount ?? state.questions.length,

      tieBreak: state.tieBreak
        ? {
            roundNumber: state.tieBreak.roundNumber,
            eligiblePlayerIds: [
              ...state.tieBreak.eligiblePlayerIds,
            ],
          }
        : null,

      isPaused: Boolean(state.pause),
      pausedRemainingMs:
        state.pause?.remainingMs ?? null,
      resumeAt:
        state.pause?.resumeAt ?? null,

      questionNumber: showQuestion
        ? state.currentQuestionIndex + 1
        : null,

      totalQuestions: state.questions.length,

      serverTime: Date.now(),
      phaseStartedAt: state.phaseStartedAt,
      phaseEndsAt: state.phaseEndsAt,

      buzzTimeSeconds: state.buzzTimeSeconds,
      answerTimeSeconds: state.answerTimeSeconds,

      activePlayerId: state.activePlayerId,

      attemptedPlayerIds: [
        ...state.attemptedPlayerIds,
      ],

      question: showQuestion && currentQuestion
        ? {
            id: currentQuestion.gameQuestionId,
            text: currentQuestion.text,
            category: currentQuestion.category,
            difficulty: currentQuestion.difficulty,

            options: currentQuestion.options.map(
              option => ({
                id: option.id,
                text: option.text,
              }),
            ),
          }
        : null,

      leaderboard: this.scoring.getLeaderboard(
        state.players,
      ),

      roundResult: showResult && state.roundResult
        ? {
            ...state.roundResult,
            selectedOptionId:
              state.roundResult.isCorrect === true
                ? state.roundResult.selectedOptionId
                : null,
          }
        : null,

      winners: finished && state.mode !== 'SOLO_TRAINING'
        ? this.scoring.getWinners(state.players)
        : [],

      startedAt: state.startedAt,
      finishedAt: state.finishedAt,
    };
  }
}
