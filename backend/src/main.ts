import type { NestExpressApplication } from '@nestjs/platform-express';
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AppModule } from './app.module.js';

import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';

import { PrismaService } from './prisma/prisma.service.js';

async function recoverInterruptedGames(
  prisma: PrismaService,
): Promise<void> {
  const finishedAt = new Date();

  const result = await prisma.$transaction(async tx => {
    const matches = await tx.gameMatch.updateMany({
      where: {
        status: 'IN_PROGRESS',
      },
      data: {
        status: 'CANCELLED',
        finishedAt,
      },
    });

    const rooms = await tx.gameRoom.updateMany({
      where: {
        status: 'IN_PROGRESS',
      },
      data: {
        status: 'CANCELLED',
        finishedAt,
      },
    });

    const players = await tx.player.updateMany({
      where: {
        type: 'HUMAN',
        isConnected: true,
      },
      data: {
        isConnected: false,
      },
    });

    return {
      matches: matches.count,
      rooms: rooms.count,
      disconnectedPlayers: players.count,
    };
  });

  console.log('Startup recovery:', result);
}

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  const config = app.get(ConfigService);

  const port = Number(config.get('PORT') ?? 3001);

  const allowedOrigins = config
    .get<string>('CORS_ORIGINS', 'http://localhost:3000')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  if (
    !Number.isInteger(port) ||
    port < 1 ||
    port > 65535
  ) {
    throw new Error('INVALID_PORT');
  }

  if (config.get('NODE_ENV') === 'production') {
    if (!config.get<string>('CORS_ORIGINS')) {
      throw new Error('CORS_ORIGINS_REQUIRED');
    }

    if (
      allowedOrigins.length === 0 ||
      allowedOrigins.some(origin => {
        try {
          const url = new URL(origin);

          return (
            url.protocol !== 'https:' ||
            url.origin !== origin
          );
        } catch {
          return true;
        }
      })
    ) {
      throw new Error('INVALID_PRODUCTION_CORS_ORIGINS');
    }
  }

  const trustProxyHops = Number(
    config.get('TRUST_PROXY_HOPS') ?? 0,
  );

  if (
    !Number.isInteger(trustProxyHops) ||
    trustProxyHops < 0 ||
    trustProxyHops > 5
  ) {
    throw new Error('INVALID_TRUST_PROXY_HOPS');
  }

  app.getHttpAdapter()
    .getInstance()
    .set('trust proxy', trustProxyHops);

  app.useBodyParser('json', {
    limit: '16kb',
  });

  app.useBodyParser('urlencoded', {
    limit: '16kb',
    extended: false,
  });

  app.use(helmet({
    strictTransportSecurity:
      config.get('NODE_ENV') === 'production'
        ? undefined
        : false,
  }));

  app.enableCors({
    origin: allowedOrigins,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  });

  app.use('/rooms', rateLimit({
    windowMs: 60_000,
    limit: 300,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: {
      statusCode: 429,
      message: 'TOO_MANY_REQUESTS',
    },
  }));

  app.use('/rooms', rateLimit({
    windowMs: 60_000,
    limit: 30,
    skip: request => request.method !== 'POST',
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: {
      statusCode: 429,
      message: 'TOO_MANY_ROOM_REQUESTS',
    },
  }));



  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  app.enableShutdownHooks();

  await app.init();

  await recoverInterruptedGames(
    app.get(PrismaService),
  );

  await app.listen(port, '0.0.0.0');

  console.log(`Quiz Arena API running on port ${port}`);
}

await bootstrap();
