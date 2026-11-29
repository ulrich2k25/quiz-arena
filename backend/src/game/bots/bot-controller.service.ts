import { Injectable } from '@nestjs/common';
import { randomInt } from 'node:crypto';

import {
  BotIntelligenceService,
} from './bot-intelligence.service.js';

import {
  BotSchedulerService,
  type ScheduledBotAction,
} from './bot-scheduler.service.js';

import type {
  RuntimeGameState,
} from '../types/game-state.js';

export interface BotActionCallbacks {
  buzz: (action: ScheduledBotAction) => void;
  answer: (
    action: ScheduledBotAction,
    optionId: string,
  ) => void;
}

@Injectable()
export class BotControllerService {
  constructor(
    private readonly intelligence: BotIntelligenceService,
    private readonly scheduler: BotSchedulerService,
  ) {}

  synchronize(
    state: RuntimeGameState,
    callbacks: BotActionCallbacks,
  ): void {
    this.scheduler.cancelRoom(state.roomId);

    if (
      state.phase !== 'BUZZ_OPEN' &&
      state.phase !== 'ANSWERING'
    ) {
      return;
    }

    const question =
      state.questions[state.currentQuestionIndex];

    if (!question || state.phaseEndsAt === null) {
      return;
    }

    const now = Date.now();

    if (now >= state.phaseEndsAt) {
      return;
    }

    if (state.phase === 'BUZZ_OPEN') {
      const eligibleBots = state.players.filter(
        player =>
          player.type === 'BOT' &&
          player.isConnected &&
          player.botProfileId &&
          !state.attemptedPlayerIds.includes(player.id) &&
          (
            !state.tieBreak ||
            state.tieBreak.eligiblePlayerIds.includes(player.id)
          ),
      );

      if (eligibleBots.length === 0) return;

      const remainingMs = state.phaseEndsAt - now;

      if (remainingMs < 700) return;

      const minimumBuzzCount = Math.min(
        ...eligibleBots.map(player => player.buzzCount),
      );

      // Weighted random selection.
      // Less active bots receive a higher probability.
      const candidates = eligibleBots.map(player => ({
        player,
        weight: Math.max(
          1,
          Math.round(
            1000 / Math.pow(
              1 + player.buzzCount - minimumBuzzCount,
              2,
            ),
          ),
        ),
      }));

      const totalWeight = candidates.reduce(
        (total, candidate) => total + candidate.weight,
        0,
      );

      let draw = randomInt(0, totalWeight);

      let selected = candidates[candidates.length - 1]!.player;

      for (const candidate of candidates) {
        if (draw < candidate.weight) {
          selected = candidate.player;
          break;
        }

        draw -= candidate.weight;
      }

      const profile = this.intelligence.getProfile(
        selected.botProfileId!,
      );

      const reopened =
        state.attemptedPlayerIds.length > 0;

      const availableMs =
        state.buzzTimeSeconds * 1000;

      const reactionTime =
        this.intelligence.getReactionTime(
          profile,
          question.difficulty,
          availableMs,
          question.text.length,
        );

      const desiredDelay = reopened
        ? randomInt(2200, 5001) *
          Math.min(1, availableMs / 15000)
        : reactionTime;

      const minimumDelay = Math.min(
        remainingMs - 350,
        reopened ? 1200 : 2500,
      );

      const delay = Math.max(
        minimumDelay,
        Math.min(
          remainingMs - 350,
          desiredDelay,
        ),
      );

      const executeAt = now + delay;

      if (executeAt >= state.phaseEndsAt) return;

      this.scheduler.schedule({
        roomId: state.roomId,
        playerId: selected.id,
        gameQuestionId: question.gameQuestionId,
        phaseVersion: state.version,
        type: 'BUZZ',
        executeAt,
      }, callbacks.buzz);

      return;
    }

    const activePlayer = state.players.find(
      player => player.id === state.activePlayerId,
    );

    if (
      !activePlayer ||
      activePlayer.type !== 'BOT' ||
      !activePlayer.botProfileId ||
      !activePlayer.isConnected
    ) {
      return;
    }

    const profile = this.intelligence.getProfile(
      activePlayer.botProfileId,
    );

    const answerTime =
      this.intelligence.getAnswerTime(
        profile,
        question.difficulty,
        state.answerTimeSeconds * 1000,
      );

    const executeAt =
      (state.phaseStartedAt ?? now) + answerTime;

    if (executeAt >= state.phaseEndsAt) {
      return;
    }

    const optionId = this.intelligence.chooseAnswer(
      profile,
      question.difficulty,
      question.categorySlug,
      question.options,
    );

    this.scheduler.schedule({
      roomId: state.roomId,
      playerId: activePlayer.id,
      gameQuestionId: question.gameQuestionId,
      phaseVersion: state.version,
      type: 'ANSWER',
      executeAt: Math.max(now, executeAt),
    }, action => {
      callbacks.answer(action, optionId);
    });
  }

  cancelRoom(roomId: string): void {
    this.scheduler.cancelRoom(roomId);
  }
}
