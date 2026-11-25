import { z } from 'zod';

export const ClipSelectionSchema = z.object({
  clips: z.array(
    z.object({
      start: z.number(),
      end: z.number(),
      title: z.string(),
      reason: z.string(),
    }),
  ),
});

export type ClipSelection = z.infer<typeof ClipSelectionSchema>;

export const ClipRelevanceSchema = z.object({
  results: z.array(
    z.object({
      relevant: z.boolean(),
      reason: z.string(),
      evidence: z.string(),
    }),
  ),
});

export type ClipRelevance = z.infer<typeof ClipRelevanceSchema>;

export const QuestionAnswerExtractionSchema = z.object({
  mode: z.enum(['question_answer', 'general', 'both']),
  exchanges: z.array(
    z.object({
      startSegmentIndex: z.number().int().nonnegative(),
      endSegmentIndex: z.number().int().nonnegative(),
      title: z.string(),
      reason: z.string(),
    }),
  ),
});

export type QuestionAnswerExtraction = z.infer<
  typeof QuestionAnswerExtractionSchema
>;
