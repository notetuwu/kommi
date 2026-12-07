import { zValidator } from '@hono/zod-validator'
import type { ValidationTargets } from 'hono'
import { createMiddleware } from 'hono/factory'
import { type ZodType, z } from 'zod'
import type { WithImages } from '../../shared/schemas/request'
import { fail } from './errors'

// Problems without a message of their own get this one, so nobody is shown Zod's technical wording.
z.config({ customError: () => 'Invalid request.' })

/** Checks a value against a schema and returns it cleaned up; the first problem is answered as a 400 with its message. */
export function check<Schema extends ZodType>(schema: Schema, value: unknown): z.output<Schema> {
  const result = schema.safeParse(value)
  if (!result.success) return fail(400, result.error.issues[0]?.message ?? 'Invalid request.')

  return result.data
}

/**
 * Checks one part of a request (its JSON body, its query, ...) against a schema before the route runs.
 * The route then reads the checked values with `c.req.valid(...)`.
 */
export const validate = <Target extends keyof ValidationTargets, Schema extends ZodType>(
  target: Target,
  schema: Schema,
) =>
  zValidator(target, schema, (result) => {
    if (!result.success) return fail(400, result.error.issues[0]?.message ?? 'Invalid request.')
  })

/**
 * Marks a route as taking a form with pictures, so the typed client knows its fields. Unlike
 * `validate`, it reads nothing: these routes read the upload themselves with `readUpload`, after
 * their rate limits and one upload at a time, and check its text fields there with the same schema.
 */
export const takesUpload = <Schema extends ZodType>(_schema: Schema) =>
  createMiddleware<object, string, { in: { form: WithImages<z.input<Schema>> } }>(async (_c, next) => {
    await next()
  })
