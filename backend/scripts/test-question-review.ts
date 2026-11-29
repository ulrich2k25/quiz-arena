import 'dotenv/config';

import { ConfigService } from '@nestjs/config';

import {
  PrismaService,
} from '../src/prisma/prisma.service.js';

import {
  QuestionReviewService,
} from '../src/questions/services/question-review.service.js';

async function main() {
  const config = new ConfigService();
  const prisma = new PrismaService(config);

  try {
    await prisma.$connect();

    const questions = await prisma.question.findMany({
      where: {
        status: 'DRAFT',
      },
      take: 5,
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

    if (questions.length === 0) {
      console.log('NO QUESTIONS TO REVIEW');
      return;
    }

    const reviewer = new QuestionReviewService(config);

    const result = await reviewer.review(
      questions.map(question => ({
        id: question.id,
        text: question.text,
        explanation: question.explanation,
        language: question.language,
        difficulty: question.difficulty,
        category: question.category.name,
        options: question.options.map(option => ({
          text: option.text,
          isCorrect: option.isCorrect,
        })),
      })),
    );

    console.log('\n=== REVIEW RESULTS ===\n');

    console.log('Model:', result.model);
    console.log('Reviewed:', result.reviewedCount);
    console.log('Passed:', result.passedCount);
    console.log('To revise:', result.reviseCount);
    console.log('Rejected:', result.rejectedCount);

    for (const review of result.reviews) {
      const question = questions.find(
        item => item.id === review.questionId,
      );

      console.log('\n------------------------');
      console.log('Question:', question?.text);
      console.log('Verdict:', review.verdict);
      console.log('Factual accuracy:', review.factualAccuracy);
      console.log('Unambiguous:', review.unambiguous);
      console.log('Correct answer:', review.correctAnswerValid);
      console.log('Explanation:', review.explanationValid);
      console.log('Distractors:', review.distractorsValid);
      console.log('Language:', review.languageValid);
      console.log('Difficulty:', review.recommendedDifficulty);
      console.log('Issues:', review.issues);
      console.log('Suggested question:', review.suggestedQuestion);
      console.log('Suggested explanation:', review.suggestedExplanation);
    }

    console.log('\nToken usage:', result.usage);
    console.log('\n=== REVIEW COMPLETED ===');

  } finally {
    await prisma.$disconnect();
  }
}

main().catch(error => {
  console.error('REVIEW FAILED:', error.message);
  process.exitCode = 1;
});
