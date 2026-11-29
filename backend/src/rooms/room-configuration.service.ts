import {
  Injectable,
  BadRequestException,
} from '@nestjs/common';

import {
  CreateRoomDto,
} from './dto/create-room.dto.js';

import {
  BOT_PROFILES,
} from '../game/bots/bot-profiles.js';

@Injectable()
export class RoomConfigurationService {
  validate(dto: CreateRoomDto): void {
    const totalPlayers = dto.maxPlayers;
    const botCount = dto.botCount;
    const humanCount = totalPlayers - botCount;

    if (
      !Number.isInteger(totalPlayers) ||
      totalPlayers < 1 ||
      totalPlayers > 8
    ) {
      throw new BadRequestException(
        'INVALID_TOTAL_PLAYERS',
      );
    }

    if (
      !Number.isInteger(botCount) ||
      botCount < 0 ||
      botCount > 7 ||
      humanCount < 1
    ) {
      throw new BadRequestException(
        'INVALID_BOT_COUNT',
      );
    }

    if (dto.botProfileIds.length !== botCount) {
      throw new BadRequestException(
        'BOT_PROFILE_COUNT_MISMATCH',
      );
    }

    if (
      new Set(dto.botProfileIds).size !== botCount
    ) {
      throw new BadRequestException(
        'DUPLICATE_BOT_PROFILES',
      );
    }

    const validProfiles = new Set(
      BOT_PROFILES.map(profile => profile.id),
    );

    for (const profileId of dto.botProfileIds) {
      if (!validProfiles.has(profileId)) {
        throw new BadRequestException(
          'INVALID_BOT_PROFILE',
        );
      }
    }

    switch (dto.mode) {
      case 'SOLO_TRAINING':
        if (totalPlayers !== 1 || botCount !== 0) {
          throw new BadRequestException(
            'INVALID_SOLO_TRAINING_CONFIGURATION',
          );
        }
        break;

      case 'SOLO_BATTLE':
        if (humanCount !== 1 || botCount < 1) {
          throw new BadRequestException(
            'INVALID_SOLO_BATTLE_CONFIGURATION',
          );
        }
        break;

      case 'LOCAL':
      case 'ONLINE':
        if (humanCount < 2 || botCount !== 0) {
          throw new BadRequestException(
            'INVALID_MULTIPLAYER_CONFIGURATION',
          );
        }
        break;

      case 'HYBRID':
        if (humanCount < 1 || botCount < 1) {
          throw new BadRequestException(
            'INVALID_HYBRID_CONFIGURATION',
          );
        }
        break;

      default:
        throw new BadRequestException(
          'INVALID_GAME_MODE',
        );
    }
  }
}
