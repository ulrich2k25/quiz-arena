import { Injectable } from '@nestjs/common';
import { createHash } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class RealtimeService {
  constructor(private readonly prisma: PrismaService) {}

  private hashToken(token: string): string {
    return createHash('sha256')
      .update(token)
      .digest('hex');
  }

  async authenticateHost(code: string, token: string) {
    const room = await this.prisma.gameRoom.findFirst({
      where: {
        code: code.trim().toUpperCase(),
        hostTokenHash: this.hashToken(token),
      },
      select: {
        id: true,
        code: true,
        status: true,
      },
    });

    if (!room) {
      return null;
    }

    return {
      role: 'HOST' as const,
      roomId: room.id,
      roomCode: room.code,
    };
  }

  async authenticatePlayer(code: string, token: string) {
    const player = await this.prisma.player.findFirst({
      where: {
        type: 'HUMAN',
        sessionTokenHash: this.hashToken(token),
        room: {
          code: code.trim().toUpperCase(),
        },
      },
      select: {
        id: true,
        nickname: true,
        color: true,
        score: true,
        room: {
          select: {
            id: true,
            code: true,
          },
        },
      },
    });

    if (!player) {
      return null;
    }

    return {
      role: 'PLAYER' as const,
      roomId: player.room.id,
      roomCode: player.room.code,
      playerId: player.id,
      nickname: player.nickname,
      color: player.color,
      score: player.score,
    };
  }

  async touchWaitingRoom(roomId: string) {
    await this.prisma.gameRoom.updateMany({
      where: {
        id: roomId,
        status: 'WAITING',
      },
      data: {
        updatedAt: new Date(),
      },
    });
  }

  async expireUnusedRooms(
    activeRoomIds: string[],
  ): Promise<number> {
    const cutoff = new Date(
      Date.now() - 24 * 60 * 60 * 1000,
    );

    const result = await this.prisma.gameRoom.updateMany({
      where: {
        status: 'WAITING',
        id: {
          notIn: activeRoomIds,
        },
        updatedAt: {
          lt: cutoff,
        },
        players: {
          none: {
            type: 'HUMAN',
            OR: [
              { isConnected: true },
              { lastSeenAt: { gte: cutoff } },
            ],
          },
        },
      },
      data: {
        status: 'CANCELLED',
        finishedAt: new Date(),
      },
    });

    return result.count;
  }

  async getLobbyState(roomId: string) {
    return this.prisma.gameRoom.findUnique({
      where: {
        id: roomId,
      },
      select: {
        code: true,
        mode: true,
        status: true,
        language: true,
        maxPlayers: true,
        botCount: true,
        botProfileIds: true,
        questionCount: true,
        buzzTimeSeconds: true,
        answerTimeSeconds: true,
        difficulty: true,
        categories: {
          select: {
            categoryId: true,
          },
        },
        players: {
          where: {
            OR: [
              { type: 'HUMAN' },
              { type: 'BOT', isConnected: true },
            ],
          },
          orderBy: {
            joinedAt: 'asc',
          },
          select: {
            id: true,
            nickname: true,
            color: true,
            avatar: true,
            type: true,
            botProfileId: true,
            score: true,
            isConnected: true,
          },
        },
      },
    });
  }

  async setPlayerConnected(playerId: string) {
    return this.prisma.player.update({
      where: {
        id: playerId,
      },
      data: {
        isConnected: true,
        lastSeenAt: new Date(),
      },
      select: {
        id: true,
        isConnected: true,
      },
    });
  }

  async setPlayerDisconnected(playerId: string) {
    return this.prisma.player.update({
      where: {
        id: playerId,
      },
      data: {
        isConnected: false,
        lastSeenAt: new Date(),
      },
      select: {
        id: true,
        isConnected: true,
      },
    });
  }
}
