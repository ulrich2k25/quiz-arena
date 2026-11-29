import type {
  GeneratedQuestion,
} from '../schemas/generated-question.schema.js';

export interface QuestionValidationResult {
  valid: boolean;
  errors: string[];
}

export function normalizeText(value: string): string {
  return value
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function validateQuestion(
  question: GeneratedQuestion,
): QuestionValidationResult {
  const errors: string[] = [];

  const text = question.text.trim();
  const explanation = question.explanation.trim();

  if (text.length < 10 || text.length > 250) {
    errors.push('INVALID_QUESTION_LENGTH');
  }

  if (explanation.length < 15 || explanation.length > 600) {
    errors.push('INVALID_EXPLANATION_LENGTH');
  }

  if (question.options.length !== 4) {
    errors.push('EXACTLY_FOUR_OPTIONS_REQUIRED');
  }

  const correctOptions = question.options.filter(
    option => option.isCorrect,
  );

  if (correctOptions.length !== 1) {
    errors.push('EXACTLY_ONE_CORRECT_OPTION_REQUIRED');
  }

  const normalizedOptions = question.options.map(
    option => option.text
      .normalize('NFKC')
      .toLowerCase()
      .replace(/\u2212/g, '-')
      .replace(/\s+/g, ' ')
      .trim(),
  );

  if (normalizedOptions.some(option => option.length === 0)) {
    errors.push('EMPTY_OPTION');
  }

  if (new Set(normalizedOptions).size !== normalizedOptions.length) {
    errors.push('DUPLICATE_OPTIONS');
  }

  if (question.options.some(option => option.text.trim().length > 120)) {
    errors.push('OPTION_TOO_LONG');
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}
