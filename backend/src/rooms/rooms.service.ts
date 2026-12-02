import {
  Injectable,
  BadRequestException,
  ConflictException,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { randomBytes, randomInt, createHash } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service.js';
import { Prisma } from '../generated/prisma/client.js';
import { BOT_PROFILES } from '../game/bots/bot-profiles.js';
import { CreateRoomDto } from './dto/create-room.dto.js';
import { JoinRoomDto } from './dto/join-room.dto.js';
import { RoomConfigurationService } from './room-configuration.service.js';

@Injectable()
export class RoomsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly roomConfiguration: RoomConfigurationService,
  ) {}

  private generateRoomCode(): string {
    const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

    return Array.from(
      { length: 6 },
      () => alphabet[randomInt(alphabet.length)],
    ).join('');
  }

  private generateToken(): string {
    return randomBytes(32).toString('hex');
  }

  private hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }


  private readonly categoryCache = new Map<
    string,
    {
      expiresAt: number;
      data: Awaited<
        ReturnType<RoomsService['loadCategories']>
      >;
    }
  >();

  private readonly categoryRequests = new Map<
    string,
    ReturnType<RoomsService['loadCategories']>
  >();

  async getCategories(language: string) {
    if (!['fr', 'en', 'de'].includes(language)) {
      throw new BadRequestException(
        'INVALID_LANGUAGE',
      );
    }

    const cached = this.categoryCache.get(language);

    if (cached && cached.expiresAt > Date.now()) {
      return cached.data;
    }

    const pending = this.categoryRequests.get(language);

    if (pending) {
      return pending;
    }

    const request = this.loadCategories(language);

    this.categoryRequests.set(language, request);

    try {
      const data = await request;

      this.categoryCache.set(language, {
        data,
        expiresAt: Date.now() + 60_000,
      });

      return data;
    } finally {
      this.categoryRequests.delete(language);
    }
  }

  private async loadCategories(language: string) {
    if (!['fr', 'en', 'de'].includes(language)) {
      throw new BadRequestException(
        'INVALID_LANGUAGE',
      );
    }

    const categories =
      await this.prisma.category.findMany({
        where: {
          language,
          isActive: true,
        },
        select: {
          id: true,
          slug: true,
          name: true,
          description: true,
          color: true,
        },
        orderBy: {
          name: 'asc',
        },
      });

    const counts =
      await this.prisma.question.groupBy({
        by: ['categoryId', 'difficulty'],
        where: {
          language,
          status: 'APPROVED',
          categoryId: {
            in: categories.map(item => item.id),
          },
        },
        _count: {
          _all: true,
        },
      });

    return categories.map(category => {
      const availability = {
        EASY: 0,
        MEDIUM: 0,
        HARD: 0,
        MIXED: 0,
      };

      for (const item of counts) {
        if (item.categoryId !== category.id) {
          continue;
        }

        availability[item.difficulty] =
          item._count._all;

        availability.MIXED += item._count._all;
      }

      return {
        ...category,
        availability,
      };
    });
  }

  private async validateQuestionAvailability(
    dto: CreateRoomDto,
  ): Promise<void> {
    const categories =
      await this.getCategories(dto.language);

    const selected =
      dto.categoryIds.length > 0
        ? categories.filter(category =>
            dto.categoryIds.includes(category.id),
          )
        : categories;

    if (
      dto.categoryIds.length > 0 &&
      selected.length !== dto.categoryIds.length
    ) {
      throw new BadRequestException(
        'INVALID_CATEGORY_SELECTION',
      );
    }

    const available = selected.reduce(
      (total, category) =>
        total + category.availability[dto.difficulty],
      0,
    );

    if (available < dto.questionCount) {
      throw new BadRequestException(
        `INSUFFICIENT_QUESTIONS: ${available}/${dto.questionCount}`,
      );
    }
  }

  async createRoom(dto: CreateRoomDto) {
    this.roomConfiguration.validate(dto);
    await this.validateQuestionAvailability(dto);


    const bots = dto.botProfileIds.map(profileId => {
      const profile = BOT_PROFILES.find(
        item => item.id === profileId,
      );

      if (!profile) {
        throw new Error('BOT_PROFILE_NOT_FOUND');
      }

      return {
        nickname: profile.name,
        avatar: profile.avatar,
        color: profile.color,
        type: 'BOT' as const,
        botProfileId: profile.id,
        sessionTokenHash: null,
        isConnected: true,
        score: 0,
      };
    });

    const hostToken = this.generateToken();

    for (let attempt = 0; attempt < 10; attempt++) {
      try {
        const room = await this.prisma.gameRoom.create({
          data: {
            code: this.generateRoomCode(),
            hostTokenHash: this.hashToken(hostToken),
            mode: dto.mode,
            language: dto.language,
            maxPlayers: dto.maxPlayers,
            botCount: dto.botCount,
            botProfileIds: dto.botProfileIds,
            players: {
              create: bots,
            },
            categories: {
              create: dto.categoryIds.map(
                categoryId => ({ categoryId }),
              ),
            },

            questionCount: dto.questionCount,
            buzzTimeSeconds: dto.buzzTimeSeconds,
            answerTimeSeconds: dto.answerTimeSeconds,
            difficulty:
              dto.difficulty === 'MIXED'
                ? null
                : dto.difficulty,
          },
          select: {
            id: true,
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
            createdAt: true,
          },
        });

        return {
          ...room,
          hostToken,
        };
      } catch (error) {
        if (
          error instanceof Prisma.PrismaClientKnownRequestError &&
          error.code === 'P2002'
        ) {
          continue;
        }

        throw error;
      }
    }

    throw new ServiceUnavailableException(
      'Unable to generate a unique room code',
    );
  }

  async validateReconfiguration(dto: CreateRoomDto) {
    this.roomConfiguration.validate(dto);
    await this.validateQuestionAvailability(dto);
  }

  async reconfigureRoom(
    roomId: string,
    dto: CreateRoomDto,
    transaction?: Prisma.TransactionClient,
  ) {
    if (!transaction) {
      await this.validateReconfiguration(dto);
    }

    const applyConfiguration = async (
      tx: Prisma.TransactionClient,
    ) => {
      const room = await tx.gameRoom.findUnique({
        where: { id: roomId },
        include: { players: true },
      });

      if (!room) {
        throw new NotFoundException('ROOM_NOT_FOUND');
      }

      if (room.status !== 'FINISHED') {
        throw new ConflictException('GAME_NOT_FINISHED');
      }

      if (dto.mode !== room.mode) {
        throw new BadRequestException('GAME_MODE_CHANGE_NOT_ALLOWED');
      }

      const humans = room.players.filter(
        player => player.type === 'HUMAN',
      );

      if (humans.length > dto.maxPlayers - dto.botCount) {
        throw new BadRequestException('EXISTING_PLAYERS_EXCEED_CAPACITY');
      }

      await tx.gameRoom.update({
        where: { id: roomId },
        data: {
          language: dto.language,
          maxPlayers: dto.maxPlayers,
          botCount: dto.botCount,
          botProfileIds: dto.botProfileIds,
          questionCount: dto.questionCount,
          buzzTimeSeconds: dto.buzzTimeSeconds,
          answerTimeSeconds: dto.answerTimeSeconds,
          difficulty:
            dto.difficulty === 'MIXED'
              ? null
              : dto.difficulty,
          categories: {
            deleteMany: {},
            create: dto.categoryIds.map(
              categoryId => ({ categoryId }),
            ),
          },
        },
      });

      await tx.player.updateMany({
        where: {
          roomId,
          type: 'BOT',
        },
        data: {
          isConnected: false,
        },
      });

      for (const profileId of dto.botProfileIds) {
        const profile = BOT_PROFILES.find(
          item => item.id === profileId,
        );

        if (!profile) {
          throw new BadRequestException('INVALID_BOT_PROFILE');
        }

        const existing = room.players.find(
          player =>
            player.type === 'BOT' &&
            player.botProfileId === profileId,
        );

        if (existing) {
          await tx.player.update({
            where: { id: existing.id },
            data: {
              isConnected: true,
            },
          });
        } else {
          let nickname = profile.name;
          let suffix = 2;

          while (await tx.player.findUnique({
            where: {
              roomId_nickname: {
                roomId,
                nickname,
              },
            },
          })) {
            nickname = profile.name + ' ' + suffix++;
          }

          await tx.player.create({
            data: {
              roomId,
              nickname,
              avatar: profile.avatar,
              color: profile.color,
              type: 'BOT',
              botProfileId: profile.id,
              sessionTokenHash: null,
              isConnected: true,
              score: 0,
            },
          });
        }
      }
    };

    if (transaction) {
      return applyConfiguration(transaction);
    }

    return this.prisma.$transaction(applyConfiguration, {
      isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
    });
  }

  async getRoom(code: string) {
    const room = await this.prisma.gameRoom.findUnique({
      where: {
        code: code.trim().toUpperCase(),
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
        createdAt: true,
        _count: {
          select: {
            players: true,
          },
        },
      },
    });

    if (!room) {
      throw new NotFoundException('Room not found');
    }

    return room;
  }

  async joinRoom(dto: JoinRoomDto) {
    const sessionToken = this.generateToken();

    try {
      return await this.prisma.$transaction(async (tx) => {
        const room = await tx.gameRoom.findUnique({
          where: { code: dto.code },
          include: {
            _count: {
              select: {
                players: {
                  where: {
                    OR: [
                      { type: 'HUMAN' },
                      { type: 'BOT', isConnected: true },
                    ],
                  },
                },
              },
            },
          },
        });

        if (!room) {
          throw new NotFoundException('Room not found');
        }

        if (room.status !== 'WAITING') {
          throw new ConflictException('Game already started');
        }

        const humanCount = await tx.player.count({
          where: {
            roomId: room.id,
            type: 'HUMAN',
          },
        });

        const humanCapacity =
          room.maxPlayers - room.botCount;

        if (
          humanCount >= humanCapacity ||
          room._count.players >= room.maxPlayers
        ) {
          throw new ConflictException('Room is full');
        }

        const existingPlayer = await tx.player.findFirst({
          where: {
            roomId: room.id,
            nickname: {
              equals: dto.nickname,
              mode: 'insensitive',
            },
          },
        });

        if (existingPlayer) {
          throw new ConflictException('Nickname already taken');
        }

        const colors = [
          '#8B5CF6',
          '#22D3EE',
          '#FBBF24',
          '#22C55E',
          '#F472B6',
          '#F97316',
          '#3B82F6',
          '#EF4444',
        ];

        const player = await tx.player.create({
          data: {
            roomId: room.id,
            nickname: dto.nickname,
            avatar: dto.avatar ?? 'male',
            type: 'HUMAN',
            sessionTokenHash: this.hashToken(sessionToken),
            color: colors[room._count.players % colors.length],
          },
          select: {
            id: true,
            nickname: true,
            color: true,
            score: true,
          },
        });

        return {
          roomCode: room.code,
          player,
          sessionToken,
        };
      }, {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === 'P2002') {
          throw new ConflictException('Nickname already taken');
        }

        if (error.code === 'P2034') {
          throw new ConflictException('Please retry joining the room');
        }
      }

      throw error;
    }
  }
}
