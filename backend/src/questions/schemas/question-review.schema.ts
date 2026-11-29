import { z } from 'zod';

export const QuestionReviewSchema = z.object({
  questionId: z.string(),

  verdict: z.enum([
    'PASS',
    'REVISE',
    'REJECT',
  ]),

  factualAccuracy: z.boolean(),
  unambiguous: z.boolean(),
  correctAnswerValid: z.boolean(),
  explanationValid: z.boolean(),
  distractorsValid: z.boolean(),
  languageValid: z.boolean(),

  recommendedDifficulty: z.enum([
    'EASY',
    'MEDIUM',
    'HARD',
  ]),

  issues: z.array(z.string()),

  suggestedQuestion: z.string().nullable(),
  suggestedExplanation: z.string().nullable(),
});

export const QuestionReviewBatchSchema = z.object({
  reviews: z.array(QuestionReviewSchema),
});

export type QuestionReview = z.infer<
  typeof QuestionReviewSchema
>;

export type QuestionReviewBatch = z.infer<
  typeof QuestionReviewBatchSchema
>;
