// A client groups someone's commissions under one private link.
import type { ClientLink } from '../../shared/types'
import { db } from '../core/db'
import { now, type Row } from '../core/http'
import { newToken } from '../core/security'

export const normContact = (contact: string) => contact.trim().toLowerCase()

export function clientLink(clientId: number): ClientLink | null {
  const row = db
    .prepare(
      'SELECT cl.*, (SELECT COUNT(*) FROM commissions c WHERE c.client_id = cl.id) AS count FROM clients cl WHERE cl.id = ?',
    )
    .get(clientId) as Row | undefined
  return row ? { id: row.id, name: row.name, token: row.token, count: row.count } : null
}

export const clientByContact = (contact: string) =>
  normContact(contact)
    ? (db
        .prepare('SELECT * FROM clients WHERE LOWER(TRIM(contact)) = ? ORDER BY id LIMIT 1')
        .get(normContact(contact)) as Row | undefined)
    : undefined

export function createClient(name: string, contact: string): number {
  const result = db
    .prepare('INSERT INTO clients (token, name, contact, created_at) VALUES (?, ?, ?, ?)')
    .run(newToken(), name, contact.trim(), now())
  return Number(result.lastInsertRowid)
}
