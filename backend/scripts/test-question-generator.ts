import 'dotenv/config';
import { ConfigService } from '@nestjs/config';
import {
  QuestionGeneratorService,
} from '../src/questions/services/question-generator.service.js';

async function main() {
  const generator = new QuestionGeneratorService(
    new ConfigService(),
  );

  const result = await generator.generate({
    category: 'Culture générale internationale',
    language: 'fr',
    difficulty: 'MEDIUM',
    count: 5,
  });

  console.log('\n=== GENERATION RESULT ===\n');

  console.log('Model:', result.model);
  console.log('Requested:', result.requestedCount);
  console.log('Generated:', result.generatedCount);
  console.log('Accepted:', result.acceptedCount);
  console.log('Rejected:', result.rejectedCount);

  for (const [index, question] of result.questions.entries()) {
    console.log(`\nQUESTION ${index + 1}`);
    console.log(question.text);

    question.options.forEach((option, position) => {
      const letter = String.fromCharCode(65 + position);

      console.log(
        `${letter}) ${option.text}${option.isCorrect ? ' [CORRECT]' : ''}`,
      );
    });

    console.log('Explanation:', question.explanation);
  }

  console.log('\nRejected questions:', result.rejected);
  console.log('\nToken usage:', result.usage);
  console.log('\n=== TEST COMPLETED ===');
}

main().catch(error => {
  console.error('GENERATION FAILED:', error.message);
  process.exitCode = 1;
});
