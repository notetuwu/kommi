// What the artist picked for the stream: the current piece, and the order of the queue.
import type { StreamQueue } from '../../shared/types'
import { db } from '../core/db'
import type { Row } from '../core/http'

const stored = (key: string): string | null =>
  (db.prepare('SELECT value FROM settings WHERE key = ?').get(key) as Row | undefined)?.value ?? null

const store = (key: string, value: string) =>
  db
    .prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value')
    .run(key, value)

export function currentId(): number | null {
  const value = stored('stream-current')
  return value === null ? null : Number(value)
}

export function setCurrent(id: number | null) {
  if (id === null) db.prepare("DELETE FROM settings WHERE key = 'stream-current'").run()
  else store('stream-current', String(id))
}

export function streamQueue(): StreamQueue {
  const value = stored('stream-queue')
  return value ? (JSON.parse(value) as StreamQueue) : { order: [], hidden: [] }
}

export const setQueue = (queue: StreamQueue) => store('stream-queue', JSON.stringify(queue))

/** The open commissions as the artist put them in order, without those left out. */
export function inOrder(rows: Row[]): Row[] {
  const { order, hidden } = streamQueue()
  const place = (r: Row) => (order.includes(r.id) ? order.indexOf(r.id) : order.length)

  return rows
    .filter((r) => !hidden.includes(r.id))
    .sort((a, b) => place(a) - place(b) || a.id - b.id)
    .slice(0, 50)
}
