import { z } from 'zod'
import { line, requiredLine } from './common'

export const USERNAME_RULE = /^[A-Za-z0-9_.-]{2,30}$/
export const MIN_PASSWORD = 12

const username = z
  .string()
  .trim()
  .regex(USERNAME_RULE, 'Usernames are 2-30 letters, numbers, dots, dashes or underscores.')

const newPassword = z
  .string()
  .min(MIN_PASSWORD, `Use at least ${MIN_PASSWORD} characters.`)
  .max(256, 'That password is too long.')

const givenPassword = z.string().transform((value) => value.slice(0, 256))
const optionalCode = z
  .string()
  .optional()
  .transform((value) => value ?? '')

export const loginSchema = z.object({
  username: z.string().transform((value) => value.trim().slice(0, 30)),
  password: givenPassword,
  /** From the authenticator app (or a recovery code), once the server has asked for it. */
  code: optionalCode,
})

export type LoginInput = z.input<typeof loginSchema>

/** An invited person choosing their password. */
export const choosePasswordSchema = z.object({ password: newPassword })

export const changePasswordSchema = z.object({ current: givenPassword, next: newPassword })
export type ChangePasswordInput = z.input<typeof changePasswordSchema>

/** A code from the authenticator app, or a recovery code. */
export const codeSchema = z.object({ code: optionalCode })

export const newAccountSchema = z.object({ username })

export const setupCodeSchema = z.object({ code: line(200) })

/** The first-run setup page. */
export const setupSchema = z.object({
  code: line(200),
  username,
  password: newPassword,
  artistName: requiredLine(60, 'Please enter the name your page should show.'),
  tagline: line(160),
  currency: line(3),
  accent: line(7),
  /** The kind of work the site starts from (shared/work-kinds.ts); empty keeps the standard start. */
  kind: line(20),
})

export type SetupInput = z.input<typeof setupSchema>
