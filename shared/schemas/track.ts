import { z } from 'zod'
import { line, paragraphs } from './common'

/** "Find my commissions": the email address given when commissioning. */
export const lookupSchema = z.object({ contact: line(160) })

/** The client's answer to an update that asked for their approval. */
export const approvalSchema = z
  .object({
    decision: z.enum(['approved', 'changes'], 'Invalid request.'),
    message: paragraphs(1500),
  })
  .refine(
    (value) => value.decision === 'approved' || value.message.length >= 5,
    'Please say in a few words what you would like changed.',
  )
export type ApprovalInput = z.input<typeof approvalSchema>
