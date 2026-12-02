import {
  Injectable,
  OnModuleDestroy,
  OnModuleInit,
  Logger,
} from '@nestjs/common';

import { EventEmitter } from 'node:events';

import type { CreateRoomDto } from '../../rooms/dto/create-room.dto.js';

import {
  GamePersistenceService,
} from './game-persistence.service.js';

import {
  GamePersistenceQueueService,
} from './game-persistence-queue.service.js';

import type {
  GameAttempt,
} from '../types/game-attempt.js';

import {
  GameAttemptService,
} from './game-attempt.service.js';

import {
  BotControllerService,
} from '../bots/bot-controller.service.js';

import type {
  ScheduledBotAction,
} from '../bots/bot-scheduler.service.js';

import {
  GameInitializationService,
} from './game-initialization.service.js';

import {
  GameRuntimeService,
} from './game-runtime.service.js';

import {
  GameTransitionService,
} from './game-transition.service.js';

import {
  GameTimerService,
} from './game-timer.service.js';

import {
  GameTimeoutService,
} from './game-timeout.service.js';

import {
  GameBuzzerService,
} from './game-buzzer.service.js';

import {
  GameAnswerService,
} from './game-answer.service.js';

import {
  GameStateService,
} from './game-state.service.js';

@Injectable()
export class GameEngineService implements OnModuleInit, OnModuleDestroy {
  private readonly events = new EventEmitter();

  private readCapacity(
    name: string,
    fallback: number,
  ): number {
    const value = Number(
      process.env[name] ?? fallback,
    );

    if (
      !Number.isSafeInteger(value) ||
      value < 1 ||
      value > 10000
    ) {
      throw new Error(`INVALID_${name}`);
    }

    return value;
  }

  private readonly maxActiveGames =
    this.readCapacity('MAX_ACTIVE_GAMES', 50);

  private readonly maxConcurrentStarts =
    this.readCapacity('MAX_CONCURRENT_STARTS', 5);

  private readonly maxStoredGames =
    this.readCapacity('MAX_STORED_GAMES', 200);


  private readonly logger = new Logger(
    GameEngineService.name,
  );

  private cleanupInterval?: ReturnType<typeof setInterval>;
  private cleanupRunning = false;

  private readonly abandonedSince =
    new Map<string, number>();

  private readonly cancellingRooms =
    new Set<string>();



  private readonly startingRooms =
    new Set<string>();

  constructor(
    private readonly initialization: GameInitializationService,
    private readonly runtime: GameRuntimeService,
    private readonly transitions: GameTransitionService,
    private readonly timers: GameTimerService,
    private readonly timeouts: GameTimeoutService,
    private readonly buzzer: GameBuzzerService,
    private readonly answers: GameAnswerService,
    private readonly gameState: GameStateService,
    private readonly botController: BotControllerService,
    private readonly attempts: GameAttemptService,
    private readonly persistence: GamePersistenceService,
    private readonly persistenceQueue: GamePersistenceQueueService,
  ) {}

  onEvent(
    listener: (
      roomId: string,
      event: string,
      payload: unknown,
    ) => void,
  ): () => void {
    this.events.on('game-event', listener);

    return () => {
      this.events.off('game-event', listener);
    };
  }

  private emit(
    roomId: string,
    event: string,
    payload: unknown,
  ): void {
    this.events.emit(
      'game-event',
      roomId,
      event,
      payload,
    );
  }

  private publishState(roomId: string): void {
    const state = this.runtime.get(roomId);

    this.emit(
      roomId,
      'game:state',
      this.gameState.toPublicState(state),
    );
  }

  getState(roomId: string) {
    return this.gameState.toPublicState(
      this.runtime.get(roomId),
    );
  }

  hasGame(roomId: string): boolean {
    return this.runtime.has(roomId);
  }

  updatePlayerPresence(
    roomId: string,
    playerId: string,
    isConnected: boolean,
  ): void {
    const state = this.runtime.find(roomId);

    if (!state) {
      return;
    }

    const player = state.players.find(
      item => item.id === playerId,
    );

    if (!player || player.isConnected === isConnected) {
      return;
    }

    player.isConnected = isConnected;

    if (isConnected && player.type === 'HUMAN') {
      this.abandonedSince.delete(roomId);
    }

    this.publishState(roomId);
  }

