import { z } from 'zod'
import { isoDate, paragraphs } from './common'

export const awaySchema = z
  .object({
    from: isoDate('First day'),
    to: isoDate('Last day'),
    message: paragraphs(500),
    requests: z.boolean(),
    /** Commissions whose due date moves by as many days as the time off lasts. */
    shift: z.array(z.number().int().positive()).max(500),
    /** Email every client with a running commission. */
    tell: z.boolean(),
  })
  .refine((away) => away.to >= away.from, 'The last day cannot be before the first.')
  .refine((away) => Date.parse(away.to) - Date.parse(away.from) < 366 * 86_400_000, 'That is more than a year.')

export type AwayInput = z.input<typeof awaySchema>
