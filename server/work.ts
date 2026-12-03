// The work timer: how long the artist spent on each commission.
import type { RunningTimer, TypeHours, WorkEntry } from '../shared/types'
import { db } from './db'
import { now, type Row } from './http'

const entry = (r: Row): WorkEntry => ({ id: r.id, startedAt: r.started_at, seconds: r.seconds })

export const workOf = (commissionId: number): WorkEntry[] =>
  (
    db
      .prepare('SELECT * FROM work_time WHERE commission_id = ? ORDER BY started_at DESC, id DESC')
      .all(commissionId) as Row[]
  ).map(entry)

export function runningTimer(userId: number): RunningTimer | null {
  const row = db
    .prepare(
      `SELECT w.*, c.title FROM work_time w JOIN commissions c ON c.id = w.commission_id
       WHERE w.user_id = ? AND w.seconds IS NULL`,
    )
    .get(userId) as Row | undefined
  return row ? { commissionId: row.commission_id, title: row.title, startedAt: row.started_at } : null
}

/** Stops whatever this account is timing. */
export function stopTimer(userId: number) {
  const row = db.prepare('SELECT id, started_at FROM work_time WHERE user_id = ? AND seconds IS NULL').get(userId) as
    | Row
    | undefined
  if (!row) return
  const seconds = Math.max(1, Math.round((Date.now() - Date.parse(row.started_at)) / 1000))
  db.prepare('UPDATE work_time SET seconds = ? WHERE id = ?').run(seconds, row.id)
}

/** Starts timing a commission. One that was running elsewhere stops. */
export const startTimer = db.transaction((userId: number, commissionId: number) => {
  stopTimer(userId)
  db.prepare('INSERT INTO work_time (commission_id, user_id, started_at) VALUES (?, ?, ?)').run(
    commissionId,
    userId,
    now(),
  )
})

export const addWork = (userId: number, commissionId: number, date: string, minutes: number) =>
  db
    .prepare('INSERT INTO work_time (commission_id, user_id, started_at, seconds) VALUES (?, ?, ?, ?)')
    .run(commissionId, userId, date, minutes * 60)

/** Corrects a finished entry. False when there is none. */
export const editWork = (commissionId: number, id: number, minutes: number): boolean =>
  db
    .prepare('UPDATE work_time SET seconds = ? WHERE id = ? AND commission_id = ? AND seconds IS NOT NULL')
    .run(minutes * 60, id, commissionId).changes > 0

export const removeWork = (commissionId: number, id: number): boolean =>
  db.prepare('DELETE FROM work_time WHERE id = ? AND commission_id = ?').run(id, commissionId).changes > 0

/** What an hour brought in, per type: finished commissions with tracked time only, so the numbers are whole. */
export const hoursByType = (): TypeHours[] =>
  db
    .prepare(
      `SELECT name, COUNT(*) AS count, SUM(seconds) AS seconds, SUM(earned) AS earned FROM (
         SELECT COALESCE(NULLIF(c.type_name, ''), 'Custom') AS name,
           (SELECT SUM(seconds) FROM work_time w WHERE w.commission_id = c.id) AS seconds,
           (SELECT COALESCE(SUM(amount), 0) FROM payments p WHERE p.commission_id = c.id) AS earned
         FROM commissions c WHERE c.status = 'completed')
       WHERE seconds > 0 GROUP BY name ORDER BY SUM(earned) * 1.0 / SUM(seconds) DESC, name`,
    )
    .all() as TypeHours[]
