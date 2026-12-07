// The private calendar: due dates of open commissions, for a phone or Google calendar to subscribe to.
import { ACTIVE } from '../../shared/types'
import { db } from '../core/db'
import type { Row } from '../core/http'
import { newToken } from '../core/security'
import { getSettings } from './settings'

/** The secret part of the calendar's address. null while it is switched off. */
export function calendarToken(): string | null {
  const row = db.prepare("SELECT value FROM settings WHERE key = 'calendar'").get() as Row | undefined
  return row?.value ?? null
}

/** Makes a new address. An older one stops working. */
export function renewCalendar(): string {
  const token = newToken()
  db.prepare(
    "INSERT INTO settings (key, value) VALUES ('calendar', ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value",
  ).run(token)

  return token
}

export const stopCalendar = () => db.prepare("DELETE FROM settings WHERE key = 'calendar'").run()

const icsText = (text: string) =>
  text
    .replace(/[\\;,]/g, (sign) => `\\${sign}`)
    .replace(/\r?\n/g, '\\n')
    .replace(/[\u0000-\u001F\u007F]/g, ' ')

/** Calendar files allow at most 75 bytes per line; longer ones go on after a line break and a space. */
function fold(line: string): string {
  const lines: string[] = []
  let current = ''
  for (const sign of line) {
    if (Buffer.byteLength(current + sign) > 74) {
      lines.push(current)
      current = ' '
    }

    current += sign
  }

  return [...lines, current].join('\r\n')
}

const compact = (date: string) => date.replace(/-/g, '')
const dayAfter = (date: string) => new Date(Date.parse(date) + 86_400_000).toISOString().slice(0, 10)

/** The calendar file. `site` is the address of the site, for the links in it. */
export function calendarFile(site: string): string {
  const rows = db
    .prepare(
      `SELECT id, title, client_name, due_date, updated_at FROM commissions
       WHERE due_date IS NOT NULL AND status IN (${ACTIVE.map(() => '?').join(',')}) ORDER BY due_date, id`,
    )
    .all(...ACTIVE) as Row[]

  const stamp = (iso: string) => `${iso.slice(0, 19).replace(/[-:]/g, '')}Z`
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Kommi//Commissions//EN',
    `X-WR-CALNAME:${icsText(`${getSettings().artistName}: commissions`)}`,
    'REFRESH-INTERVAL;VALUE=DURATION:PT1H',
    'X-PUBLISHED-TTL:PT1H',
  ]

  for (const row of rows) {
    lines.push(
      'BEGIN:VEVENT',
      `UID:commission-${row.id}@${new URL(site).host}`,
      `DTSTAMP:${stamp(row.updated_at)}`,
      `DTSTART;VALUE=DATE:${compact(row.due_date)}`,
      `DTEND;VALUE=DATE:${compact(dayAfter(row.due_date))}`,
      `SUMMARY:${icsText(`Due: ${row.title}`)}`,
      `DESCRIPTION:${icsText(`For ${row.client_name}\n${site}/admin/c/${row.id}`)}`,
      'TRANSP:TRANSPARENT',
      'END:VEVENT',
    )
  }

  lines.push('END:VCALENDAR')

  return `${lines.map(fold).join('\r\n')}\r\n`
}
