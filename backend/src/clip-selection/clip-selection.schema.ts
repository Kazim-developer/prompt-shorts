import { z } from 'zod';

export const ClipSelectionSchema = z.object({
  clips: z
    .array(
      z.object({
        start: z.number(),
        end: z.number(),
        title: z.string(),
        reason: z.string(),
      }),
    )
    .max(5),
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
