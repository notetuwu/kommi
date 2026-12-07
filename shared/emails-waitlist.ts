import type { EmailTemplate } from './emails'

/** The emails to people on the waitlist, part of EMAIL_TEMPLATES in shared/emails.ts. */
export const WAITLIST_EMAILS = [
  {
    key: 'waitlist_confirm',
    label: 'Waitlist: confirm your address',
    when: 'Right after someone joins the waitlist, when requests must be confirmed by email. They are only in line once they open the link.',
    subject: 'Please confirm your place on the waitlist - {artist}',
    body: 'Hi,\n\nPlease confirm that you want to be on my waitlist with this link:\n{link}\n\nThe link works for 48 hours. If this was not you, just ignore this email - nothing happens without the confirmation.\n\n{artist}',
  },
  {
    key: 'waitlist',
    label: 'Waitlist: commissions are open',
    when: 'To everyone on the waitlist, when you open commissions again or press "Email the waitlist".',
    subject: 'Commissions are open - {artist}',
    body: 'Hi,\n\nYou asked to hear when my commissions open again: they are open now.\n\n{link}\n\nSlots can fill up quickly.\n\n{artist}\n\nYou are getting this because you joined the waitlist. To leave it: {unsubscribe}',
    extra: ['unsubscribe'],
  },
  {
    key: 'waitlist_slot',
    label: 'Waitlist: a slot is free',
    when: 'First come, first served: to everyone waiting for a type when one of its slots frees up.',
    subject: 'A slot for {type} is free - {artist}',
    body: 'Hi,\n\nA slot for {type} has just opened up. Whoever requests first gets it:\n\n{link}\n\n{artist}\n\nYou are getting this because you joined the waitlist for {type}. To leave it: {unsubscribe}',
    extra: ['type', 'unsubscribe'],
  },
  {
    key: 'waitlist_turn',
    label: 'Waitlist: your turn',
    when: 'Queue: to the first in line when a slot frees up. The slot is held for them until the time in {until}.',
    subject: 'Your turn: a slot for {type} is held for you - {artist}',
    body: 'Hi,\n\nIt is your turn: a slot for {type} is free, and it is held for you until {until}. Send your request with this link:\n\n{link}\n\nAfter that it goes to the next person in line.\n\n{artist}\n\nTo leave the waitlist: {unsubscribe}',
    extra: ['type', 'until', 'unsubscribe'],
  },
] as const satisfies readonly EmailTemplate[]
