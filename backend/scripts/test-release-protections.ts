import 'reflect-metadata';

import assert from 'node:assert/strict';

import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';

import {
  CreateRoomDto,
} from '../src/rooms/dto/create-room.dto.js';

import {
  JoinRoomDto,
} from '../src/rooms/dto/join-room.dto.js';

import {
  RoomConfigurationService,
} from '../src/rooms/room-configuration.service.js';

import {
  RoomsService,
} from '../src/rooms/rooms.service.js';

import {
  GameRuntimeService,
} from '../src/game/services/game-runtime.service.js';

import type {
  PrismaService,
} from '../src/prisma/prisma.service.js';

import type {
  RuntimeGameState,
} from '../src/game/types/game-state.js';

let passed = 0;

const configuration =
  new RoomConfigurationService();

function validDto(
  changes: Partial<CreateRoomDto> = {},
): CreateRoomDto {
  return Object.assign(
    new CreateRoomDto(),
    changes,
  );
}

async function test(
  name: string,
  operation: () => void | Promise<void>,
) {
  await operation();
  passed++;
  console.log(`PASS: ${name}`);
}

function validateDto(dto: object) {
  return validateSync(dto, {
    whitelist: true,
    forbidNonWhitelisted: true,
  });
}

async function main() {
  await test('Valid local multiplayer', () => {
    configuration.validate(
      validDto({
        mode: 'LOCAL',
        maxPlayers: 8,
      }),
    );
  });

  await test('Valid online multiplayer', () => {
    configuration.validate(
      validDto({
        mode: 'ONLINE',
        maxPlayers: 2,
      }),
    );
  });

  await test('Valid solo training', () => {
    configuration.validate(
      validDto({
        mode: 'SOLO_TRAINING',
        maxPlayers: 1,
      }),
    );
  });

  await test('Valid solo battle', () => {
    configuration.validate(
      validDto({
        mode: 'SOLO_BATTLE',
        maxPlayers: 2,
        botCount: 1,
        botProfileIds: ['nova'],
      }),
    );
  });

  await test('Valid hybrid game', () => {
    configuration.validate(
      validDto({
        mode: 'HYBRID',
        maxPlayers: 4,
        botCount: 2,
        botProfileIds: ['nova', 'echo'],
      }),
    );
  });

  await test('Maximum player count enforced', () => {
    assert.throws(() =>
      configuration.validate(
        validDto({ maxPlayers: 9 }),
      ),
    );
  });

  await test('Solo training configuration enforced', () => {
    assert.throws(() =>
      configuration.validate(
        validDto({
          mode: 'SOLO_TRAINING',
          maxPlayers: 2,
        }),
      ),
    );
  });

  await test('Bot profile count enforced', () => {
    assert.throws(() =>
      configuration.validate(
        validDto({
          mode: 'HYBRID',
          maxPlayers: 3,
          botCount: 2,
          botProfileIds: ['nova'],
        }),
      ),
    );
  });

  await test('Duplicate bot profiles rejected', () => {
    assert.throws(() =>
      configuration.validate(
        validDto({
          mode: 'HYBRID',
          maxPlayers: 3,
          botCount: 2,
          botProfileIds: ['nova', 'nova'],
        }),
      ),
    );
  });

  await test('Invalid category identifier rejected', () => {
    const errors = validateDto(
      validDto({
        categoryIds: ['invalid-id'],
      }),
    );

    assert.ok(
      errors.some(
        error => error.property === 'categoryIds',
      ),
    );
  });

  await test('Valid category UUID accepted', () => {
    const errors = validateDto(
      validDto({
        categoryIds: [
          '550e8400-e29b-41d4-a716-446655440000',
        ],
      }),
    );

    assert.equal(errors.length, 0);
  });

  await test('Question count boundaries enforced', () => {
    for (const questionCount of [0, 4, 51]) {
      assert.ok(
        validateDto(
          validDto({ questionCount }),
        ).length > 0,
      );
    }
  });

  await test('Timer boundaries enforced', () => {
    assert.ok(
      validateDto(
        validDto({ answerTimeSeconds: 31 }),
      ).length > 0,
    );

    assert.ok(
      validateDto(
        validDto({ buzzTimeSeconds: 4 }),
      ).length > 0,
    );
  });

  await test('Unexpected DTO property rejected', () => {
    const dto = Object.assign(
      validDto(),
      { unexpectedProperty: true },
    );

    assert.ok(validateDto(dto).length > 0);
  });

  await test('International nickname accepted', () => {
    const dto = plainToInstance(
      JoinRoomDto,
      {
        code: 'ABC123',
        nickname: 'Élodie',
      },
    );

    assert.equal(validateDto(dto).length, 0);
  });

  await test('Invalid nickname characters rejected', () => {
    for (const nickname of [
      'Player\nName',
      'Player\u0000Name',
      'Player\u202EName',
    ]) {
      const dto = plainToInstance(
        JoinRoomDto,
        {
          code: 'ABC123',
          nickname,
        },
      );

      assert.ok(validateDto(dto).length > 0);
    }
  });

  let categoryReads = 0;
  let questionReads = 0;

  const mockPrisma = {
    category: {
      findMany: async () => {
        categoryReads++;

        return [{
          id: 'category-1',
          slug: 'science',
          name: 'Science',
          description: null,
          color: '#22D3EE',
        }];
      },
    },

    question: {
      groupBy: async () => {
        questionReads++;

        return [{
          categoryId: 'category-1',
          difficulty: 'EASY',
          _count: { _all: 20 },
        }];
      },
    },
  } as unknown as PrismaService;

  const rooms = new RoomsService(
    mockPrisma,
    configuration,
  );

  await test('Concurrent category requests deduplicated', async () => {
    const results = await Promise.all(
      Array.from(
        { length: 10 },
        () => rooms.getCategories('fr'),
      ),
    );

    assert.equal(categoryReads, 1);
    assert.equal(questionReads, 1);
    assert.deepEqual(results[0], results[9]);
    assert.equal(results[0][0].availability.EASY, 20);
  });

  await test('Repeated category request uses cache', async () => {
    await rooms.getCategories('fr');

    assert.equal(categoryReads, 1);
    assert.equal(questionReads, 1);
  });

  await test('Language caches are independent', async () => {
    await rooms.getCategories('en');
    await rooms.getCategories('de');

    assert.equal(categoryReads, 3);
    assert.equal(questionReads, 3);
  });

  await test('Unsupported language rejected', async () => {
    await assert.rejects(
      rooms.getCategories('invalid'),
    );

    assert.equal(categoryReads, 3);
  });

  const runtime = new GameRuntimeService();

  await test('Finished games excluded from active count', () => {
    runtime.create({
      roomId: 'active',
      phase: 'BUZZ_OPEN',
    } as RuntimeGameState);

    runtime.create({
      roomId: 'finished',
      phase: 'FINISHED',
    } as RuntimeGameState);

    assert.equal(runtime.getActiveGameCount(), 1);
    assert.equal(runtime.getStoredGameCount(), 2);
  });

  await test('Runtime counters updated after cleanup', () => {
    runtime.remove('finished');

    assert.equal(runtime.getStoredGameCount(), 1);

    runtime.remove('active');

    assert.equal(runtime.getStoredGameCount(), 0);
    assert.equal(runtime.getActiveGameCount(), 0);
  });

  console.log('\n=== PROTECTION TEST SUMMARY ===');
  console.log(`Passed: ${passed}/22`);
  console.log('Database writes: 0');
  console.log('Database connections: 0');
  console.log('OpenAI API calls: 0');
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
