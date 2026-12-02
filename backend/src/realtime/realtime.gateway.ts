import {
  Logger,
  OnModuleDestroy,
} from '@nestjs/common';

import {
  GameEngineService,
} from '../game/services/game-engine.service.js';
import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayInit,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  ConnectedSocket,
  MessageBody,
} from '@nestjs/websockets';
import type { Namespace, Socket } from 'socket.io';
import { RealtimeService } from './realtime.service.js';
import { CreateRoomDto } from '../rooms/dto/create-room.dto.js';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

const SOCKET_EVENT_WINDOW_MS = 10_000;
const SOCKET_EVENT_LIMIT = 120;
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

@WebSocketGateway({
  namespace: '/game',
  cors: {
    origin: (process.env.CORS_ORIGINS ?? 'http://localhost:3000')
      .split(',')
      .map((origin) => origin.trim())
      .filter(Boolean),
    credentials: true,
  },
  pingInterval: 25000,
  pingTimeout: 20000,
  maxHttpBufferSize: 16 * 1024,
})
export class RealtimeGateway
  implements
    OnGatewayInit,
    OnGatewayConnection,
    OnGatewayDisconnect,
    OnModuleDestroy
{
  private readonly logger = new Logger(RealtimeGateway.name);

  private readonly maxSocketConnections = (() => {
    const value = Number(
      process.env.MAX_SOCKET_CONNECTIONS ?? 600,
    );

    if (
      !Number.isSafeInteger(value) ||
      value < 1 ||
      value > 10000
    ) {
      throw new Error(
        'INVALID_MAX_SOCKET_CONNECTIONS',
      );
    }

    return value;
  })();

  private pendingAuthentications = 0;

  private roomExpiryInterval?:
    ReturnType<typeof setInterval>;

  private roomExpiryRunning = false;



  constructor(
    private readonly realtimeService: RealtimeService,
    private readonly gameEngine: GameEngineService,
  ) {}

  private unsubscribeGameEvents?: () => void;

  @WebSocketServer()
  server!: Namespace;

  afterInit(server: Namespace) {
    server.use(async (socket, next) => {
      if (
        server.sockets.size +
        this.pendingAuthentications >=
        this.maxSocketConnections
      ) {
        return next(
          new Error('SERVER_CAPACITY_REACHED'),
        );
      }

      this.pendingAuthentications++;

      try {
        const origin = socket.handshake.headers.origin;

        const allowedOrigins = (
          process.env.CORS_ORIGINS ??
          'http://localhost:3000'
        )
          .split(',')
          .map(value => value.trim())
          .filter(Boolean);

        if (
          origin !== undefined &&
          !allowedOrigins.includes(origin)
        ) {
          return next(new Error('ORIGIN_NOT_ALLOWED'));
        }

        const { code, token, role } = socket.handshake.auth;

        if (
          typeof code !== 'string' ||
          !/^[A-Z0-9]{6}$/.test(code) ||
          typeof token !== 'string' ||
          !/^[a-f0-9]{64}$/.test(token) ||
          !['HOST', 'PLAYER'].includes(role)
        ) {
          return next(new Error('UNAUTHORIZED'));
        }

        const participant =
          role === 'HOST'
            ? await this.realtimeService.authenticateHost(code, token)
            : await this.realtimeService.authenticatePlayer(code, token);

        if (!participant) {
          return next(new Error('UNAUTHORIZED'));
        }

        socket.data.participant = participant;

        let windowStartedAt = Date.now();
        let eventCount = 0;

        socket.use((_packet, nextPacket) => {
          const now = Date.now();

          if (
            now - windowStartedAt >=
            SOCKET_EVENT_WINDOW_MS
          ) {
            windowStartedAt = now;
            eventCount = 0;
          }

          eventCount++;

          if (eventCount > SOCKET_EVENT_LIMIT) {
            socket.disconnect(true);

            return nextPacket(
              new Error('SOCKET_RATE_LIMIT_EXCEEDED'),
            );
          }

          nextPacket();
        });


        next();
      } catch {
        next(new Error('AUTHENTICATION_FAILED'));
      } finally {
        this.pendingAuthentications--;
      }
    });

    this.unsubscribeGameEvents?.();

    this.unsubscribeGameEvents = this.gameEngine.onEvent(
      (roomId, event, payload) => {
        server.to(`room:${roomId}`).emit(event, payload);
      },
    );

    this.logger.log('Game engine event bridge initialized');

    this.logger.log('Secure realtime gateway initialized');

    this.roomExpiryInterval = setInterval(() => {
      void this.expireUnusedRooms().catch(
        error => this.logger.error(
          'Waiting room expiration failed',
          error,
        ),
      );
    }, 5 * 60_000);

    this.roomExpiryInterval.unref();

  }

  private readonly roomQueues = new Map<string, Promise<void>>();

  private enqueueRoomUpdate(
    roomId: string,
    operation: () => Promise<void>,
  ): Promise<void> {
    const previous = this.roomQueues.get(roomId) ?? Promise.resolve();

    const current = previous
      .catch(() => undefined)
      .then(operation)
      .catch((error: unknown) => {
        this.logger.error('Lobby synchronization failed', error);
      });

    this.roomQueues.set(roomId, current);

    void current.finally(() => {
      if (this.roomQueues.get(roomId) === current) {
        this.roomQueues.delete(roomId);
      }
    });

    return current;
  }

  private async expireUnusedRooms(): Promise<void> {
    if (
      this.roomExpiryRunning ||
      this.pendingAuthentications > 0
    ) return;

    this.roomExpiryRunning = true;

    try {
      const activeRoomIds = new Set<string>();

      for (const socket of this.server.sockets.values()) {
        const roomId = socket.data.participant?.roomId;

        if (roomId) activeRoomIds.add(roomId);
      }

      const expired =
        await this.realtimeService.expireUnusedRooms(
          [...activeRoomIds],
        );

      if (expired > 0) {
        this.logger.log(
          `Expired waiting rooms: ${expired}`,
        );
      }
    } finally {
      this.roomExpiryRunning = false;
    }
  }

  private async broadcastLobbyState(roomId: string) {
    const state = await this.realtimeService.getLobbyState(roomId);

    if (state) {
      this.server.to(`room:${roomId}`).emit('lobby:state', {
        ...state,
        serverTime: Date.now(),
      });
    }
  }

  private async synchronizePresence(
    roomId: string,
    playerId: string,
  ) {
    const sockets = await this.server
      .in(`room:${roomId}`)
      .fetchSockets();

    const isConnected = sockets.some(
      (socket) =>
        socket.data.participant?.role === 'PLAYER' &&
        socket.data.participant?.playerId === playerId,
    );

    if (isConnected) {
      await this.realtimeService.setPlayerConnected(playerId);
    } else {
      await this.realtimeService.setPlayerDisconnected(playerId);
    }

    this.gameEngine.updatePlayerPresence(
      roomId,
      playerId,
      isConnected,
    );
  }

  async handleConnection(client: Socket) {
    const participant = client.data.participant;

    await client.join(`room:${participant.roomId}`);

    if (!client.connected) {
      return;
    }

    client.emit('game:connected', {
      participant,
      serverTime: Date.now(),
    });

    await this.enqueueRoomUpdate(
      participant.roomId,
      async () => {
        if (participant.role === 'PLAYER') {
          await this.synchronizePresence(
            participant.roomId,
            participant.playerId,
          );
        }

        await this.realtimeService.touchWaitingRoom(
          participant.roomId,
        );

        await this.broadcastLobbyState(participant.roomId);
      },
    );

    if (
      client.connected &&
      this.gameEngine.hasGame(participant.roomId)
    ) {
      client.emit(
        'game:state',
        this.gameEngine.getState(participant.roomId),
      );
    }

    this.logger.log(
      `${participant.role} connected to ${participant.roomCode}`,
    );
  }

  async handleDisconnect(client: Socket) {
    const participant = client.data.participant;

    if (!participant) {
      return;
    }

    await this.enqueueRoomUpdate(
      participant.roomId,
      async () => {
        if (participant.role === 'PLAYER') {
          await this.synchronizePresence(
            participant.roomId,
            participant.playerId,
          );
        }

        await this.realtimeService.touchWaitingRoom(
          participant.roomId,
        );

        await this.broadcastLobbyState(participant.roomId);
      },
    );

    this.logger.log(`Client disconnected: ${client.id}`);
  }

  onModuleDestroy(): void {
    if (this.roomExpiryInterval) {
      clearInterval(this.roomExpiryInterval);
    }

    this.unsubscribeGameEvents?.();
  }

  @SubscribeMessage('game:start')
  async handleGameStart(
    @ConnectedSocket() client: Socket,
  ) {
    const participant = client.data.participant;

    if (
      !participant ||
      (
        participant.role !== 'HOST' &&
        participant.role !== 'PLAYER'
      )
    ) {
      return {
        success: false,
        error: 'PARTICIPANT_PERMISSION_REQUIRED',
      };
    }

    try {
      if (participant.role === 'PLAYER') {
        const lobby = await this.realtimeService.getLobbyState(
          participant.roomId,
        );

        if (
          !lobby ||
          !['LOCAL', 'SOLO_TRAINING', 'SOLO_BATTLE'].includes(lobby.mode)
        ) {
          return {
            success: false,
            error: 'HOST_PERMISSION_REQUIRED',
          };
        }
      }

      const state = await this.gameEngine.start(
        participant.roomId,
      );

      return {
        success: true,
        state,
      };

    } catch (error: unknown) {
      const message = error instanceof Error
        ? error.message
        : 'GAME_START_FAILED';

      this.logger.warn(
        `Game start failed for ${participant.roomCode}: ${message}`,
      );

      return {
        success: false,
        error: 'GAME_START_FAILED',
      };
    }
  }

  @SubscribeMessage('game:pause')
  handleGamePause(
    @ConnectedSocket() client: Socket,
  ) {
    const participant = client.data.participant;

    if (
      !participant ||
      (
        participant.role !== 'HOST' &&
        participant.role !== 'PLAYER'
      )
    ) {
      return {
        success: false,
        error: 'PARTICIPANT_PERMISSION_REQUIRED',
      };
    }

    try {
      return {
        success: true,
        state: this.gameEngine.pause(
          participant.roomId,
        ),
      };
    } catch (error: unknown) {
      return {
        success: false,
        error: error instanceof Error
          ? error.message
          : 'PAUSE_FAILED',
      };
    }
  }

  @SubscribeMessage('game:resume')
  handleGameResume(
    @ConnectedSocket() client: Socket,
  ) {
    const participant = client.data.participant;

    if (
      !participant ||
      (
        participant.role !== 'HOST' &&
        participant.role !== 'PLAYER'
      )
    ) {
      return {
        success: false,
        error: 'PARTICIPANT_PERMISSION_REQUIRED',
      };
    }

    try {
      return {
        success: true,
        state: this.gameEngine.resume(
          participant.roomId,
        ),
      };
    } catch (error: unknown) {
      return {
        success: false,
        error: error instanceof Error
          ? error.message
          : 'RESUME_FAILED',
      };
    }
  }

  @SubscribeMessage('game:replay')
  async handleGameReplay(
    @ConnectedSocket() client: Socket,
  ) {
    const participant = client.data.participant;

    if (
      !participant ||
      (
        participant.role !== 'HOST' &&
        participant.role !== 'PLAYER'
      )
    ) {
      return {
        success: false,
        error: 'PARTICIPANT_PERMISSION_REQUIRED',
      };
    }

    try {
      const state = await this.gameEngine.replay(
        participant.roomId,
      );

      return {
        success: true,
        state,
      };
    } catch (error: unknown) {
      const message = error instanceof Error
        ? error.message
        : 'GAME_REPLAY_FAILED';

      this.logger.warn(
        `Game replay failed for ${participant.roomCode}: ${message}`,
      );

      return {
        success: false,
        error: 'GAME_REPLAY_FAILED',
      };
    }
  }

  @SubscribeMessage('game:reconfigure')
  async handleGameReconfigure(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: unknown,
  ) {
    const participant = client.data.participant;

    if (
      !participant ||
      (participant.role !== 'HOST' &&
        participant.role !== 'PLAYER')
    ) {
      return {
        success: false,
        error: 'HOST_PERMISSION_REQUIRED',
      };
    }

    if (
      !payload ||
      typeof payload !== 'object' ||
      Array.isArray(payload)
    ) {
      return {
        success: false,
        error: 'INVALID_CONFIGURATION',
      };
    }

    const requiredFields = [
      'mode',
      'language',
      'maxPlayers',
      'botCount',
      'botProfileIds',
      'categoryIds',
      'questionCount',
      'buzzTimeSeconds',
      'answerTimeSeconds',
      'difficulty',
    ];

    if (!requiredFields.every(
      field =>
        Object.prototype.hasOwnProperty.call(payload, field) &&
        (payload as Record<string, unknown>)[field] !== undefined,
    )) {
      return {
        success: false,
        error: 'INCOMPLETE_CONFIGURATION',
      };
    }

    try {
      if (participant.role === 'PLAYER') {
        const lobby = await this.realtimeService.getLobbyState(
          participant.roomId,
        );

        if (
          !lobby ||
          !['LOCAL', 'SOLO_TRAINING', 'SOLO_BATTLE'].includes(lobby.mode)
        ) {
          return {
            success: false,
            error: 'HOST_PERMISSION_REQUIRED',
          };
        }
      }

      const configuration = plainToInstance(
        CreateRoomDto,
        payload,
        { enableImplicitConversion: false },
      );

      const errors = await validate(configuration, {
        whitelist: true,
        forbidNonWhitelisted: true,
        forbidUnknownValues: true,
      });

      if (errors.length > 0) {
        return {
          success: false,
          error: 'INVALID_CONFIGURATION',
        };
      }

      const state = await this.gameEngine.reconfigure(
        participant.roomId,
        configuration,
        async () => {
          try {
            await this.broadcastLobbyState(participant.roomId);
          } catch (syncError: unknown) {
            this.logger.error(
              'Lobby synchronization before countdown failed',
              syncError,
            );
          }
        },
      );

      return {
        success: true,
        state,
      };
    } catch (error: unknown) {
      const message = error instanceof Error
        ? error.message
        : 'GAME_RECONFIGURATION_FAILED';

      this.logger.warn(
        `Game reconfiguration failed for ${participant.roomCode}: ${message}`,
      );

      return {
        success: false,
        error: 'GAME_RECONFIGURATION_FAILED',
      };
    }
  }

  @SubscribeMessage('game:buzz')
  handleGameBuzz(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: unknown,
  ) {
    const participant = client.data.participant;

    if (!participant || participant.role !== 'PLAYER') {
      return {
        success: false,
        error: 'PLAYER_PERMISSION_REQUIRED',
      };
    }

    if (!payload || typeof payload !== 'object') {
      return {
        success: false,
        error: 'INVALID_PAYLOAD',
      };
    }

    const { gameQuestionId } = payload as Record<string, unknown>;

    if (
      typeof gameQuestionId !== 'string' ||
      !UUID_PATTERN.test(gameQuestionId)
    ) {
      return {
        success: false,
        error: 'INVALID_QUESTION_ID',
      };
    }

    try {
      const result = this.gameEngine.buzz(
        participant.roomId,
        participant.playerId,
        gameQuestionId,
      );

      return {
        success: true,
        result,
      };

    } catch (error: unknown) {
      return {
        success: false,
        error: error instanceof Error
          ? error.message
          : 'BUZZ_FAILED',
      };
    }
  }

  @SubscribeMessage('game:answer')
  handleGameAnswer(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: unknown,
  ) {
    const participant = client.data.participant;

    if (!participant || participant.role !== 'PLAYER') {
      return {
        success: false,
        error: 'PLAYER_PERMISSION_REQUIRED',
      };
    }

    if (!payload || typeof payload !== 'object') {
      return {
        success: false,
        error: 'INVALID_PAYLOAD',
      };
    }

    const { gameQuestionId, optionId } =
      payload as Record<string, unknown>;

    if (
      typeof gameQuestionId !== 'string' ||
      !UUID_PATTERN.test(gameQuestionId) ||
      typeof optionId !== 'string' ||
      !UUID_PATTERN.test(optionId)
    ) {
      return {
        success: false,
        error: 'INVALID_ANSWER_PAYLOAD',
      };
    }

    try {
      const result = this.gameEngine.answer(
        participant.roomId,
        participant.playerId,
        gameQuestionId,
        optionId,
      );

      return {
        success: true,
        result,
      };

    } catch (error: unknown) {
      return {
        success: false,
        error: error instanceof Error
          ? error.message
          : 'ANSWER_FAILED',
      };
    }
  }

  @SubscribeMessage('game:ping')
  handlePing() {
    return {
      event: 'game:pong',
      data: {
        serverTime: Date.now(),
      },
    };
  }
}
