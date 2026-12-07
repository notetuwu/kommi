import { PIPELINE, STATUS_LABEL, STATUSES, type Status } from '../../shared/types'

/** "€1,234.50", "1.234,50", "45" or "45 USD", in cents. null when it is not an amount. */
export function readMoney(text: string): number | null {
  const digits = text.replace(/[^\d.,-]/g, '')
  if (!/^\d[\d.,]*$/.test(digits)) return null
  // The last sign is the decimal one when one or two digits follow it; every other sign only groups thousands.
  const decimal = digits.match(/[.,](\d{1,2})$/)
  const whole = (decimal ? digits.slice(0, -decimal[0].length) : digits).replace(/[.,]/g, '')
  const amount = Number(whole || '0') * 100 + (decimal ? Number(decimal[1].padEnd(2, '0')) : 0)

  return amount <= 100_000_000 ? amount : null
}

const two = (value: string) => value.padStart(2, '0')

/** A date as YYYY-MM-DD. `monthFirst` decides what 03/04/2026 means. null when it is not a real day. */
export function readDate(text: string, monthFirst: boolean): string | null {
  const iso = text.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/)
  const other = text.match(/^(\d{1,2})([./-])(\d{1,2})\2(\d{4}|\d{2})(?!\d)/)
  let date = ''
  if (iso) date = `${iso[1]}-${two(iso[2])}-${two(iso[3])}`
  else if (other) {
    const [, a, sign, b, y] = other
    const swap = monthFirst && sign === '/'
    date = `${y.length === 2 ? `20${y}` : y}-${two(swap ? a : b)}-${two(swap ? b : a)}`
  }

  const time = Date.parse(date)

  // A day that does not exist, such as 31 February, comes back as another one.
  return !Number.isNaN(time) && new Date(time).toISOString().slice(0, 10) === date ? date : null
}

const WORDS: [RegExp, Status][] = [
  [/declin|reject|abgelehnt/, 'declined'],
  [/cancel|refund|storn/, 'cancelled'],
  [/not\s*start|queue|accept|wait|to\s*do|todo|backlog|warte/, 'queued'],
  [/request|new|pending|anfrage/, 'requested'],
  [/sketch|skizze/, 'sketch'],
  [/final|polish|finishing/, 'finishing'],
  [/done|complet|finish|deliver|fertig|abgeschlossen/, 'completed'],
  [/progress|wip|working|line|colou?r|render|arbeit/, 'in_progress'],
]

/** What a status word in a spreadsheet most likely means. null when there is no telling. */
export function readStatus(text: string): Status | null {
  const word = text.trim().toLowerCase()
  if (!word) return null
  const exact = STATUSES.find((status) => status === word || STATUS_LABEL[status].toLowerCase() === word)

  return exact ?? WORDS.find(([pattern]) => pattern.test(word))?.[1] ?? null
}

export const IMPORT_STATUSES: Status[] = [...PIPELINE, 'declined', 'cancelled']
