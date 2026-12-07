import { z } from 'zod'

/** The same loose check the server uses before sending mail: something@something.tld, no spaces. */
const EMAIL = /^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]{2,}$/

/** What the "tell me when commissions open" form sends. Used by the form and by the server. */
export const joinWaitlistSchema = z.object({
  email: z.string().trim().toLowerCase().max(160).regex(EMAIL, 'Please enter your email address.'),
  /** The type to wait for; left out for any, when the whole site is closed or full. */
  typeId: z.number().int().positive().nullable().optional(),
  /** The token of the spam check, where that is set up. */
  captcha: z.string().max(2048).optional(),
  /** Spam trap: people never see this field, so anything in it comes from a bot. */
  website: z.string().max(200).optional(),
})

export type JoinWaitlistInput = z.infer<typeof joinWaitlistSchema>
