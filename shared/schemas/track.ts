import { z } from 'zod'
import { line, paragraphs, requiredLine } from './common'

/** "Find my commissions": the email address given when commissioning. */
export const lookupSchema = z.object({ contact: line(160) })

/** More than this on one update would be a conversation, not a list. */
export const MAX_PINS = 20

const share = z.number().min(0).max(1)
const pinSchema = z.object({
  imageId: z.number().int().positive(),
  x: share,
  y: share,
  note: requiredLine(300, 'Please write a note for every pin.'),
})

/** The client's answer to an update that asked for their approval. */
export const approvalSchema = z
  .object({
    decision: z.enum(['approved', 'changes'], 'Invalid request.'),
    message: paragraphs(1500),
    pins: z.array(pinSchema).max(MAX_PINS).default([]),
  })
  .refine(
    (value) => value.decision === 'approved' || value.pins.length > 0 || value.message.length >= 5,
    'Please say in a few words what you would like changed.',
  )

export type ApprovalInput = z.input<typeof approvalSchema>

export const tickPinSchema = z.object({ done: z.boolean() })