  pause(roomId: string) {
    if (this.cancellingRooms.has(roomId)) {
      throw new Error('GAME_CANCELLATION_IN_PROGRESS');
    }

    const state = this.runtime.get(roomId);

    if (state.pause) {
      throw new Error('GAME_ALREADY_PAUSED');
    }

    if (
      state.phase === 'LOBBY' ||
      state.phase === 'FINISHED' ||
      state.phaseEndsAt === null
    ) {
      throw new Error('PAUSE_NOT_AVAILABLE');
    }

    const now = Date.now();

    if (now >= state.phaseEndsAt) {
      throw new Error('PHASE_ALREADY_EXPIRED');
    }

    state.pause = {
      pausedAt: now,
      remainingMs: state.phaseEndsAt - now,
      originalPhaseStartedAt: state.phaseStartedAt,
      originalBuzzOpenedAt: state.buzzOpenedAt,
      resumeAt: null,
    };

    state.phaseEndsAt = null;
    state.version++;

    this.timers.cancel(roomId);
    this.botController.cancelRoom(roomId);

    this.publishState(roomId);

    return this.getState(roomId);
  }

  resume(roomId: string) {
    if (this.cancellingRooms.has(roomId)) {
      throw new Error('GAME_CANCELLATION_IN_PROGRESS');
    }

    const state = this.runtime.get(roomId);
    const pause = state.pause;

    if (!pause) {
      throw new Error('GAME_NOT_PAUSED');
    }

    if (pause.resumeAt !== null) {
      throw new Error('RESUME_ALREADY_SCHEDULED');
    }

    pause.resumeAt = Date.now() + 3000;
    state.version++;

    const expectedVersion = state.version;

    this.timers.schedule(
      roomId,
      pause.resumeAt,
      () => {
        const current = this.runtime.find(roomId);

        if (
          !current ||
          current.version !== expectedVersion ||
          !current.pause
        ) {
          return;
        }

        const savedPause = current.pause;
        const now = Date.now();

        const pausedDuration =
          now - savedPause.pausedAt;

        current.phaseStartedAt =
          savedPause.originalPhaseStartedAt === null
            ? null
            : savedPause.originalPhaseStartedAt +
              pausedDuration;

        current.buzzOpenedAt =
          savedPause.originalBuzzOpenedAt === null
            ? null
            : savedPause.originalBuzzOpenedAt +
              pausedDuration;

        current.phaseEndsAt =
          now + savedPause.remainingMs;

        this.attempts.shiftPendingAttempt(
          roomId,
          pausedDuration,
        );

        current.pause = null;
        current.version++;

        this.scheduleNextTransition(roomId);
        this.publishState(roomId);
      },
    );

    this.publishState(roomId);

    return this.getState(roomId);
  }

  async start(roomId: string) {
    return this.startMatch(roomId, false);
  }

  async replay(roomId: string) {
    return this.startMatch(roomId, true);
  }

  async reconfigure(
    roomId: string,
    configuration: CreateRoomDto,
    beforeStart?: () => Promise<void>,
  ) {
    return this.startMatch(
      roomId,
      true,
      configuration,
      beforeStart,
    );
  }

