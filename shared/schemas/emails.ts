import { z } from 'zod'
import { EMAIL_BODY_MAX, EMAIL_SUBJECT_MAX } from '../emails'
import { line } from './common'

/** HTML from the email editor. The server cleans it before it is kept or sent. */
const body = z.string().max(EMAIL_BODY_MAX, 'This email is too long. Please shorten it.')

const wording = z.object({ subject: line(EMAIL_SUBJECT_MAX), body })

/** The artist's own wording, by the key of the email it replaces. Unknown keys are ignored. */
export const emailTextsSchema = z.record(z.string(), wording)

/** Sends one email text, filled with example values, to an address the artist chooses. */
export const testEmailSchema = z.object({
  key: z.string(),
  to: line(160),
  subject: line(EMAIL_SUBJECT_MAX),
  body,
})

export type TestEmailInput = z.input<typeof testEmailSchema>
