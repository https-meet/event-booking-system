import { z } from 'zod';

export const bookTicketsSchema = z.object({
  tickets: z.number(),
});

export type BookTicketsBody = z.infer<typeof bookTicketsSchema>;
