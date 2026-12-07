// Away mode: time off that visitors are told about, with due dates moved back.
import { ACTIVE, type Away, addDays, awayDays, type Commission, type SiteSettings } from '../../shared/types'
import { COMMISSION_SELECT } from '../commissions/commissions'
import { mapCommission } from '../commissions/model'
import { db } from '../core/db'
import { now, type Row } from '../core/http'

const today = () => new Date().toISOString().slice(0, 10)

/** The time off that is planned or running; null once it is over. */
export function awayNow(): Away | null {
  const row = db.prepare("SELECT value FROM settings WHERE key = 'away'").get() as Row | undefined
  if (!row) return null
  const away = JSON.parse(row.value) as Away

  return away.to >= today() ? away : null
}

/** Whether requests are taken today, slots aside. */
export function takesRequests(settings: SiteSettings): boolean {
  const away = awayNow()
  return settings.open && !(away && !away.requests && away.from <= today())
}

export const endAway = () => db.prepare("DELETE FROM settings WHERE key = 'away'").run()

export function runningCommissions(): Commission[] {
  const rows = db
    .prepare(`${COMMISSION_SELECT} WHERE c.status IN (${ACTIVE.map(() => '?').join(',')}) ORDER BY c.id`)
    .all(...ACTIVE) as Row[]

  return rows.map((row) => mapCommission(row))
}

/** Saves the time off and moves the due dates that were picked. Only dates on or after its first day can move. */
export const startAway = db.transaction((away: Away, shift: number[]) => {
  db.prepare(
    "INSERT INTO settings (key, value) VALUES ('away', ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value",
  ).run(JSON.stringify(away))
  const move = db.prepare('UPDATE commissions SET due_date = ?, updated_at = ? WHERE id = ?')
  for (const cm of runningCommissions())
    if (cm.dueDate && cm.dueDate >= away.from && shift.includes(cm.id))
      move.run(addDays(cm.dueDate, awayDays(away)), now(), cm.id)
})
