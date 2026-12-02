import nodemailer, { type Transporter } from 'nodemailer'
import { type EmailConfig, emailConfig, onConnectionsChange } from './secrets'

// Email is optional: until it is set up the app works the same, it just sends nothing.
export const mailEnabled = () => !!emailConfig()
/** Where the artist gets their own notifications. */
export const artistEmail = () => emailConfig()?.notify ?? ''

export const looksLikeEmail = (value: string) => /^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]{2,}$/.test(value)

/** Splits "Name <address>" into its two parts. */
export function parseSender(from: string): { name: string; email: string } {
  const match = from.match(/^\s*(.*?)\s*<([^<>]+)>\s*$/)
  return match ? { name: match[1].replace(/^"|"$/g, ''), email: match[2].trim() } : { name: '', email: from.trim() }
}

let transport: { key: string; smtp: Transporter } | null = null
onConnectionsChange(() => (transport = null))

async function post(url: string, headers: Record<string, string>, body: unknown) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(20_000),
  })
  if (res.ok) return
  const data = (await res.json().catch(() => null)) as { message?: string } | null
  throw new Error(data?.message ?? `The email service answered with error ${res.status}.`)
}

/** Sends one email with the given settings. Throws with a readable reason when it cannot. */
export async function sendWith(config: EmailConfig, to: string, rawSubject: string, text: string): Promise<void> {
  const subject = rawSubject.replace(/[\r\n]+/g, ' ').slice(0, 160)
  if (config.provider === 'resend') {
    return post(
      'https://api.resend.com/emails',
      { Authorization: `Bearer ${config.secret}` },
      { from: config.from, to: [to], subject, text },
    )
  }
  if (config.provider === 'brevo') {
    const sender = parseSender(config.from)
    return post(
      'https://api.brevo.com/v3/smtp/email',
      { 'api-key': config.secret },
      { sender: sender.name ? sender : { email: sender.email }, to: [{ email: to }], subject, textContent: text },
    )
  }
  const key = JSON.stringify([config.host, config.port, config.user, config.secret])
  if (transport?.key !== key) {
    const smtp = nodemailer.createTransport({
      host: config.host,
      port: config.port,
      secure: config.port === 465,
      auth: config.user ? { user: config.user, pass: config.secret } : undefined,
      connectionTimeout: 15_000,
    })
    transport = { key, smtp }
  }
  await transport.smtp.sendMail({ from: config.from, to, subject, text })
}

/** Sends in the background. A mail problem is logged and never breaks the request that caused it. */
export function sendMail(to: string, subject: string, text: string): void {
  const config = emailConfig()
  if (!config || !looksLikeEmail(to)) return
  sendWith(config, to, subject, text).catch((err: Error) =>
    console.error(`[mail] could not send "${subject}": ${err.message}`),
  )
}

/** Sends and waits for the result, so a problem can be shown to whoever asked (the test email in Settings). */
export async function sendMailNow(to: string, subject: string, text: string): Promise<void> {
  const config = emailConfig()
  if (!config) throw new Error('Email is not set up yet.')
  await sendWith(config, to, subject, text)
}
