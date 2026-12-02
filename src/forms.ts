import { z } from 'zod'
import { toCents } from './lib'

/**
 * Pieces for form schemas. A form's schema describes what is typed into its boxes (text) and turns
 * it into what the server takes (numbers, null for empty), so the page itself does no converting:
 *
 *   const schema = z.object({ name: z.string(), price: moneyText() })
 *   const form = useForm({ resolver: zodResolver(schema), defaultValues: { name: '', price: '' } })
 *   <form onSubmit={form.handleSubmit((values) => save.mutate(values))}>   // values.price is in cents
 */

/** An amount typed as "45" or "45.50", handed on in cents. Empty counts as zero. */
export const moneyText = (message = 'Enter the price as a number, like 45 or 45.50.') =>
  z
    .string()
    .refine((value) => toCents(value || '0') !== null, message)
    .transform((value) => toCents(value || '0') ?? 0)

/** Like moneyText, but an empty box is handed on as null: "not set". */
export const optionalMoneyText = (message = 'Enter the price as a number, like 45 or 45.50.') =>
  z
    .string()
    .trim()
    .refine((value) => value === '' || toCents(value) !== null, message)
    .transform((value) => (value === '' ? null : toCents(value)))

/** A date box; empty is handed on as null. */
export const optionalDate = z.string().transform((value) => value || null)

/** A whole number from 0 to `max` typed into a box; an empty box is handed on as null. */
export const wholeText = (max: number, message: string) =>
  z
    .string()
    .trim()
    .refine((value) => value === '' || (/^\d+$/.test(value) && Number(value) <= max), message)
    .transform((value) => (value === '' ? null : Number(value)))

/** The first problem in a form, or with saving it, as one line for <FormError>. */
export const firstError = (errors: object, saving?: Error | null): string | null => {
  const [problem] = Object.values(errors) as { message?: string }[]
  return problem?.message ?? saving?.message ?? null
}