  private async startMatch(
    roomId: string,
    replay: boolean,
    configuration?: CreateRoomDto,
    beforeStart?: () => Promise<void>,
  ) {
    if (this.cancellingRooms.has(roomId)) {
      throw new Error('GAME_CANCELLATION_IN_PROGRESS');
    }

    if (this.startingRooms.has(roomId)) {
      throw new Error('MATCH_START_IN_PROGRESS');
    }

    if (
      this.startingRooms.size >=
      this.maxConcurrentStarts
    ) {
      throw new Error('SERVER_BUSY');
    }

    if (
      this.runtime.getActiveGameCount() +
      this.startingRooms.size >=
      this.maxActiveGames
    ) {
      throw new Error('SERVER_CAPACITY_REACHED');
    }

    if (
      !this.runtime.has(roomId) &&
      this.runtime.getStoredGameCount() +
      this.startingRooms.size >=
      this.maxStoredGames
    ) {
      throw new Error('SERVER_MEMORY_CAPACITY_REACHED');
    }

    this.startingRooms.add(roomId);

    try {
      if (replay) {
        const previous = this.runtime.find(roomId);

        if (previous && previous.phase !== 'FINISHED') {
          throw new Error('GAME_NOT_FINISHED');
        }

        try {
          await this.persistenceQueue.flush(roomId);
        } catch (error) {
          if (
            !(error instanceof Error) ||
            error.message !== 'PERSISTENCE_JOBS_FAILED'
          ) {
            throw error;
          }

          const retried =
            this.persistenceQueue.retryFailed(roomId);

          if (retried === 0) {
            throw error;
          }

          await this.persistenceQueue.flush(roomId);
        }

        this.timers.cancel(roomId);
        this.attempts.clearRoom(roomId);
      }

      const state =
        await this.initialization.initialize(
          roomId,
          replay,
          configuration,
        );

      if (beforeStart) {
        await beforeStart();
      }

      this.transitions.startCountdown(state);

      this.scheduleNextTransition(roomId);

      this.publishState(roomId);

      return this.getState(roomId);

    } finally {
      this.startingRooms.delete(roomId);
    }
  }

  buzz(
    roomId: string,
    playerId: string,
    gameQuestionId: string,
  ) {
    if (this.runtime.get(roomId).pause) {
      throw new Error('GAME_PAUSED');
    }

    const result = this.buzzer.buzz(
      roomId,
      playerId,
      gameQuestionId,
    );

    this.attempts.registerBuzz(
      roomId,
      gameQuestionId,
      playerId,
      result.buzzedAt,
      result.reactionTimeMs,
    );

    this.scheduleNextTransition(roomId);

    this.emit(
      roomId,
      'game:buzz-accepted',
      result,
    );

    this.publishState(roomId);

    return result;
  }

  answer(
    roomId: string,
    playerId: string,
    gameQuestionId: string,
    optionId: string,
  ) {
    if (this.runtime.get(roomId).pause) {
      throw new Error('GAME_PAUSED');
    }

    const result = this.answers.answer(
      roomId,
      playerId,
      gameQuestionId,
      optionId,
    );

    const attempt = this.attempts.completeAttempt(
      roomId,
      gameQuestionId,
      playerId,
      result.selectedOptionId,
      result.isCorrect,
      result.points,
      result.answeredAt,
    );

    this.persistAttempt(attempt);

    this.persistCompletedQuestion(roomId);

    this.scheduleNextTransition(roomId);

    this.emit(
      roomId,
      'game:answer-result',
      {
        ...result,
        selectedOptionId: result.isCorrect
          ? result.selectedOptionId
          : null,
      },
    );

    this.publishState(roomId);

    return result;
  }

  private persistCompletedQuestion(
    roomId: string,
  ): void {
    const state = this.runtime.get(roomId);

    if (state.phase !== 'ROUND_RESULT') {
      return;
    }

    const question =
      state.questions[state.currentQuestionIndex];

    if (!question) {
      return;
    }

    const gameQuestionId = question.gameQuestionId;

    this.persistenceQueue.enqueue(
      roomId,
      `question-completed:${gameQuestionId}`,
      () => this.persistence.completeQuestion(
        gameQuestionId,
      ),
    );
  }

  private persistFinishedGame(
    roomId: string,
  ): void {
    const state = this.runtime.get(roomId);

    if (state.phase !== 'FINISHED') {
      return;
    }

    const snapshot = structuredClone(state);

    this.persistenceQueue.enqueue(
      roomId,
      `game-finished:${snapshot.matchId}`,
      async () => {
        await this.persistence.finishGame(snapshot);

        this.attempts.clearRoom(roomId);
      },
    );
  }

  private persistAttempt(
    attempt: GameAttempt,
  ): void {
    const answeredAt = attempt.answeredAt;
    const isCorrect = attempt.isCorrect;

    if (
      answeredAt === null ||
      isCorrect === null
    ) {
      return;
    }

    const input = {
      playerId: attempt.playerId,
      gameQuestionId: attempt.gameQuestionId,
      selectedOptionId: attempt.selectedOptionId,
      isCorrect,
      points: attempt.points,
      reactionTimeMs: attempt.reactionTimeMs,
      answerTimeMs: attempt.answerTimeMs,
      buzzedAt: attempt.buzzedAt,
      answeredAt,
    };

    this.persistenceQueue.enqueue(
      attempt.roomId,
      `answer:${attempt.gameQuestionId}:${attempt.playerId}`,
      () => this.persistence.saveAnswer(input),
    );
  }

