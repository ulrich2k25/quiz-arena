import 'dotenv/config';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../src/prisma/prisma.service.js';
import {
  validateQuestion,
} from '../src/questions/validators/question.validator.js';

const questionIds = [
  '72c7b8cd-898e-4749-89de-149f3cb66f67',
  '72f3189e-c6a9-4a29-89d5-5fc80aa9fed3',
  'f11f5232-1c11-4df0-8f88-53515bcbd20b',
  '99bda368-e4ef-4940-b18b-b75932dacd49',
  'c6ba4442-6c64-4663-8065-b8503cf16c66',
];

async function main() {
  const prisma = new PrismaService(new ConfigService());

  try {
    await prisma.$connect();

    await prisma.$transaction(async tx => {
      const questions = await tx.question.findMany({
        where: {
          id: { in: questionIds },
          status: 'DRAFT',
        },
        include: {
          options: true,
        },
      });

      if (questions.length !== questionIds.length) {
        throw new Error('EXPECTED_DRAFT_QUESTIONS_NOT_FOUND');
      }

      for (const question of questions) {
        const validation = validateQuestion({
          text: question.text,
          explanation: question.explanation ?? '',
          difficulty: question.difficulty,
          options: question.options,
        });

        if (!validation.valid) {
          throw new Error(
            `INVALID_QUESTION: ${question.id} ${validation.errors.join(', ')}`
          );
        }

        await tx.question.update({
          where: {
            id: question.id,
            status: 'DRAFT',
          },
          data: {
            status: 'APPROVED',
          },
        });
      }
    }, {
      isolationLevel: 'Serializable',
      timeout: 30000,
    });

    console.log('5 QUESTIONS APPROVED');
    console.log('OPENAI CALLS: 0');
    console.log('=== APPROVAL COMPLETED ===');

  } finally {
    await prisma.$disconnect();
  }
}

main().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
