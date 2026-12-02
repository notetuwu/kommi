import { z } from 'zod'
import { EMAIL_BODY_MAX, EMAIL_SUBJECT_MAX } from '../emails'
import { line, paragraphs } from './common'

const wording = z.object({ subject: line(EMAIL_SUBJECT_MAX), body: paragraphs(EMAIL_BODY_MAX) })

/** The artist's own wording, by the key of the email it replaces. Unknown keys are ignored. */
export const emailTextsSchema = z.record(z.string(), wording.optional().catch(undefined))

/** Sends one email text, filled with example values, to an address the artist chooses. */
export const testEmailSchema = z.object({
  key: z.string(),
  to: line(160),
  subject: line(EMAIL_SUBJECT_MAX),
  body: paragraphs(EMAIL_BODY_MAX),
})
export type TestEmailInput = z.input<typeof testEmailSchema>
