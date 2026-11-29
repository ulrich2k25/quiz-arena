import {
  Injectable,
  OnModuleInit,
  OnModuleDestroy,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma/client.js';

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  constructor(configService: ConfigService) {
    const poolMax = Number(
      configService.get('DB_POOL_MAX') ?? 10,
    );

    if (
      !Number.isInteger(poolMax) ||
      poolMax < 1 ||
      poolMax > 50
    ) {
      throw new Error('INVALID_DB_POOL_MAX');
    }

    const adapter = new PrismaPg({
      connectionString:
        configService.getOrThrow<string>('DATABASE_URL'),
      max: poolMax,
      connectionTimeoutMillis: 5000,
      idleTimeoutMillis: 30000,
    });

    super({ adapter });
  }

  async onModuleInit(): Promise<void> {
    await this.$connect();
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }
}
