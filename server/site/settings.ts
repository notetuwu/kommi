import type { Context } from 'hono'
import { asHtml } from '../../shared/email-html'
import { type EmailKey, type EmailOverrides, type EmailText, emailTemplate } from '../../shared/emails'
import {
  type Commission,
  cleanDemo,
  cleanLinks,
  cleanProcesses,
  cleanQuestions,
  DEFAULT_SETTINGS,
  processById,
  type SiteSettings,
  stageLabel,
  storedLook,
} from '../../shared/types'
import { db } from '../core/db'
import { type Row, siteUrl } from '../core/http'
import { renderEmail } from '../mail/email-html'
import { looksLikeEmail, sendMail } from '../mail/mail'

export function getSettings(): SiteSettings {
  const row = db.prepare("SELECT value FROM settings WHERE key = 'site'").get() as Row | undefined
  if (!row) return DEFAULT_SETTINGS

  try {
    // Sites saved before there were processes have their stages under `steps`, which becomes the first.
    const { steps, ...stored } = JSON.parse(row.value) as Partial<SiteSettings> & { steps?: unknown }
    // Settings added in a newer version get their standard value on sites set up before it.
    return {
      ...DEFAULT_SETTINGS,
      ...stored,
      look: storedLook(stored.look),
      questions: cleanQuestions(stored.questions),
      links: cleanLinks(stored.links),
      processes: cleanProcesses(stored.processes, steps),
      demo: cleanDemo(stored.demo),
    }
  } catch {
    return DEFAULT_SETTINGS
  }
}

export const getAccent = () => getSettings().accent

// ---- Emails to clients -------------------------------------------------------------

/** The email texts the artist has changed in Settings. */
export function emailOverrides(): EmailOverrides {
  const row = db.prepare("SELECT value FROM settings WHERE key = 'emails'").get() as Row | undefined
  try {
    const stored = row ? (JSON.parse(row.value) as EmailOverrides) : {}
    for (const own of Object.values(stored)) if (own) own.body = asHtml(own.body)

    return stored
  } catch {
    return {}
  }
}

/** The artist's own text for an email where they wrote one, the default otherwise. */
export function emailText(key: EmailKey): EmailText {
  const own = emailOverrides()[key]
  const standard = emailTemplate(key)

  return { subject: own?.subject || standard.subject, body: own?.body || asHtml(standard.body) }
}

export function sendTemplate(to: string, key: EmailKey, values: Record<string, string>) {
  sendMail(to, renderEmail(emailText(key), values))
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
    stage: stageLabel(cm.status, processById(settings.processes, cm.process).steps),
    ...extra,
  })
}
