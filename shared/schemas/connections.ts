import { z } from 'zod'
import { line } from './common'

/** The keys entered under Settings -> Connections. An empty secret means "keep the one that is saved". */
export const emailConnectionSchema = z.object({
  provider: z.enum(['smtp', 'resend', 'brevo']).catch('smtp'),
  host: line(200),
  port: z.coerce.number().catch(0),
  user: line(200),
  secret: line(400),
  from: line(200),
  notify: line(160),
})

export type EmailConnectionInput = z.input<typeof emailConnectionSchema>

export const paypalConnectionSchema = z.object({
  clientId: line(200),
  secret: line(200),
  sandbox: z.boolean().optional(),
})

export type PaypalConnectionInput = z.input<typeof paypalConnectionSchema>

export const captchaConnectionSchema = z.object({ siteKey: line(200), secret: line(200) })
export type CaptchaConnectionInput = z.input<typeof captchaConnectionSchema>

export const discordConnectionSchema = z.object({ url: line(300) })

/** Stripe: the secret key; empty keeps the one that is saved. */
export const stripeConnectionSchema = z.object({ secret: line(300) })
