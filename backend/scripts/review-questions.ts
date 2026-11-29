import 'dotenv/config';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../src/prisma/prisma.service.js';

async function main() {
  const prisma = new PrismaService(new ConfigService());

  try {
    await prisma.$connect();

    const questions = await prisma.question.findMany({
      where: {
        status: 'DRAFT',
      },
      include: {
        category: true,
        options: {
          orderBy: {
            position: 'asc',
          },
        },
      },
      orderBy: {
        createdAt: 'asc',
      },
    });

    for (const [index, question] of questions.entries()) {
      console.log(`\n=== QUESTION ${index + 1} ===`);
      console.log('ID:', question.id);
      console.log('Category:', question.category.name);
      console.log('Difficulty:', question.difficulty);
      console.log(question.text);

      for (const option of question.options) {
        const letter = String.fromCharCode(65 + option.position);

        console.log(
          `${letter}) ${option.text}${option.isCorrect ? ' [CORRECT]' : ''}`,
        );
      }

      console.log('Explanation:', question.explanation);
    }

    console.log('\nTotal pending review:', questions.length);

  } finally {
    await prisma.$disconnect();
  }
}

main().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
