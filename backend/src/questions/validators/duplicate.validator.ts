import { normalizeText } from './question.validator.js';

export function questionSimilarity(
  first: string,
  second: string,
): number {
  const a = normalizeText(first);
  const b = normalizeText(second);

  if (!a || !b) {
    return 0;
  }

  if (a === b) {
    return 1;
  }

  const wordsA = new Set(a.split(' '));
  const wordsB = new Set(b.split(' '));

  const intersection = [...wordsA].filter(
    word => wordsB.has(word),
  ).length;

  const union = new Set([
    ...wordsA,
    ...wordsB,
  ]).size;

  return intersection / union;
}

export function isDuplicateQuestion(
  candidate: string,
  existingQuestions: string[],
  threshold = 0.85,
): boolean {
  return existingQuestions.some(
    existing =>
      questionSimilarity(candidate, existing) >= threshold,
  );
}
