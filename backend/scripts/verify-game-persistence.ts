import 'dotenv/config';

import { PrismaPg } from '@prisma/adapter-pg';

import {
  PrismaClient,
} from '../src/generated/prisma/client.js';

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL!,
});

const prisma = new PrismaClient({ adapter });

async function main() {
  const room = await prisma.gameRoom.findUnique({
    where: {
      code: 'XRJ6PA',
    },
    include: {
      players: {
        include: {
          answers: true,
        },
      },
      questions: {
        orderBy: {
          position: 'asc',
        },
        include: {
          question: true,
        },
      },
    },
  });

  if (!room) {
    throw new Error('ROOM_NOT_FOUND');
  }

  console.log('\nROOM:', room.code);
  console.log('MODE:', room.mode);
  console.log('STATUS:', room.status);
  console.log('FINISHED AT:', room.finishedAt);

  console.log('\nPLAYER SCORES');

  console.table(
    room.players.map(player => {
      const answerPoints = player.answers.reduce(
        (sum, answer) => sum + answer.points,
        0,
      );

      return {
        nickname: player.nickname,
        type: player.type,
        savedScore: player.score,
        answerPoints,
        attempts: player.answers.length,
        correct: player.answers.filter(
          answer => answer.isCorrect,
        ).length,
        incorrect: player.answers.filter(
          answer => !answer.isCorrect,
        ).length,
        consistent: player.score === answerPoints,
      };
    }),
  );

  console.log('\nQUESTION STATUS');

  console.table(
    room.questions.map(item => ({
      position: item.position + 1,
      status: item.status,
      finishedAt: item.finishedAt,
    })),
  );

  console.log('\nSAVED ANSWERS');

  console.table(
    room.players.flatMap(player =>
      player.answers.map(answer => ({
        player: player.nickname,
        correct: answer.isCorrect,
        points: answer.points,
        reactionMs: answer.reactionTimeMs,
        answerMs: answer.answerTimeMs,
        timeout: answer.answerOptionId === null,
      })),
    ),
  );

  const scoresValid = room.players.every(
    player =>
      player.score === player.answers.reduce(
        (sum, answer) => sum + answer.points,
        0,
      ),
  );

  const questionsValid =
    room.questions.length === room.questionCount &&
    room.questions.every(
      question => question.status === 'COMPLETED',
    );

  const expectedScores: Record<string, number> = {
    ATLAS: 200,
    NOVA: 100,
    TestPlayer: 0,
  };

  const finalScoresValid =
    room.players.length === 3 &&
    room.players.every(
      player =>
        player.score === expectedScores[player.nickname],
    );

  console.log('\n--- VERIFICATION ---');

  console.log(
    'ROOM FINISHED:',
    room.status === 'FINISHED' ? 'PASS' : 'FAIL',
  );

  console.log(
    'SCORE CONSISTENCY:',
    scoresValid ? 'PASS' : 'FAIL',
  );

  console.log(
    'EXPECTED FINAL SCORES:',
    finalScoresValid ? 'PASS' : 'FAIL',
  );

  console.log(
    'QUESTIONS COMPLETED:',
    questionsValid ? 'PASS' : 'FAIL',
  );
}

main()
  .catch(error => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
