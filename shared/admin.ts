// What only the dashboard sees.
import type { Commission } from './types'

export interface AdminSession {
  ok: true
  /** SMTP is configured, so notifications can be sent. */
  emailEnabled: boolean
  /** The spam check (Cloudflare Turnstile) is set up for the request form. */
  captchaEnabled: boolean
  /** Where the artist's own notifications go, if set. */
  notifyEmail: string
  /** Login also asks for a code from an authenticator app. */
  twoFactor: boolean
  username: string
  /** The account made during setup. Only it can change the connections (email, PayPal, spam check). */
  isOwner: boolean
}

export interface Account {
  id: number
  username: string
  isOwner: boolean
  /** Invited, but has not chosen a password yet. */
  pending: boolean
  twoFactor: boolean
  lastLoginAt: string | null
  you: boolean
}

export interface AdminOverview {
  commissions: Commission[]
  earnedThisMonth: number
  earnedTotal: number
  /** Payments received in each of the last 12 months, oldest first. `month` is YYYY-MM. */
  monthly: { month: string; total: number }[]
  /** Accepted commissions and payments received, per commission type, biggest earner first. */
  byType: { name: string; count: number; earned: number }[]
  /** Per type, what an hour of work brought in; best first. */
  byHour: TypeHours[]
}

/** What the timer is counting right now. */
export interface RunningTimer {
  commissionId: number
  title: string
  startedAt: string
}

/** Finished commissions of one type with tracked time: how long they took and what was paid for them. */
export interface TypeHours {
  name: string
  count: number
  seconds: number
  earned: number
}

/** A sender whose requests are dropped: a contact (email, handle) or a network address. */
export interface Block {
  id: number
  kind: 'contact' | 'ip'
  value: string
  createdAt: string
}

export type EmailProvider = 'smtp' | 'resend' | 'brevo'

/** One outside service the site can be connected to. */
interface Connection {
  on: boolean
  /** Set in the server's .env file, so it cannot be changed from Settings. */
  locked: boolean
  /** A password or secret key is saved. The key itself is never sent to the browser. */
  hasSecret: boolean
}

/** The outside services, as Settings shows them. */
export interface Connections {
  email: Connection & {
    provider: EmailProvider
    host: string
    port: number
    user: string
    from: string
    notify: string
  }
  paypal: Connection & { clientId: string; sandbox: boolean }
  captcha: Connection & { siteKey: string }
  /** A Discord channel that gets a message for everything the artist is told about. */
  discord: Connection
}
