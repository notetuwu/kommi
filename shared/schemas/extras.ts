import { z } from 'zod'
import { cents, line } from './common'

const qty = z.number().int().min(1).max(10).catch(1)

/** A client asks for an extra while the commission is running. */
export const askExtraSchema = z.object({ addonId: z.number().int().positive(), qty })
export type AskExtraInput = z.input<typeof askExtraSchema>

/** The artist adds one: from their list, or any other with its own name and price. */
export const addExtraSchema = z.object({
  /** null for one that is not on the list. */
  addonId: z.number().int().positive().nullable(),
  qty,
  name: line(80),
  amount: cents('Price').catch(0),
  /** Let the client know by email. */
  tell: z.boolean().catch(false),
})

export type AddExtraInput = z.input<typeof addExtraSchema>

export const removeExtraSchema = z.object({ name: z.string() })

export const answerExtraSchema = z.object({ accept: z.boolean() })
