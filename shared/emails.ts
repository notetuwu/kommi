// The emails clients receive. Each has a default text; the artist can replace any of them in Settings.

export interface EmailText {
  subject: string
  body: string
}

export interface EmailTemplate extends EmailText {
  key: string
  /** Short name shown in Settings. */
  label: string
  /** When this email goes out. */
  when: string
  /** Placeholders this email can use, besides the ones every email has. */
  extra?: string[]
}

/** Placeholders every email understands. Written as {name} in the text. */
export const EMAIL_PLACEHOLDERS: Record<string, string> = {
  name: "the client's first name",
  title: 'the title of the commission',
  link: 'the link for this email (confirmation, tracking page or personal page)',
  artist: 'your artist name',
}

export const EXTRA_PLACEHOLDERS: Record<string, string> = {
  message: 'the text of your update',
}

const FOLLOW = 'Follow "{title}" here:\n{link}\n\n{artist}'
const status = (key: string, label: string, news: string): EmailTemplate => ({
  key: `status_${key}`,
  label: `Status: ${label}`,
  when: `When you move a commission to "${label}".`,
  subject: `Your commission: ${label} - {artist}`,
  body: `Hi {name},\n\n${news}\n\n${FOLLOW}`,
})

export const EMAIL_TEMPLATES = [
  {
    key: 'confirm',
    label: 'Confirm a request',
    when: 'Right after someone sends a request, when requests must be confirmed by email. The request only reaches you once they open the link.',
    subject: 'Please confirm your commission request - {artist}',
    body: 'Hi {name},\n\nThank you for your request "{title}". Please confirm it with this link so that it reaches me:\n{link}\n\nThe link works for 48 hours. If you did not send a request, just ignore this email - nothing happens without the confirmation.\n\n{artist}',
  },
  {
    key: 'received',
    label: 'Request received',
    when: 'After a client has confirmed their request.',
    subject: 'Your request is in - {artist}',
    body: 'Hi {name},\n\nYour request "{title}" has reached me. I will look it over and get back to you soon.\n\nYou can follow it here at any time:\n{link}\n\nKeep this link private - anyone who has it can see your commission.\n\n{artist}',
  },
  status('queued', 'In queue', 'Good news - your commission has been accepted and is now in the queue.'),
  status('sketch', 'Sketch', 'Work has started on your commission: the sketch is underway.'),
  status('in_progress', 'In progress', 'Your commission is in progress - lines and colours are happening.'),
  status('finishing', 'Final touches', 'Your commission is nearly there - just the final touches left.'),
  status('completed', 'Completed', 'Your commission is finished! Thank you so much.'),
  status('declined', 'Declined', 'Thank you for your request. Unfortunately I am not able to take this one on.'),
  status('cancelled', 'Cancelled', 'Your commission has been cancelled.'),
  {
    key: 'update',
    label: 'New update',
    when: 'When you post an update or preview images on a commission.',
    subject: 'An update on your commission - {artist}',
    body: `Hi {name},\n\n{message}\n\n${FOLLOW}`,
    extra: ['message'],
  },
  {
    key: 'files_ready',
    label: 'Finished files ready',
    when: 'When you upload finished files the client can download straight away.',
    subject: 'Your finished files are ready - {artist}',
    body: `Hi {name},\n\nYour finished files are ready to download from your tracking page.\n\n${FOLLOW}`,
  },
  {
    key: 'files_locked',
    label: 'Finished files waiting for payment',
    when: 'When you upload finished files that stay locked until the commission is paid in full.',
    subject: 'Your finished files are ready - {artist}',
    body: `Hi {name},\n\nYour finished files are uploaded. They unlock for download on your tracking page as soon as the commission is paid in full.\n\n${FOLLOW}`,
  },
  {
    key: 'lookup',
    label: 'Link to all their commissions',
    when: 'When a client asks for their link on the "Find my commissions" page.',
    subject: 'Your commissions - {artist}',
    body: 'Hi {name},\n\nHere is your personal page with all your commissions:\n{link}\n\nKeep this link private - anyone who has it can see your commissions.\n\n{artist}',
  },
] as const satisfies readonly EmailTemplate[]

export type EmailKey = (typeof EMAIL_TEMPLATES)[number]['key']

/** The texts the artist has changed. Anything missing uses the default. */
export type EmailOverrides = Partial<Record<EmailKey, EmailText>>

export const EMAIL_SUBJECT_MAX = 150
export const EMAIL_BODY_MAX = 4000

export const emailTemplate = (key: EmailKey): EmailTemplate => EMAIL_TEMPLATES.find((t) => t.key === key)!

/** Fills {placeholders} in. Unknown ones are left as typed, so a typo is easy to spot in a test email. */
export const fillEmail = (text: string, values: Record<string, string>): string =>
  text.replace(/\{(\w+)\}/g, (whole, name: string) => (Object.hasOwn(values, name) ? values[name] : whole))
