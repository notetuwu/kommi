import type { Context } from 'hono'
import { emailTemplate, fillEmail, type EmailKey, type EmailOverrides, type EmailText } from '../shared/emails'
import { DEFAULT_SETTINGS, type Commission, type SiteSettings } from '../shared/types'
import { db } from './db'
import { siteUrl, type Row } from './http'
import { looksLikeEmail, sendMail } from './mail'

export function getSettings(): SiteSettings {
  const row = db.prepare("SELECT value FROM settings WHERE key = 'site'").get() as Row | undefined
  if (!row) return DEFAULT_SETTINGS
  try {
    const stored = JSON.parse(row.value) as Partial<SiteSettings>
    // Settings added in a newer version get their standard value on sites set up before it.
    return { ...DEFAULT_SETTINGS, ...stored, look: { ...DEFAULT_SETTINGS.look, ...stored.look } }
  } catch {
    return DEFAULT_SETTINGS
  }
}

// ---- Emails to clients -------------------------------------------------------------

/** The email texts the artist has changed in Settings. */
export function emailOverrides(): EmailOverrides {
  const row = db.prepare("SELECT value FROM settings WHERE key = 'emails'").get() as Row | undefined
  try {
    return row ? (JSON.parse(row.value) as EmailOverrides) : {}
  } catch {
    return {}
  }
}

/** The artist's own text for an email where they wrote one, the default otherwise. */
export function emailText(key: EmailKey): EmailText {
  const own = emailOverrides()[key]
  const standard = emailTemplate(key)
  return { subject: own?.subject || standard.subject, body: own?.body || standard.body }
}

export function sendTemplate(to: string, key: EmailKey, values: Record<string, string>) {
  const { subject, body } = emailText(key)
  sendMail(to, fillEmail(subject, values), fillEmail(body, values))
}

export const firstName = (name: string) => name.trim().split(/\s+/)[0] ?? ''

/** Emails the client, if they gave an email address and client emails are switched on. */
export function notifyClient(c: Context, cm: Commission, key: EmailKey, extra: Record<string, string> = {}) {
  const settings = getSettings()
  if (!settings.notifyClients || !looksLikeEmail(cm.clientContact)) return
  sendTemplate(cm.clientContact, key, {
    name: firstName(cm.clientName),
    title: cm.title,
    link: `${siteUrl(c)}/track/${cm.code}`,
    artist: settings.artistName,
    ...extra,
  })
}
