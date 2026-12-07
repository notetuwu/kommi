import { z } from 'zod'
import { paragraphs, requiredLine } from './common'

export const licenceSchema = z.object({
  name: requiredLine(80, 'Give the licence a name.'),
  body: paragraphs(3000).refine((value) => value.length > 0, 'Write what the client may do.'),
  price: z.number().int().min(0).max(10_000_000).optional(),
  percent: z.number().int().min(0).max(500).optional(),
  offered: z.boolean().optional(),
})

export type LicenceInput = z.input<typeof licenceSchema>

/** Which licence a commission gets; null for none. */
export const pickLicenceSchema = z.object({ licenceId: z.number().int().positive().nullable() })

/** The client decides whether their name and the title are on the public page. */
export const licenceNamesSchema = z.object({ show: z.boolean() })

/** The usage rights in the order the artist wants them, by id. */
export const licenceOrderSchema = z.object({ order: z.array(z.number().int().positive()).max(1000) })