  private isBotActionValid(
    action: ScheduledBotAction,
  ): boolean {
    const state = this.runtime.find(action.roomId);

    if (
      !state ||
      state.version !== action.phaseVersion ||
      state.phaseEndsAt === null ||
      Date.now() >= state.phaseEndsAt
    ) {
      return false;
    }

    const question =
      state.questions[state.currentQuestionIndex];

    if (
      !question ||
      question.gameQuestionId !== action.gameQuestionId
    ) {
      return false;
    }

    const player = state.players.find(
      item => item.id === action.playerId,
    );

    if (
      !player ||
      player.type !== 'BOT' ||
      !player.isConnected
    ) {
      return false;
    }

    if (action.type === 'BUZZ') {
      return (
        state.phase === 'BUZZ_OPEN' &&
        !state.attemptedPlayerIds.includes(player.id)
      );
    }

    return (
      state.phase === 'ANSWERING' &&
      state.activePlayerId === player.id
    );
  }

  private synchronizeBots(roomId: string): void {
    const state = this.runtime.get(roomId);

    this.botController.synchronize(state, {
      buzz: action => {
        if (!this.isBotActionValid(action)) {
          return;
        }

        this.buzz(
          action.roomId,
          action.playerId,
          action.gameQuestionId,
        );
      },

      answer: (action, optionId) => {
        if (!this.isBotActionValid(action)) {
          return;
        }

        this.answer(
          action.roomId,
          action.playerId,
          action.gameQuestionId,
          optionId,
        );
      },
    });
  }

  private scheduleNextTransition(
    roomId: string,
    synchronizeBots = true,
  ): void {
    this.timers.cancel(roomId);

    const state = this.runtime.get(roomId);

    if (synchronizeBots) {
      this.synchronizeBots(roomId);
    }

    if (
      state.phase === 'FINISHED' ||
      state.phaseEndsAt === null
    ) {
      return;
    }

    const expectedVersion = state.version;
    const deadline = state.phaseEndsAt;

    this.timers.schedule(
      roomId,
      deadline,
      () => {
        const previousState = this.runtime.find(roomId);

        const expiredAttempt =
          previousState?.phase === 'ANSWERING' &&
          previousState.activePlayerId
            ? {
                playerId: previousState.activePlayerId,
                gameQuestionId:
                  previousState.questions[
                    previousState.currentQuestionIndex
                  ]?.gameQuestionId,
                answeredAt: previousState.phaseEndsAt,
              }
            : null;

        const previousQuestionCount =
          previousState?.questions.length ?? 0;

        const result = this.timeouts.handleTimeout(
          roomId,
          expectedVersion,
        );

        const currentState = this.runtime.find(roomId);

        if (
          result &&
          currentState?.tieBreak &&
          currentState.questions.length > previousQuestionCount
        ) {
          const question = currentState.questions[
            currentState.currentQuestionIndex
          ];

          if (question) {
            const input = {
              id: question.gameQuestionId,
              roomId: currentState.roomId,
              matchId: currentState.matchId,
              questionId: question.id,
              position: currentState.currentQuestionIndex,
            };

            this.persistenceQueue.enqueue(
              roomId,
              `tie-break:${question.gameQuestionId}`,
              () => this.persistence.saveTieBreakQuestion(input),
            );
          }
        }

        if (!result) {
          const current = this.runtime.find(roomId);

          if (
            current &&
            current.version === expectedVersion &&
            current.phaseEndsAt !== null
          ) {
            this.scheduleNextTransition(
              roomId,
              false,
            );
          }

          return;
        }

        if (
          result.previousPhase === 'ANSWERING' &&
          expiredAttempt &&
          expiredAttempt.gameQuestionId &&
          expiredAttempt.answeredAt !== null
        ) {
          const attempt = this.attempts.completeAttempt(
            roomId,
            expiredAttempt.gameQuestionId,
            expiredAttempt.playerId,
            null,
            false,
            0,
            expiredAttempt.answeredAt,
          );

          this.persistAttempt(attempt);
        }

        this.persistCompletedQuestion(roomId);

        this.scheduleNextTransition(roomId);

        this.emit(
          roomId,
          'game:phase-changed',
          result,
        );

        this.publishState(roomId);

        if (result.phase === 'FINISHED') {
          this.persistFinishedGame(roomId);

          this.emit(
            roomId,
            'game:finished',
            this.getState(roomId),
          );
        }
      },
    );
  }

