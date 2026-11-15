import { z } from "zod";

export const streakResponseSchema = z.strictObject({
  current: z.int().min(0),
  longest: z.int().min(0),
});

export type StreakResponse = z.infer<typeof streakResponseSchema>;
