import { Hono } from 'hono'
import { receiptNoteSchema, yearQuerySchema } from '../../shared/schemas/settings'
import type { Income } from '../../shared/types'
import { db } from '../db'
import type { AdminEnv, Row } from '../http'
import { getSettings } from '../settings'
import { validate } from '../validate'

/** The artist's own lines for receipts. Kept apart from the site settings, which every visitor can read. */
export function receiptNote(): string {
  const row = db.prepare("SELECT value FROM settings WHERE key = 'receipt'").get() as Row | undefined
  return row ? String(row.value) : ''
}

/** A spreadsheet must never read a cell as a formula, whatever a client typed into a name or a note. */
const cell = (value: unknown) => {
  const raw = String(value ?? '')
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw
  return `"${safe.replace(/"/g, '""')}"`
}

const yearOf = (value: string | undefined): number => {
  const year = Number(value)
  return Number.isInteger(year) && year >= 2000 && year <= 2200 ? year : new Date().getFullYear()
}

/** What was earned, for the artist's records and their tax return. */
export const incomeApi = new Hono<AdminEnv>()
  .get('/admin/income', validate('query', yearQuerySchema), (c) => {
    const year = yearOf(c.req.valid('query').year)
    const from = `${year}-01-01`
    const to = `${year + 1}-01-01`
    const perMonth = new Map(
      (
        db
          .prepare(
            'SELECT substr(paid_at, 1, 7) AS month, SUM(amount) AS total, COUNT(*) AS count FROM payments WHERE paid_at >= ? AND paid_at < ? GROUP BY month',
          )
          .all(from, to) as Row[]
      ).map((r) => [r.month as string, r]),
    )
    const months = Array.from({ length: 12 }, (_, i) => {
      const month = `${year}-${String(i + 1).padStart(2, '0')}`
      return {
        month,
        total: (perMonth.get(month)?.total as number) ?? 0,
        count: (perMonth.get(month)?.count as number) ?? 0,
      }
    })
    const clients = (
      db
        .prepare(
          `SELECT c.client_name AS name, SUM(p.amount) AS total, COUNT(*) AS count
           FROM payments p JOIN commissions c ON c.id = p.commission_id
           WHERE p.paid_at >= ? AND p.paid_at < ?
           GROUP BY LOWER(TRIM(c.client_name)) ORDER BY total DESC, name LIMIT 200`,
        )
        .all(from, to) as Row[]
    ).map((r) => ({ name: r.name as string, total: r.total as number, count: r.count as number }))
    const years = (
      db
        .prepare('SELECT DISTINCT CAST(substr(paid_at, 1, 4) AS INTEGER) AS year FROM payments ORDER BY year DESC')
        .all() as Row[]
    ).map((r) => r.year as number)
    if (!years.includes(year)) years.push(year)
    return c.json({
      years: years.sort((a, b) => b - a),
      year,
      total: months.reduce((sum, m) => sum + m.total, 0),
      count: months.reduce((sum, m) => sum + m.count, 0),
      months,
      clients,
    } satisfies Income)
  })

  /** Every payment of the year as a spreadsheet file. */
  .get('/admin/income/export', validate('query', yearQuerySchema), (c) => {
    const year = yearOf(c.req.query('year'))
    const currency = getSettings().currency
    const rows = db
      .prepare(
        `SELECT p.paid_at, p.amount, p.method, p.note, c.id, c.client_name, c.client_contact, c.title, c.type_name
         FROM payments p JOIN commissions c ON c.id = p.commission_id
         WHERE p.paid_at >= ? AND p.paid_at < ? ORDER BY p.paid_at, p.id`,
      )
      .all(`${year}-01-01`, `${year + 1}-01-01`) as Row[]
    const lines = [
      ['Date', 'Client', 'Contact', 'Commission', 'Type', 'Method', 'Note', 'Amount', 'Currency', 'Commission number'],
      ...rows.map((r) => [
        r.paid_at,
        r.client_name,
        r.client_contact,
        r.title,
        r.type_name,
        r.method,
        r.note,
        (r.amount / 100).toFixed(2),
        currency,
        r.id,
      ]),
    ]
    // The mark at the start tells Excel the file is UTF-8, so names with accents come out right.
    const csv = `﻿${lines.map((line) => line.map(cell).join(',')).join('\r\n')}\r\n`
    return c.body(csv, 200, {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="income-${year}.csv"`,
      'Cache-Control': 'private, no-store',
    })
  })

  .get('/admin/receipt-note', (c) => c.json({ note: receiptNote() }))

  .put('/admin/receipt-note', validate('json', receiptNoteSchema), (c) => {
    const { note } = c.req.valid('json')
    db.prepare(
      "INSERT INTO settings (key, value) VALUES ('receipt', ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value",
    ).run(note)
    return c.json({ note })
  })
