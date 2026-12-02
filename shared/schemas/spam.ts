import { z } from 'zod'
import { requiredLine } from './common'

/** A sender to block: an email address, another contact, or a network address. */
export const blockSchema = z.object({
  value: requiredLine(160, 'Enter an email address, a contact or a network address.'),
})
