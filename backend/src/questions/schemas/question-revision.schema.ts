import { z } from 'zod';

import {
  GeneratedQuestionSchema,
} from './generated-question.schema.js';

export const QuestionRevisionSchema = z.object({
  questionId: z.string(),
  correctedQuestion: GeneratedQuestionSchema,
  changes: z.array(z.string()),
});

export const QuestionRevisionBatchSchema = z.object({
  revisions: z.array(QuestionRevisionSchema),
});

export type QuestionRevision = z.infer<
  typeof QuestionRevisionSchema
>;

export type QuestionRevisionBatch = z.infer<
  typeof QuestionRevisionBatchSchema
>;
