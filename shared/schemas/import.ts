import { z } from 'zod'
import { STATUSES } from '../status'
import { cents, isoDate, line, paragraphs, requiredLine } from './common'

export const MAX_IMPORT = 500

const rowSchema = z.object({
  clientName: requiredLine(80, 'Every row needs a client name.'),
  clientContact: line(160),
  title: line(120),
  typeName: line(80),
  description: paragraphs(4000),
  privateNotes: paragraphs(4000),
  status: z.enum(STATUSES),
  price: cents('Price').nullable(),
  paid: cents('Paid').nullable(),
  dueDate: isoDate('Due date').nullable(),
  /** When it was commissioned; today when unknown. */
  date: isoDate('Date').nullable(),
})

export type ImportRow = z.input<typeof rowSchema>

export const importSchema = z.object({ rows: z.array(rowSchema).min(1, 'There is nothing to import.').max(MAX_IMPORT) })
export type ImportInput = z.input<typeof importSchema>
