import { z } from 'zod'
import { STATUSES } from '../status'
import { cents, isoDate, line, optionalCents, orNull, paragraphs, requiredLine } from './common'

const price = optionalCents('Price')
const dueDate = orNull(isoDate('Due date'), 'Due date must be a date.')

/** A commission the artist enters by hand. */
export const newCommissionSchema = z.object({
  clientName: requiredLine(80, 'Client name is required.'),
  clientContact: line(160),
  typeName: line(80),
  title: line(120),
  description: paragraphs(4000),
  refs: paragraphs(2000),
  status: z.enum(STATUSES).catch('queued'),
  price,
  dueDate,
})

export type NewCommissionInput = z.input<typeof newCommissionSchema>

/** Changes to a commission. Only what is sent is changed. */
export const editCommissionSchema = z
  .object({
    clientName: requiredLine(80, 'Client name is required.'),
    title: requiredLine(120, 'Title is required.'),
    clientContact: line(160),
    typeName: line(80),
    description: paragraphs(4000),
    refs: paragraphs(2000),
    privateNotes: paragraphs(4000),
    holdFiles: z.boolean(),
    price,
    dueDate,
    /** Empty goes back to the site's standard; 0 means none for this commission. */
    deposit: optionalCents('Deposit'),
    revisions: orNull(z.number().int().min(0).max(20), 'Rounds of changes must be a whole number.'),
    status: z.enum(STATUSES, 'Unknown status.'),
  })
  .partial()

export type EditCommissionInput = z.input<typeof editCommissionSchema>

export const bulkDeleteSchema = z.object({
  ids: z.array(z.number().int().positive(), 'Nothing is selected.').min(1, 'Nothing is selected.').max(500),
  /** Also put the senders on the block list. */
  block: z.boolean().optional(),
})

/** Groups a commission under an existing client page; without an id a new page is made. */
export const linkClientSchema = z.object({ clientId: z.number().int().positive().optional() })

export const paymentSchema = z.object({
  amount: cents('Amount').refine((value) => value > 0, 'Amount must be more than zero.'),
  method: line(40),
  note: line(200),
  paidAt: isoDate('Date'),
})

export type PaymentInput = z.input<typeof paymentSchema>

/** What a client pays through PayPal on their tracking page. */
/** What is paid towards the price, and a tip on top of it, if the client adds one. */
export const payAmountSchema = z.object({ amount: cents('Amount'), tip: cents('Tip').optional() })

/** Marking a physical item as sent: its tracking number or link, which may be left empty. */
export const shippedSchema = z.object({ tracking: line(300) })
