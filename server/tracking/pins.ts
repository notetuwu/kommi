// Pins: spots a client marked on a preview picture, each with a note on what to change there.
import type { Pin } from '../../shared/types'
import { db } from '../core/db'
import type { Row } from '../core/http'

export interface NewPin {
  imageId: number
  x: number
  y: number
  note: string
}

/** All pins on a commission, by the update they belong to. */
export function pinsOf(commissionId: number): Map<number, Pin[]> {
  const rows = db
    .prepare(
      `SELECT p.*, ui.update_id FROM pins p JOIN update_images ui ON ui.id = p.image_id
       JOIN updates u ON u.id = ui.update_id WHERE u.commission_id = ? ORDER BY p.number`,
    )
    .all(commissionId) as Row[]

  const byUpdate = new Map<number, Pin[]>()
  for (const r of rows) {
    const pin = { id: r.id, imageId: r.image_id, number: r.number, x: r.x, y: r.y, note: r.note, done: !!r.done }
    byUpdate.set(r.update_id, [...(byUpdate.get(r.update_id) ?? []), pin])
  }

  return byUpdate
}

/** Whether every pin sits on a picture of this update. */
export function pinsFit(updateId: number, pins: NewPin[]): boolean {
  const rows = db.prepare('SELECT id FROM update_images WHERE update_id = ?').all(updateId) as Row[]
  const images = new Set(rows.map((r) => r.id))

  return pins.every((pin) => images.has(pin.imageId))
}

export function addPins(pins: NewPin[]) {
  const insert = db.prepare('INSERT INTO pins (image_id, number, x, y, note) VALUES (?, ?, ?, ?, ?)')
  pins.forEach((pin, index) => {
    insert.run(pin.imageId, index + 1, pin.x, pin.y, pin.note)
  })
}

/** Ticks a pin off, or opens it again. False when it is not on this commission. */
export const tickPin = (commissionId: number, pinId: number, done: boolean): boolean =>
  db
    .prepare(
      `UPDATE pins SET done = ? WHERE id = ? AND image_id IN
       (SELECT ui.id FROM update_images ui JOIN updates u ON u.id = ui.update_id WHERE u.commission_id = ?)`,
    )
    .run(done ? 1 : 0, pinId, commissionId).changes > 0
