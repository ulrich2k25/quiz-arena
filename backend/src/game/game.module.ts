import { Module } from '@nestjs/common';
import { RoomsModule } from '../rooms/rooms.module.js';

import {
  GamePersistenceQueueService,
} from './services/game-persistence-queue.service.js';

import {
  GameAttemptService,
} from './services/game-attempt.service.js';

import {
  GamePersistenceService,
} from './services/game-persistence.service.js';

import {
  BotIntelligenceService,
} from './bots/bot-intelligence.service.js';

import {
  BotSchedulerService,
} from './bots/bot-scheduler.service.js';

import {
  BotControllerService,
} from './bots/bot-controller.service.js';

import {
  QuestionSelectionService,
} from '../questions/services/question-selection.service.js';

import {
  GameScoringService,
} from './services/game-scoring.service.js';

import {
  GameStateService,
} from './services/game-state.service.js';

import {
  GameRuntimeService,
} from './services/game-runtime.service.js';

import {
  GameTimerService,
} from './services/game-timer.service.js';

import {
  GameInitializationService,
} from './services/game-initialization.service.js';

import {
  GameTransitionService,
} from './services/game-transition.service.js';

import {
  GameBuzzerService,
} from './services/game-buzzer.service.js';

import {
  GameAnswerService,
} from './services/game-answer.service.js';

import {
  GameTimeoutService,
} from './services/game-timeout.service.js';

import {
  GameEngineService,
} from './services/game-engine.service.js';

@Module({
  imports: [RoomsModule],
  providers: [
    GameAttemptService,
    GamePersistenceService,
    GamePersistenceQueueService,
    BotIntelligenceService,
    BotSchedulerService,
    BotControllerService,
    QuestionSelectionService,
    GameScoringService,
    GameStateService,
    GameRuntimeService,
    GameTimerService,
    GameInitializationService,
    GameTransitionService,
    GameBuzzerService,
    GameAnswerService,
    GameTimeoutService,
    GameEngineService,
  ],
  exports: [
    GameEngineService,
  ],
})
export class GameModule {}
