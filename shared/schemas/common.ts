import { z } from 'zod'

/** The same loose check the server uses before sending mail: something@something.tld, no spaces. */
export const EMAIL = /^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]{2,}$/

const CONTROL = /[\u0000-\u001F\u007F]/g
const CONTROL_BUT_NEWLINES = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g

/** One line of text: trimmed and cut at `max`. Left out counts as empty. */
export const line = (max: number) =>
  z
    .string()
    .optional()
    .transform((value) => (value ?? '').replace(CONTROL, ' ').trim().slice(0, max))

/** Text that may have line breaks: trimmed and cut at `max`. Left out counts as empty. */
export const paragraphs = (max: number) =>
  z
    .string()
    .optional()
    .transform((value) => (value ?? '').replace(CONTROL_BUT_NEWLINES, '').trim().slice(0, max))

/** A line of text that must not be empty; `message` is what the person is told otherwise. */
export const requiredLine = (max: number, message: string) => line(max).refine((value) => value.length > 0, message)

/** An amount of money in whole cents. */
export const cents = (field: string) => {
  const message = `${field} must be a valid amount.`
  return z.number(message).int(message).min(0, message).max(100_000_000, message)
}

/** A day as YYYY-MM-DD. */
export const isoDate = (field: string) => {
  const message = `${field} must be a date.`
  return z
    .string(message)
    .regex(/^\d{4}-\d{2}-\d{2}$/, message)
    .refine((value) => !Number.isNaN(Date.parse(value)), message)
}

/** Empty text, "nothing" and left out all mean "not set". `message` is what the person is told about anything else that does not fit. */
export const orNull = <Schema extends z.ZodType>(schema: Schema, message = 'Invalid request.') =>
  z
    // Empty and null come first: a schema that falls back to a value (`.catch`) would otherwise take them.
    .union([z.literal(''), z.null(), schema], message)
    .optional()
    .transform((value) => (value === '' || value === undefined ? null : (value as z.output<Schema>)))

/** An amount of money that may be left empty. */
export const optionalCents = (field: string) => orNull(cents(field), `${field} must be a valid amount.`)

/** A whole number from `min` to `max`; anything else counts as `fallback`. */
export const whole = (min: number, max: number, fallback: number) => z.number().int().min(min).max(max).catch(fallback)

/** How a stored picture is asked for: `size=thumb` for the small one, `download=1` to save it. */
export const pictureQuerySchema = z.object({ size: z.string().optional(), download: z.string().optional() })
