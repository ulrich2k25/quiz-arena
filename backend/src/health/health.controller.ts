import {
  Controller,
  Get,
  ServiceUnavailableException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

@Controller('health')
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async check() {
    const start = Date.now();

    try {
      await this.prisma.$queryRaw`SELECT 1`;

      return {
        application: 'Quiz Arena',
        status: 'ok',
        database: 'connected',
        databaseResponseTimeMs: Date.now() - start,
        uptime: Math.floor(process.uptime()),
        timestamp: new Date().toISOString(),
      };
    } catch {
      throw new ServiceUnavailableException({
        application: 'Quiz Arena',
        status: 'error',
        database: 'unavailable',
      });
    }
  }
}
