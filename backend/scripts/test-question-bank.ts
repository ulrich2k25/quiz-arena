import 'dotenv/config';

import { ConfigService } from '@nestjs/config';

import {
  PrismaService,
} from '../src/prisma/prisma.service.js';

import {
  QuestionGeneratorService,
} from '../src/questions/services/question-generator.service.js';

import {
  QuestionBankService,
} from '../src/questions/services/question-bank.service.js';

async function main() {
  const config = new ConfigService();
  const prisma = new PrismaService(config);

  try {
    await prisma.$connect();

    const generator = new QuestionGeneratorService(config);

    const bank = new QuestionBankService(
      prisma,
      generator,
    );

    const result = await bank.generateAndSave({
      category: 'general-knowledge',
      language: 'fr',
      difficulty: 'MEDIUM',
      count: 5,
    });

    console.log('\n=== GENERATION AND STORAGE ===\n');
    console.log(JSON.stringify(result, null, 2));

    const questions = await prisma.question.findMany({
      where: {
        generationBatchId: result.batchId,
      },
      include: {
        options: true,
      },
    });

    console.log('\n=== SAVED QUESTIONS ===\n');
    console.log(JSON.stringify(questions, null, 2));

    console.log('\n=== TEST COMPLETED ===');

  } finally {
    await prisma.$disconnect();
  }
}

main().catch(error => {
  console.error('TEST FAILED:', error.message);
  process.exitCode = 1;
});
