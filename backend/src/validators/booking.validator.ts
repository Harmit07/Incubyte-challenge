import { z } from 'zod';

export const bookTicketsSchema = z.object({
  tickets: z
    .number({
      required_error: 'Number of tickets is required',
      invalid_type_error: 'Tickets must be a whole number',
    })
    .int('Tickets must be a whole number')
    .min(1, 'Must book at least 1 ticket'),
});

export const addSeatsSchema = z.object({
  seats: z
    .number({
      required_error: 'Number of seats is required',
      invalid_type_error: 'Seats must be a whole number',
    })
    .int('Seats must be a whole number')
    .min(1, 'Must add at least 1 seat'),
});

export type BookTicketsInput = z.infer<typeof bookTicketsSchema>;
export type AddSeatsInput = z.infer<typeof addSeatsSchema>;
