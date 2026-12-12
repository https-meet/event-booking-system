import { z } from 'zod';

export const bookTicketsSchema = z
  .object({
    tickets: z
      .number()
      .int('Tickets must be a whole number')
      .min(1, 'Tickets must be at least 1'),
  })
  .strict();

export type BookTicketsBody = z.infer<typeof bookTicketsSchema>;
