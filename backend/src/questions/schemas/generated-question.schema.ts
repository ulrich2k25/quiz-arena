import { z } from 'zod';

export const GeneratedQuestionSchema = z.object({
  text: z.string(),
  explanation: z.string(),
  difficulty: z.enum(['EASY', 'MEDIUM', 'HARD']),
  options: z.array(
    z.object({
      text: z.string(),
      isCorrect: z.boolean(),
    }),
  ),
});

export const GeneratedQuestionBatchSchema = z.object({
  questions: z.array(GeneratedQuestionSchema),
});

export type GeneratedQuestion = z.infer<
  typeof GeneratedQuestionSchema
>;

export type GeneratedQuestionBatch = z.infer<
  typeof GeneratedQuestionBatchSchema
>;
