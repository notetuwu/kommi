import { z } from 'zod'
import { paragraphs, requiredLine } from './common'

export const licenceSchema = z.object({
  name: requiredLine(80, 'Give the licence a name.'),
  body: paragraphs(3000).refine((value) => value.length > 0, 'Write what the client may do.'),
})

export type LicenceInput = z.input<typeof licenceSchema>

/** Which licence a commission gets; null for none. */
export const pickLicenceSchema = z.object({ licenceId: z.number().int().positive().nullable() })

/** The client decides whether their name and the title are on the public page. */
export const licenceNamesSchema = z.object({ show: z.boolean() })
