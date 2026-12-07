import { Hono } from 'hono'
import { importSchema } from '../../shared/schemas/import'
import { db } from '../core/db'
import type { AdminEnv } from '../core/http'
import { validate } from '../core/validate'
import { insertCommission } from './commissions'

/** Commissions from a spreadsheet. All of them are added or none, and nobody is emailed. */
export const importApi = new Hono<AdminEnv>().post('/admin/import', validate('json', importSchema), (c) => {
  const { rows } = c.req.valid('json')
  const dated = db.prepare('UPDATE commissions SET created_at = ?, private_notes = ? WHERE id = ?')
  const payment = db.prepare(
    "INSERT INTO payments (commission_id, amount, method, note, paid_at) VALUES (?, ?, 'Other', 'Imported', ?)",
  )
  db.transaction(() => {
    for (const { paid, date, privateNotes, ...row } of rows) {
      const day = date ?? new Date().toISOString().slice(0, 10)
      const title = row.title || `${row.typeName || 'Commission'} for ${row.clientName}`
      const { id } = insertCommission({ ...row, title, refs: '' })

      dated.run(`${day}T12:00:00.000Z`, privateNotes, id)
      if (paid) payment.run(id, paid, day)
    }
  })()

  return c.json({ added: rows.length }, 201)
})
