import type { ImportRow } from '../../shared/schemas/import'
import type { Status } from '../../shared/types'
import { readDate, readMoney, readStatus } from './values'

export type FieldKey = keyof ImportRow

/** What a column can be, and how its heading is usually worded. */
export const FIELDS: { key: FieldKey; label: string; looksLike: RegExp }[] = [
  { key: 'clientContact', label: 'Contact', looksLike: /contact|e-?mail|discord|twitter|handle|kontakt/i },
  { key: 'clientName', label: 'Client name', looksLike: /client|customer|buyer|^name$|kunde|username|commissioner/i },
  { key: 'title', label: 'Title', looksLike: /title|titel|project|commission name/i },
  { key: 'typeName', label: 'Type', looksLike: /type|typ$|category|tier|kategorie/i },
  { key: 'status', label: 'Status', looksLike: /status|stage|state|stand/i },
  { key: 'paid', label: 'Paid', looksLike: /paid|received|payment|bezahlt/i },
  { key: 'price', label: 'Price', looksLike: /price|cost|amount|total|preis|betrag/i },
  { key: 'dueDate', label: 'Due date', looksLike: /due|deadline|fällig|deliver/i },
  { key: 'date', label: 'Date commissioned', looksLike: /date|created|ordered|started|datum/i },
  { key: 'description', label: 'What they asked for', looksLike: /desc|detail|brief|request|beschreibung/i },
  { key: 'privateNotes', label: 'Private notes', looksLike: /note|comment|notiz/i },
]

/** Which column holds what: for each field its column number, or -1. */
export type Mapping = Record<FieldKey, number>

/** Matches columns to fields by their headings; every column is used once. */
export function guess(headings: string[]): Mapping {
  const mapping = Object.fromEntries(FIELDS.map(({ key }) => [key, -1])) as Mapping
  const used = new Set<number>()
  for (const { key, looksLike } of FIELDS) {
    const column = headings.findIndex((heading, i) => !used.has(i) && looksLike.test(heading))
    if (column < 0) continue
    mapping[key] = column
    used.add(column)
  }

  return mapping
}

export interface Options {
  monthFirst: boolean
  /** For rows whose status is missing or not understood. */
  status: Status
}

/** One line of the spreadsheet, as it would be imported. `problems` are values that could not be read. */
export interface Read {
  row: ImportRow
  problems: string[]
  /** Cannot be imported at all. */
  broken: boolean
}

export function readRow(cells: string[], mapping: Mapping, options: Options): Read {
  const problems: string[] = []
  const text = (key: FieldKey) => (mapping[key] >= 0 ? (cells[mapping[key]] ?? '') : '')
  const value = <T>(key: FieldKey, label: string, read: (raw: string) => T | null): T | null => {
    const raw = text(key)
    if (!raw) return null
    const result = read(raw)
    if (result === null) problems.push(`${label}: "${raw.slice(0, 30)}"`)

    return result
  }

  const date = (raw: string) => readDate(raw, options.monthFirst)
  const price = value('price', 'Price', readMoney)
  // Some lists only say whether it was paid.
  const paidWord = text('paid').toLowerCase()
  const readPaid = () => {
    if (/^(yes|y|true|x|paid|full|ja|✓|✔)$/.test(paidWord)) return price
    if (/^(no|n|false|unpaid|nein|-)$/.test(paidWord)) return null

    return value('paid', 'Paid', readMoney)
  }

  const paid = readPaid()

  const row: ImportRow = {
    clientName: text('clientName'),
    clientContact: text('clientContact'),
    title: text('title'),
    typeName: text('typeName'),
    description: text('description'),
    privateNotes: text('privateNotes'),
    status: value('status', 'Status', readStatus) ?? options.status,
    price,
    paid,
    dueDate: value('dueDate', 'Due date', date),
    date: value('date', 'Date', date),
  }

  if (!row.clientName) problems.push('No client name')

  return { row, problems, broken: !row.clientName }
}
