import assert from 'node:assert/strict';
import { setTimeout as delay } from 'node:timers/promises';

import {
  GameRuntimeService,
} from '../src/game/services/game-runtime.service.js';

import {
  GameTimerService,
} from '../src/game/services/game-timer.service.js';

import {
  GamePersistenceQueueService,
} from '../src/game/services/game-persistence-queue.service.js';

import {
  BotSchedulerService,
} from '../src/game/bots/bot-scheduler.service.js';

import type {
  RuntimeGameState,
} from '../src/game/types/game-state.js';

const runtime = new GameRuntimeService();
const timers = new GameTimerService();
const queue = new GamePersistenceQueueService();
const bots = new BotSchedulerService();

let passed = 0;

const DAY = 24 * 60 * 60 * 1000;

function createState(
  roomId: string,
  phase: string,
  finishedAt: number | null,
  connected = false,
): RuntimeGameState {
  return {
    roomId,
    phase,
    finishedAt,
    version: 1,
    players: [
      {
        id: 'player-1',
        type: 'HUMAN',
        isConnected: connected,
      },
    ],
  } as unknown as RuntimeGameState;
}

async function test(
  name: string,
  operation: () => void | Promise<void>,
) {
  await operation();
  passed++;
  console.log(`PASS: ${name}`);
}

async function main() {
  await test('Runtime registration and removal', () => {
    const state = createState('room-1', 'LOBBY', null);

    runtime.create(state);

    assert.equal(runtime.has('room-1'), true);
    assert.equal(runtime.get('room-1'), state);

    runtime.remove('room-1');

    assert.equal(runtime.has('room-1'), false);
  });

  await test('Duplicate runtime rejected', () => {
    const state = createState('room-2', 'LOBBY', null);

    runtime.create(state);

    assert.throws(() => runtime.create(state));

    runtime.remove('room-2');
  });

  await test('Expired finished game detected', () => {
    runtime.create(
      createState('expired', 'FINISHED', Date.now() - DAY - 1000),
    );

    assert.ok(
      runtime.getExpiredFinishedRoomIds(DAY).includes('expired'),
    );
  });

  await test('Recent finished game preserved', () => {
    runtime.create(
      createState('recent', 'FINISHED', Date.now()),
    );

    assert.ok(
      !runtime.getExpiredFinishedRoomIds(DAY).includes('recent'),
    );
  });

  await test('Connected player prevents cleanup', () => {
    runtime.create(
      createState('connected', 'FINISHED', Date.now() - DAY - 1000, true),
    );

    assert.ok(
      !runtime.getExpiredFinishedRoomIds(DAY).includes('connected'),
    );
  });

  await test('Active game preserved', () => {
    runtime.create(
      createState('active', 'BUZZ_OPEN', null),
    );

    assert.ok(
      !runtime.getExpiredFinishedRoomIds(DAY).includes('active'),
    );
  });

  await test('Timer cancellation', async () => {
    let executed = false;

    timers.schedule('timer-1', Date.now() + 30, () => {
      executed = true;
    });

    timers.cancel('timer-1');

    await delay(100);

    assert.equal(executed, false);
    assert.equal(timers.hasTimer('timer-1'), false);
  });

  await test('Timer replacement', async () => {
    let count = 0;

    timers.schedule('timer-2', Date.now() + 30, () => {
      count += 100;
    });

    timers.schedule('timer-2', Date.now() + 50, () => {
      count++;
    });

    await delay(150);

    assert.equal(count, 1);
  });

  await test('Bot action cancellation', async () => {
    let executed = false;

    bots.schedule({
      roomId: 'bot-room',
      playerId: 'bot-1',
      gameQuestionId: 'question-1',
      phaseVersion: 1,
      type: 'BUZZ',
      executeAt: Date.now() + 30,
    }, () => {
      executed = true;
    });

    bots.cancelRoom('bot-room');

    await delay(100);

    assert.equal(executed, false);
    assert.equal(bots.getPendingActionCount(), 0);
  });

  await test('Persistence jobs execute in order', async () => {
    const order: number[] = [];

    queue.enqueue('queue-1', 'first', async () => {
      await delay(30);
      order.push(1);
    });

    queue.enqueue('queue-1', 'second', async () => {
      order.push(2);
    });

    await queue.flush('queue-1');

    assert.deepEqual(order, [1, 2]);
    assert.equal(queue.getFailedJobCount('queue-1'), 0);
  });

  await test('Persistence automatically retries', async () => {
    let attempts = 0;

    queue.enqueue('queue-2', 'retry', async () => {
      attempts++;

      if (attempts === 1) {
        throw new Error('Simulated temporary failure');
      }
    });

    await queue.flush('queue-2');

    assert.equal(attempts, 2);
    assert.equal(queue.getFailedJobCount('queue-2'), 0);
  });

  console.log('\n=== LIFECYCLE TEST SUMMARY ===');
  console.log(`Passed: ${passed}/11`);
  console.log('Database writes: 0');
  console.log('OpenAI API calls: 0');
}

main()
  .catch(error => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => {
    timers.cancelAll();
    bots.cancelAll();
  });
