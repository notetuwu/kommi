// The keys for email, PayPal, Stripe and the spam check. They live in one small file of their own: outside the
// database, outside the data backups, and readable only by the app. Settings writes to it, so nobody has
// to edit files on the server. Values set in the environment (.env) still work and win over the file.
import { randomBytes } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import type { EmailProvider } from '../../shared/admin'

const CONFIG_DIR = path.resolve(process.env.CONFIG_DIR ?? './config')
const FILE = path.join(CONFIG_DIR, 'connections.json')

export interface EmailConfig {
  provider: EmailProvider
  host: string
  port: number
  user: string
  /** The SMTP password, or the provider's API key. */
  secret: string
  /** The address emails come from, optionally as "Name <address>". */
  from: string
  /** Where the artist's own notifications go. */
  notify: string
}

export interface PaypalConfig {
  clientId: string
  secret: string
  sandbox: boolean
}

export interface StripeConfig {
  /** The secret key (sk_live_..., sk_test_..., or a restricted rk_ key). */
  secret: string
}

export interface CaptchaConfig {
  siteKey: string
  secret: string
}

export interface DiscordConfig {
  /** The webhook address of the channel. Anyone who has it can post there, so it is kept like a password. */
  url: string
}

interface Stored {
  email?: EmailConfig
  paypal?: PaypalConfig
  stripe?: StripeConfig
  captcha?: CaptchaConfig
  discord?: DiscordConfig
  /** The one-time code that lets the first visitor create the owner account. */
  setupCode?: string
}

function read(): Stored {
  try {
    return JSON.parse(fs.readFileSync(FILE, 'utf8')) as Stored
  } catch {
    return {}
  }
}

let stored = read()
const listeners: (() => void)[] = []

/** Runs `listener` whenever a connection is changed, so cached clients can be thrown away. */
export const onConnectionsChange = (listener: () => void) => void listeners.push(listener)

function write(next: Stored) {
  fs.mkdirSync(CONFIG_DIR, { recursive: true })
  // Written beside the real file and moved into place, so a crash can never leave half a file.
  const draft = `${FILE}.${randomBytes(4).toString('hex')}.tmp`

  fs.writeFileSync(draft, JSON.stringify(next, null, 2), { mode: 0o600 })
  fs.renameSync(draft, FILE)
  stored = next
  for (const listener of listeners) listener()
}

const env = process.env

const emailFromEnv = (): EmailConfig | null =>
  env.SMTP_HOST && env.MAIL_FROM
    ? {
        provider: 'smtp',
        host: env.SMTP_HOST,
        port: Number(env.SMTP_PORT ?? 587),
        user: env.SMTP_USER ?? '',
        secret: env.SMTP_PASS ?? '',
        from: env.MAIL_FROM,
        notify: env.NOTIFY_EMAIL ?? '',
      }
    : null

const paypalFromEnv = (): PaypalConfig | null =>
  env.PAYPAL_CLIENT_ID && env.PAYPAL_CLIENT_SECRET
    ? { clientId: env.PAYPAL_CLIENT_ID, secret: env.PAYPAL_CLIENT_SECRET, sandbox: env.PAYPAL_ENV === 'sandbox' }
    : null

const captchaFromEnv = (): CaptchaConfig | null =>
  env.TURNSTILE_SITE_KEY && env.TURNSTILE_SECRET_KEY
    ? { siteKey: env.TURNSTILE_SITE_KEY, secret: env.TURNSTILE_SECRET_KEY }
    : null

/** Each connection as it is used right now, or null when it is not set up. `locked` means it comes from .env. */
export const emailConfig = () => withLock(emailFromEnv(), stored.email)
export const paypalConfig = () => withLock(paypalFromEnv(), stored.paypal)
export const captchaConfig = () => withLock(captchaFromEnv(), stored.captcha)
export const stripeConfig = () =>
  withLock(env.STRIPE_SECRET_KEY ? { secret: env.STRIPE_SECRET_KEY } : null, stored.stripe)
export const discordConfig = () =>
  withLock(env.DISCORD_WEBHOOK_URL ? { url: env.DISCORD_WEBHOOK_URL } : null, stored.discord)

function withLock<T>(fromEnv: T | null, fromFile: T | undefined): (T & { locked: boolean }) | null {
  if (fromEnv) return { ...fromEnv, locked: true }
  return fromFile ? { ...fromFile, locked: false } : null
}

/** Saves a connection, or removes it when `value` is null. */
export function saveConnection<K extends 'email' | 'paypal' | 'stripe' | 'captcha' | 'discord'>(
  key: K,
  value: Stored[K] | null,
) {
  const next = { ...stored }
  if (value) next[key] = value
  else delete next[key]

  write(next)
}

/** The code the setup page asks for. Made on first use and kept until setup is finished. */
export function setupCode(): string {
  if (env.SETUP_CODE) return env.SETUP_CODE
  if (env.NODE_ENV !== 'production') return 'dev'
  const code = stored.setupCode ?? randomBytes(9).toString('base64url')
  if (!stored.setupCode) write({ ...stored, setupCode: code })

  return code
}

export function clearSetupCode() {
  if (!stored.setupCode) return
  const { setupCode: _used, ...rest } = stored
  write(rest)
}
