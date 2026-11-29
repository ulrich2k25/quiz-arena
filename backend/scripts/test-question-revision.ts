import 'dotenv/config';
import { ConfigService } from '@nestjs/config';

import {
  PrismaService,
} from '../src/prisma/prisma.service.js';

import {
  QuestionReviewService,
} from '../src/questions/services/question-review.service.js';

import {
  QuestionRevisionService,
} from '../src/questions/services/question-revision.service.js';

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

    if (!questions.length) {
      console.log('NO QUESTIONS TO REVIEW');
      return;
    }

    const input = questions.map(question => ({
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
    }));

    const reviewer = new QuestionReviewService(config);
    const reviser = new QuestionRevisionService(config);

    const initialReview = await reviewer.review(input);

    console.log('\n=== INITIAL REVIEW ===');
    console.log('Passed:', initialReview.passedCount);
    console.log('To revise:', initialReview.reviseCount);
    console.log('Rejected:', initialReview.rejectedCount);

    const revisionInput = initialReview.reviews
      .filter(review => review.verdict === 'REVISE')
      .map(review => ({
        question: input.find(
          question => question.id === review.questionId,
        )!,
        review,
      }));

    if (!revisionInput.length) {
      console.log('NO REVISION REQUIRED');
      return;
    }

    const result = await reviser.revise(revisionInput);

    console.log('\n=== REVISION RESULTS ===');
    console.log('Revised:', result.revisedCount);
    console.log('Rejected:', result.rejectedCount);

    for (const revision of result.revisions) {
      const original = input.find(
        question => question.id === revision.questionId,
      )!;

      console.log('\n-------------------------');
      console.log('BEFORE:', original.text);
      console.log('AFTER:', revision.correctedQuestion.text);
      console.log('Difficulty:', revision.correctedQuestion.difficulty);

      revision.correctedQuestion.options.forEach(
        (option, index) => {
          console.log(
            `${String.fromCharCode(65 + index)}) ${option.text}${option.isCorrect ? ' [CORRECT]' : ''}`,
          );
        },
      );

      console.log(
        'Explanation:',
        revision.correctedQuestion.explanation,
      );

      console.log('Changes:', revision.changes);
    }

    if (!result.revisions.length) {
      console.log('NO VALID REVISIONS');
      return;
    }

    const correctedInput = result.revisions.map(revision => {
      const original = input.find(
        question => question.id === revision.questionId,
      )!;

      return {
        ...original,
        ...revision.correctedQuestion,
      };
    });

    const finalReview = await reviewer.review(correctedInput);

    console.log('\n=== FINAL REVIEW ===');
    console.log('Passed:', finalReview.passedCount);
    console.log('To revise:', finalReview.reviseCount);
    console.log('Rejected:', finalReview.rejectedCount);

    for (const review of finalReview.reviews) {
      console.log(review.questionId, review.verdict, review.issues);
    }

    const totalTokens =
      (initialReview.usage?.total_tokens ?? 0) +
      (result.usage?.total_tokens ?? 0) +
      (finalReview.usage?.total_tokens ?? 0);

    console.log('\nTotal tokens:', totalTokens);
    console.log('DATABASE UNCHANGED');
    console.log('=== TEST COMPLETED ===');

  } finally {
    await prisma.$disconnect();
  }
}

main().catch(error => {
  console.error('TEST FAILED:', error.message);
  process.exitCode = 1;
});
