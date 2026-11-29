import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import OpenAI from 'openai';
import { zodTextFormat } from 'openai/helpers/zod';

import {
  GeneratedQuestionBatchSchema,
  type GeneratedQuestion,
} from '../schemas/generated-question.schema.js';

import {
  validateQuestion,
} from '../validators/question.validator.js';

import {
  isDuplicateQuestion,
} from '../validators/duplicate.validator.js';

export interface GenerateQuestionsInput {
  category: string;
  language: 'fr' | 'en' | 'de';
  difficulty: 'EASY' | 'MEDIUM' | 'HARD';
  count: number;
}

@Injectable()
export class QuestionGeneratorService {
  private readonly openai: OpenAI;
  private readonly model: string;

  constructor(config: ConfigService) {
    this.openai = new OpenAI({
      apiKey: config.getOrThrow<string>('OPENAI_API_KEY'),
      maxRetries: 0,
      timeout: 60000,
    });

    this.model = config.get<string>(
      'OPENAI_QUIZ_MODEL',
      'gpt-4.1-mini',
    );
  }

  async generate(input: GenerateQuestionsInput) {
    if (
      !Number.isInteger(input.count) ||
      input.count < 1 ||
      input.count > 20
    ) {
      throw new Error('INVALID_GENERATION_COUNT');
    }

    const prompt = `
You are an expert quiz author for Quiz Arena,
an international multiplayer trivia game.

Generate exactly ${input.count} questions.

Category: ${input.category}
Language: ${input.language}
Difficulty: ${input.difficulty}

Requirements:
- Write interesting, educational and engaging questions.
- Cover diverse countries, cultures and civilizations.
- Avoid exclusively European or American perspectives.
- Provide exactly four distinct answer options.
- Exactly one answer must be correct.
- Incorrect answers must be plausible.
- Provide a concise factual explanation.
- Verify that the explanation supports the correct answer.
- Avoid ambiguous or disputed facts.
- Use precise, objective and verifiable criteria.
- Avoid subjective expressions such as most iconic,
  most characteristic, most important or most famous
  unless supported by a clearly defined criterion.
- Prefer questions about measurable properties,
  established dates, definitions and documented facts.
- Evaluate every distractor against the exact wording.
- Reject any question with multiple defensible answers.
- Ensure the explanation directly proves the answer.
- Vary the position of the correct answer.
- Avoid repetitive questions about capitals and countries.
- Include surprising and educational facts from
  different regions, cultures and scientific disciplines.
- Avoid facts that change frequently.
- Prefer stable and well-established factual knowledge.
- Avoid obscure geographical superlatives unless certain.
- Never invent numerical values, rankings or records.
- Do not confuse countries, territories and geographical regions.
- Ensure that the question remains unambiguous beyond
  the four supplied answer options.
- If uncertain about a fact, replace the entire question.
- Prefer a reliable question over a complex but uncertain one.
- Match the requested difficulty through the knowledge
  required, not through complicated wording.
- Avoid duplicate or closely related questions.
- Avoid misleading trick questions.
- Keep questions between 10 and 250 characters.
- Keep explanations between 15 and 600 characters.
- Keep answers under 120 characters.
- Use the requested language throughout.
- Keep content appropriate for a general family audience.

Difficulty definitions:
EASY: widely known facts.
MEDIUM: knowledge requiring some familiarity.
HARD: advanced but reasonably answerable knowledge.

Check every question and answer before returning it.
`;

    const response = await this.openai.responses.parse({
      model: this.model,
      input: prompt,
      text: {
        format: zodTextFormat(
          GeneratedQuestionBatchSchema,
          'quiz_questions',
        ),
      },
      max_output_tokens: 600 + input.count * 500,
      store: false,
    });

    const parsed = response.output_parsed;

    if (response.status !== 'completed' || !parsed) {
      throw new Error('QUESTION_GENERATION_INCOMPLETE');
    }

    const accepted: GeneratedQuestion[] = [];
    const rejected: {
      text: string;
      errors: string[];
    }[] = [];

    for (const question of parsed.questions) {
      const validation = validateQuestion(question);

      if (question.difficulty !== input.difficulty) {
        validation.errors.push('INVALID_DIFFICULTY');
      }

      if (isDuplicateQuestion(
        question.text,
        accepted.map(item => item.text),
      )) {
        validation.errors.push('DUPLICATE_QUESTION');
      }

      if (validation.errors.length > 0) {
        rejected.push({
          text: question.text,
          errors: validation.errors,
        });
        continue;
      }

      if (accepted.length >= input.count) {
        rejected.push({
          text: question.text,
          errors: ['BATCH_LIMIT_EXCEEDED'],
        });
        continue;
      }

      accepted.push(question);
    }

    return {
      model: response.model,
      requestedCount: input.count,
      generatedCount: parsed.questions.length,
      acceptedCount: accepted.length,
      rejectedCount: rejected.length,
      questions: accepted,
      rejected,
      usage: response.usage,
    };
  }
}
