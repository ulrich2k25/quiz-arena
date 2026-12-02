import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { Socket } from 'socket.io';

import { RealtimeGateway } from './realtime.gateway.js';
import type { RealtimeService } from './realtime.service.js';
import type { GameEngineService } from '../game/services/game-engine.service.js';

describe('Game start permissions', () => {
  const realtimeService = {
    getLobbyState: vi.fn(),
  };

  const gameEngine = {
    start: vi.fn(),
  };

  let gateway: RealtimeGateway;

  const modes = [
    'LOCAL',
    'ONLINE',
    'HYBRID',
    'SOLO_TRAINING',
    'SOLO_BATTLE',
  ];

  function createSocket(role?: string): Socket {
    return {
      data: {
        participant: role
          ? {
              role,
              roomId: 'test-room',
              roomCode: 'TEST01',
              playerId: 'test-player',
            }
          : undefined,
      },
    } as unknown as Socket;
  }

  beforeEach(() => {
    vi.resetAllMocks();

    gameEngine.start.mockResolvedValue({
      phase: 'COUNTDOWN',
    });

    gateway = new RealtimeGateway(
      realtimeService as unknown as RealtimeService,
      gameEngine as unknown as GameEngineService,
    );
  });

  it.each(modes)(
    'HOST can start %s',
    async (mode) => {
      realtimeService.getLobbyState.mockResolvedValue({ mode });

      const result = await gateway.handleGameStart(
        createSocket('HOST'),
      );

      expect(result.success).toBe(true);
      expect(gameEngine.start).toHaveBeenCalledTimes(1);
      expect(gameEngine.start).toHaveBeenCalledWith('test-room');
    },
  );

  it.each(['LOCAL', 'SOLO_TRAINING', 'SOLO_BATTLE'])(
    'PLAYER can start %s',
    async (mode) => {
    realtimeService.getLobbyState.mockResolvedValue({ mode });

    const result = await gateway.handleGameStart(
      createSocket('PLAYER'),
    );

    expect(result.success).toBe(true);
    expect(gameEngine.start).toHaveBeenCalledTimes(1);
    expect(gameEngine.start).toHaveBeenCalledWith('test-room');
  });

  it.each(['ONLINE', 'HYBRID'])(
    'PLAYER cannot start %s',
    async (mode) => {
      realtimeService.getLobbyState.mockResolvedValue({ mode });

      const result = await gateway.handleGameStart(
        createSocket('PLAYER'),
      );

      expect(result).toEqual({
        success: false,
        error: 'HOST_PERMISSION_REQUIRED',
      });

      expect(gameEngine.start).not.toHaveBeenCalled();
    },
  );

  it('Rejects unauthenticated clients', async () => {
    const result = await gateway.handleGameStart(createSocket());

    expect(result.success).toBe(false);
    expect(gameEngine.start).not.toHaveBeenCalled();
  });

  it('Rejects unknown roles', async () => {
    const result = await gateway.handleGameStart(
      createSocket('UNKNOWN'),
    );

    expect(result.success).toBe(false);
    expect(gameEngine.start).not.toHaveBeenCalled();
  });

  it('Rejects players when room does not exist', async () => {
    realtimeService.getLobbyState.mockResolvedValue(null);

    const result = await gateway.handleGameStart(
      createSocket('PLAYER'),
    );

    expect(result.success).toBe(false);
    expect(gameEngine.start).not.toHaveBeenCalled();
  });
});
