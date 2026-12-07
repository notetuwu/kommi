import { Hono } from 'hono'
import { receiptNoteSchema, yearQuerySchema } from '../../shared/schemas/settings'
import type { Income } from '../../shared/types'
import { db } from '../core/db'
import type { AdminEnv, Row } from '../core/http'
import { validate } from '../core/validate'
import { getSettings } from '../site/settings'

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

/** The first day of the year and of the one after it: payments from the first up to the second count. */
const span = (year: number): [string, string] => [`${year}-01-01`, `${year + 1}-01-01`]

/** All twelve months of the year, also those in which nothing was paid. */
function monthTotals(year: number): Income['months'] {
  const rows = db
    .prepare(
      `SELECT substr(paid_at, 1, 7) AS month, SUM(amount) AS total, COUNT(*) AS count
       FROM payments
       WHERE paid_at >= ? AND paid_at < ?
       GROUP BY month`,
    )
    .all(...span(year)) as Row[]

  const paid = new Map(rows.map((r) => [r.month as string, r]))

  return Array.from({ length: 12 }, (_, i) => {
    const month = `${year}-${String(i + 1).padStart(2, '0')}`
    const row = paid.get(month)

    return { month, total: (row?.total as number) ?? 0, count: (row?.count as number) ?? 0 }
  })
}

/** Who paid the most that year. The same name counts as one client, however it was typed. */
function clientTotals(year: number): Income['clients'] {
  const rows = db
    .prepare(
      `SELECT c.client_name AS name, SUM(p.amount) AS total, COUNT(*) AS count
       FROM payments p JOIN commissions c ON c.id = p.commission_id
       WHERE p.paid_at >= ? AND p.paid_at < ?
       GROUP BY LOWER(TRIM(c.client_name))
       ORDER BY total DESC, name
       LIMIT 200`,
    )
    .all(...span(year)) as Row[]

  return rows.map((r) => ({ name: r.name as string, total: r.total as number, count: r.count as number }))
}

/** Every year with a payment, newest first, and always the year being looked at. */
function yearsWithIncome(year: number): number[] {
  const rows = db.prepare('SELECT DISTINCT CAST(substr(paid_at, 1, 4) AS INTEGER) AS year FROM payments').all() as Row[]
  const years = new Set(rows.map((r) => r.year as number))
  years.add(year)

  return [...years].sort((a, b) => b - a)
}

const EXPORT_HEADINGS = [
  'Date',
  'Client',
  'Contact',
  'Commission',
  'Type',
  'Method',
  'Note',
  'Amount',
  'Currency',
  'Commission number',
]

/** One line per payment of the year, in the order of the headings above. */
function exportLines(year: number): unknown[][] {
  const currency = getSettings().currency
  const rows = db
    .prepare(
      `SELECT p.paid_at, p.amount, p.method, p.note, c.id, c.client_name, c.client_contact, c.title, c.type_name
       FROM payments p JOIN commissions c ON c.id = p.commission_id
       WHERE p.paid_at >= ? AND p.paid_at < ?
       ORDER BY p.paid_at, p.id`,
    )
    .all(...span(year)) as Row[]

  return rows.map((r) => [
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
  ])
}

/** What was earned, for the artist's records and their tax return. */
export const incomeApi = new Hono<AdminEnv>()
  .get('/admin/income', validate('query', yearQuerySchema), (c) => {
    const year = yearOf(c.req.valid('query').year)
    const months = monthTotals(year)

    return c.json({
      years: yearsWithIncome(year),
      year,
      total: months.reduce((sum, m) => sum + m.total, 0),
      count: months.reduce((sum, m) => sum + m.count, 0),
      months,
      clients: clientTotals(year),
    } satisfies Income)
  })

  /** Every payment of the year as a spreadsheet file. */
  .get('/admin/income/export', validate('query', yearQuerySchema), (c) => {
    const year = yearOf(c.req.valid('query').year)
    const lines = [EXPORT_HEADINGS, ...exportLines(year)]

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
