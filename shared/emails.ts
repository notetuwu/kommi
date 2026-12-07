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
  amount: 'the amount this email is about',
  extra: 'the extra this email is about',
  from: 'the first day of your time off',
  to: 'the last day of your time off',
  due: 'a sentence with the new due date, if there is one',
  unsubscribe: 'the link to leave the waitlist',
  stage: 'the name of the stage the commission is in, as you named it for its kind of work',
}

const FOLLOW = 'Follow "{title}" here:\n{link}\n\n{artist}'
const status = (key: string, label: string, news: string): EmailTemplate => ({
  key: `status_${key}`,
  label: `Status: ${label}`,
  when: `When you move a commission to "${label}".`,
  subject: `Your commission: ${label} - {artist}`,
  body: `Hi {name},\n\n${news}\n\n${FOLLOW}`,
  extra: ['stage'],
})
/** The working stages are named by the artist, differently for each kind of work, so their emails use {stage}. */
const workStatus = (key: string, label: string, news: string): EmailTemplate => ({
  ...status(key, label, news),
  subject: 'Your commission: {stage} - {artist}',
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
  {
    key: 'deposit',
    label: 'Accepted, deposit due',
    when: 'Instead of "Status: In queue", when you accept a request and a deposit is due before you start.',
    subject: 'Your commission is accepted - {artist}',
    body: `Hi {name},\n\nGood news - your commission has been accepted. A deposit of {amount} is due before I start; you can pay it from your tracking page.\n\n${FOLLOW}`,
    extra: ['amount'],
  },
  workStatus('sketch', 'Sketch', 'Work has started on your commission: {stage}.'),
  workStatus('in_progress', 'In progress', 'Your commission has moved on to the next stage: {stage}.'),
  workStatus('refining', 'Refining', 'Your commission has moved on to the next stage: {stage}.'),
  workStatus('detailing', 'Details', 'Your commission has moved on to the next stage: {stage}.'),
  workStatus('finishing', 'Final touches', 'Your commission is nearly there, on its last stage: {stage}.'),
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
    key: 'approval',
    label: 'Asking for approval',
    when: 'When you post an update and ask the client to approve it before you continue.',
    subject: 'Please take a look at your commission - {artist}',
    body: `Hi {name},\n\n{message}\n\nPlease have a look and tell me whether I can continue, or what you would like changed. You can answer on your tracking page.\n\n${FOLLOW}`,
    extra: ['message'],
  },
  {
    key: 'extra_added',
    label: 'Extra added',
    when: 'When you accept an extra the client asked for, or add one yourself.',
    subject: 'An extra for your commission - {artist}',
    body: `Hi {name},\n\n{extra} is now part of your commission, for {amount}.\n\n${FOLLOW}`,
    extra: ['extra', 'amount'],
  },
  {
    key: 'extra_declined',
    label: 'Extra declined',
    when: 'When you decline an extra the client asked for.',
    subject: 'About the extra you asked for - {artist}',
    body: `Hi {name},\n\nI am sorry, but I cannot add this to your commission: {extra}. Nothing changes about the rest.\n\n${FOLLOW}`,
    extra: ['extra', 'amount'],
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
    key: 'away',
    label: 'Time off',
    when: 'When you plan time off and choose to email clients with a running commission.',
    subject: 'I am away from {from} to {to} - {artist}',
    body: `Hi {name},\n\nI am away from {from} to {to}. {message}\n\n{due}\n\n${FOLLOW}`,
    extra: ['from', 'to', 'message', 'due'],
  },
  {
    key: 'lookup',
    label: 'Link to all their commissions',
    when: 'When a client asks for their link on the "Find my commissions" page.',
    subject: 'Your commissions - {artist}',
    body: 'Hi {name},\n\nHere is your personal page with all your commissions:\n{link}\n\nKeep this link private - anyone who has it can see your commissions.\n\n{artist}',
  },
  {
    key: 'waitlist',
    label: 'Waitlist: commissions are open',
    when: 'To everyone on the waitlist, when you open commissions again or press "Email the waitlist".',
    subject: 'Commissions are open - {artist}',
    body: 'Hi,\n\nYou asked to hear when my commissions open again: they are open now.\n\n{link}\n\nSlots can fill up quickly.\n\n{artist}\n\nYou are getting this because you joined the waitlist. To leave it: {unsubscribe}',
    extra: ['unsubscribe'],
  },
] as const satisfies readonly EmailTemplate[]

export type EmailKey = (typeof EMAIL_TEMPLATES)[number]['key']

/** The texts the artist has changed. Anything missing uses the default. */
export type EmailOverrides = Partial<Record<EmailKey, EmailText>>

export const EMAIL_SUBJECT_MAX = 150
/** Of the HTML, which is a good deal longer than the text in it. */
export const EMAIL_BODY_MAX = 20_000

export const emailTemplate = (key: EmailKey): EmailTemplate =>
  EMAIL_TEMPLATES.find((t) => t.key === key) ?? EMAIL_TEMPLATES[0]

/** Fills {placeholders} in. Unknown ones are left as typed, so a typo is easy to spot in a test email. */
export const fillEmail = (text: string, values: Record<string, string>): string =>
  text.replace(/\{(\w+)\}/g, (whole, name: string) => (Object.hasOwn(values, name) ? values[name] : whole))
