import { performance } from 'node:perf_hooks';
import assert from 'node:assert/strict';

import {
  GameRuntimeService,
} from '../src/game/services/game-runtime.service.js';

import {
  GameTransitionService,
} from '../src/game/services/game-transition.service.js';

import {
  GameBuzzerService,
} from '../src/game/services/game-buzzer.service.js';

import {
  GameAnswerService,
} from '../src/game/services/game-answer.service.js';

import {
  GameScoringService,
} from '../src/game/services/game-scoring.service.js';

import type {
  RuntimeGameState,
} from '../src/game/types/game-state.js';

const runtime = new GameRuntimeService();
const transitions = new GameTransitionService();
const scoring = new GameScoringService();

const buzzer = new GameBuzzerService(
  runtime,
  transitions,
);

const answers = new GameAnswerService(
  runtime,
  transitions,
  scoring,
);

function createGame(index: number): RuntimeGameState {
  return {
    roomId: `room-${index}`,
    roomCode: `ROOM${index}`,
    matchId: `match-${index}`,
    mode: 'LOCAL',
    phase: 'LOBBY',
    regularQuestionCount: 50,
    reserveQuestions: [],
    tieBreak: null,

    questions: Array.from(
      { length: 50 },
      (_, questionIndex) => ({
        id: `question-${questionIndex}`,
        gameQuestionId: `round-${questionIndex}`,
        text: 'Benchmark question',
        category: 'Science',
        categorySlug: 'science',
        difficulty: 'MEDIUM',
        explanation: 'Benchmark explanation',
        options: [
          {
            id: 'answer-1',
            text: 'A',
            isCorrect: true,
          },
          {
            id: 'answer-2',
            text: 'B',
            isCorrect: false,
          },
          {
            id: 'answer-3',
            text: 'C',
            isCorrect: false,
          },
          {
            id: 'answer-4',
            text: 'D',
            isCorrect: false,
          },
        ],
      }),
    ),

    players: Array.from(
      { length: 8 },
      (_, playerIndex) => ({
        id: `player-${playerIndex}`,
        nickname: `Player ${playerIndex}`,
        type: 'HUMAN',
        color: '#22D3EE',
        avatar: null,
        botProfileId: null,
        score: 0,
        isConnected: true,
        correctAnswers: 0,
        incorrectAnswers: 0,
        totalReactionTimeMs: 0,
        buzzCount: 0,
      }),
    ),

    currentQuestionIndex: 0,
    buzzTimeSeconds: 15,
    answerTimeSeconds: 10,
    phaseStartedAt: null,
    phaseEndsAt: null,
    buzzOpenedAt: null,
    activePlayerId: null,
    attemptedPlayerIds: [],
    roundResult: null,
    startedAt: Date.now(),
    finishedAt: null,
    version: 1,

  } as RuntimeGameState;
}

function measure(
  operation: () => void,
  samples: number[],
) {
  const start = performance.now();

  operation();

  samples.push(performance.now() - start);
}

function statistics(samples: number[]) {
  const sorted = [...samples].sort((a, b) => a - b);

  const percentile = (p: number) =>
    sorted[Math.max(
      0,
      Math.ceil(sorted.length * p) - 1,
    )];

  return {
    operations: sorted.length,
    averageMs: Number(
      (
        sorted.reduce((a, b) => a + b, 0) /
        sorted.length
      ).toFixed(4),
    ),
    p50Ms: Number(percentile(0.50).toFixed(4)),
    p95Ms: Number(percentile(0.95).toFixed(4)),
    p99Ms: Number(percentile(0.99).toFixed(4)),
    maxMs: Number(sorted.at(-1)!.toFixed(4)),
  };
}

function memoryMb(bytes: number) {
  return Number(
    (bytes / 1024 / 1024).toFixed(2),
  );
}

function benchmark(roomCount: number) {
  const buzzSamples: number[] = [];
  const answerSamples: number[] = [];
  const transitionSamples: number[] = [];

  const memoryBefore = process.memoryUsage();
  const cpuBefore = process.cpuUsage();

  const start = performance.now();

  const states = Array.from(
    { length: roomCount },
    (_, index) => createGame(index),
  );

  for (const state of states) {
    runtime.create(state);
    transitions.startCountdown(state);
    transitions.openQuestion(state);
  }

  for (let round = 0; round < 50; round++) {
    for (const state of states) {
      const player =
        state.players[round % state.players.length];

      const question =
        state.questions[state.currentQuestionIndex];

      measure(() => {
        buzzer.buzz(
          state.roomId,
          player.id,
          question.gameQuestionId,
        );
      }, buzzSamples);

      measure(() => {
        const result = answers.answer(
          state.roomId,
          player.id,
          question.gameQuestionId,
          'answer-1',
        );

        assert.equal(result.isCorrect, true);
        assert.equal(result.points, 200);
      }, answerSamples);

      measure(() => {
        transitions.nextQuestion(state);
      }, transitionSamples);
    }
  }

  for (const state of states) {
    assert.equal(state.phase, 'FINISHED');

    const totalScore = state.players.reduce(
      (sum, player) => sum + player.score,
      0,
    );

    assert.equal(totalScore, 50 * 200);
  }

  const elapsed = performance.now() - start;
  const memoryAfter = process.memoryUsage();
  const cpu = process.cpuUsage(cpuBefore);

  console.log(`\n=== ${roomCount} SIMULATED ROOMS ===`);

  console.log('Simulated players:', roomCount * 8);
  console.log('Questions processed:', roomCount * 50);

  console.table({
    buzzer: statistics(buzzSamples),
    answer: statistics(answerSamples),
    transition: statistics(transitionSamples),
  });

  console.log('Total wall time (ms):', elapsed.toFixed(2));

  console.log(
    'CPU time (ms):',
    ((cpu.user + cpu.system) / 1000).toFixed(2),
  );

  console.log('Heap before (MiB):',
    memoryMb(memoryBefore.heapUsed));

  console.log('Heap after (MiB):',
    memoryMb(memoryAfter.heapUsed));

  console.log('RSS (MiB):',
    memoryMb(memoryAfter.rss));

  console.log('Score consistency: PASS');

  for (const state of states) {
    runtime.remove(state.roomId);
  }

  assert.equal(runtime.getStoredGameCount(), 0);

  console.log('Runtime cleanup: PASS');
}

// Warm-up.
benchmark(1);

// Bounded, isolated measurements.
for (const rooms of [10, 25, 50]) {
  benchmark(rooms);
}

console.log('\n=== BENCHMARK COMPLETED ===');
console.log('Database connections: 0');
console.log('Network requests: 0');
console.log('OpenAI API calls: 0');