  onModuleInit(): void {
    this.cleanupInterval = setInterval(() => {
      void this.cleanupFinishedGames().catch(
        error => this.logger.error(
          'Runtime cleanup failed',
          error,
        ),
      );
    }, 60_000);

    this.cleanupInterval.unref();
  }

  private async cleanupFinishedGames(): Promise<void> {
    if (this.cleanupRunning) return;

    this.cleanupRunning = true;

    try {
      await this.cleanupAbandonedGames();

      const maximumAgeMs = 24 * 60 * 60 * 1000;

      const roomIds =
        this.runtime.getExpiredFinishedRoomIds(
          maximumAgeMs,
        );

      for (const roomId of roomIds) {
        if (this.startingRooms.has(roomId)) continue;

        const previous = this.runtime.find(roomId);

        try {
          await this.persistenceQueue.flush(roomId);
        } catch {
          this.logger.warn(
            'Runtime cleanup skipped: pending persistence errors',
          );
          continue;
        }

        if (
          this.startingRooms.has(roomId) ||
          this.runtime.find(roomId) !== previous ||
          !this.runtime
            .getExpiredFinishedRoomIds(maximumAgeMs)
            .includes(roomId)
        ) {
          continue;
        }

        this.timers.cancel(roomId);
        this.botController.cancelRoom(roomId);
        this.attempts.clearRoom(roomId);
        this.runtime.remove(roomId);
      }
    } finally {
      this.cleanupRunning = false;
    }
  }

  private async cleanupAbandonedGames(): Promise<void> {
    const now = Date.now();
    const timeoutMs = 2 * 60 * 60 * 1000;

    for (const state of this.runtime.getAllGames()) {
      const roomId = state.roomId;

      const hasConnectedHuman = state.players.some(
        player =>
          player.type === 'HUMAN' &&
          player.isConnected,
      );

      if (
        state.phase === 'FINISHED' ||
        !state.pause ||
        state.pause.resumeAt !== null ||
        hasConnectedHuman
      ) {
        this.abandonedSince.delete(roomId);
        continue;
      }

      const since = this.abandonedSince.get(roomId);

      if (since === undefined) {
        this.abandonedSince.set(roomId, now);
        continue;
      }

      if (
        now - since < timeoutMs ||
        this.startingRooms.has(roomId) ||
        this.cancellingRooms.has(roomId)
      ) {
        continue;
      }

      this.cancellingRooms.add(roomId);

      try {
        await this.persistenceQueue.flush(roomId);

        const current = this.runtime.find(roomId);

        if (
          current !== state ||
          !current.pause ||
          current.pause.resumeAt !== null ||
          current.players.some(
            player =>
              player.type === 'HUMAN' &&
              player.isConnected,
          ) ||
          this.abandonedSince.get(roomId) !== since
        ) {
          continue;
        }

        await this.persistence.cancelGame(
          roomId,
          state.matchId,
        );

        this.timers.cancel(roomId);
        this.botController.cancelRoom(roomId);
        this.attempts.clearRoom(roomId);
        this.runtime.remove(roomId);

        this.abandonedSince.delete(roomId);

        this.emit(roomId, 'game:cancelled', {
          roomCode: state.roomCode,
          serverTime: Date.now(),
        });

        this.logger.log('Abandoned game cancelled');

      } catch (error) {
        this.logger.error(
          'Abandoned game cleanup failed',
          error,
        );
      } finally {
        this.cancellingRooms.delete(roomId);
      }
    }

    for (const roomId of this.abandonedSince.keys()) {
      if (!this.runtime.has(roomId)) {
        this.abandonedSince.delete(roomId);
      }
    }
  }

  onModuleDestroy(): void {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
    }


    this.timers.cancelAll();
    this.events.removeAllListeners();
  }
}
