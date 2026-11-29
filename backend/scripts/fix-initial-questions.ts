import 'dotenv/config';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../src/prisma/prisma.service.js';

async function main() {
  const prisma = new PrismaService(new ConfigService());

  try {
    await prisma.$connect();

    await prisma.$transaction(async tx => {
      await tx.question.update({
        where: {
          id: '72c7b8cd-898e-4749-89de-149f3cb66f67',
          status: 'DRAFT',
        },
        data: {
          text: 'Quelle est la langue officielle du Nigeria ?',
          difficulty: 'EASY',
        },
      });

      await tx.question.update({
        where: {
          id: '72f3189e-c6a9-4a29-89d5-5fc80aa9fed3',
          status: 'DRAFT',
        },
        data: {
          text: 'Quelle céréale utilise-t-on traditionnellement pour préparer les sushis japonais ?',
          explanation: 'Les sushis sont préparés avec du riz assaisonné au vinaigre.',
          difficulty: 'EASY',
        },
      });

      await tx.question.update({
        where: {
          id: 'f11f5232-1c11-4df0-8f88-53515bcbd20b',
          status: 'DRAFT',
        },
        data: {
          explanation: 'Machu Picchu est un site construit par les Incas au XVe siècle dans les Andes péruviennes.',
        },
      });

      await tx.question.update({
        where: {
          id: '99bda368-e4ef-4940-b18b-b75932dacd49',
          status: 'DRAFT',
        },
        data: {
          difficulty: 'EASY',
        },
      });

      await tx.question.update({
        where: {
          id: 'c6ba4442-6c64-4663-8065-b8503cf16c66',
          status: 'DRAFT',
        },
        data: {
          text: "Quel instrument traditionnel mandingue est une harpe-luth comportant généralement 21 cordes ?",
          explanation: "La kora est une harpe-luth traditionnellement dotée de 21 cordes, originaire d'Afrique de l'Ouest.",
          difficulty: 'MEDIUM',
          options: {
            update: {
              where: {
                id: '5fe5fdf5-26ac-4c3f-ac1e-2f002d7e7e6b',
              },
              data: {
                text: 'La kora',
              },
            },
          },
        },
      });
    });

    console.log('5 QUESTIONS UPDATED');
    console.log('STATUS: DRAFT');
    console.log('OPENAI CALLS: 0');
    console.log('=== CORRECTIONS COMPLETED ===');

  } finally {
    await prisma.$disconnect();
  }
}

main().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
