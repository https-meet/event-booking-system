import { z } from 'zod';
import { MAX_SEATS } from '../../shared/limits';

export const bookTicketsSchema = z
  .object({
    tickets: z
      .number()
      .int('Tickets must be a whole number')
      .min(1, 'Tickets must be at least 1')
      .max(MAX_SEATS, `Tickets must be at most ${MAX_SEATS}`),
  })
  .strict();

export type BookTicketsBody = z.infer<typeof bookTicketsSchema>;
