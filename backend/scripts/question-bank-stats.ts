import 'dotenv/config';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../src/prisma/prisma.service.js';

async function main() {
  const prisma = new PrismaService(new ConfigService());

  try {
    await prisma.$connect();

    console.log('\n=== QUESTION BANK STATISTICS ===\n');

    console.log('Total categories:', await prisma.category.count());
    console.log('Total questions:', await prisma.question.count());
    console.log('Total options:', await prisma.answerOption.count());
    console.log('Total batches:', await prisma.generationBatch.count());

    const statistics = await prisma.question.groupBy({
      by: ['language', 'difficulty', 'status'],
      _count: {
        _all: true,
      },
    });

    console.table(statistics.map(item => ({
      language: item.language,
      difficulty: item.difficulty,
      status: item.status,
      count: item._count._all,
    })));

    console.log('\n=== STATISTICS COMPLETED ===');

  } finally {
    await prisma.$disconnect();
  }
}

main().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
