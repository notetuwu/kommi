import type { Context } from 'hono'
import type { Commission, CommissionDetail, PublicTrack, Status } from '../shared/types'
import { clientByContact, clientLink, normContact } from './clients'
import { db } from './db'
import { fail } from './errors'
import { removeFile } from './files'
import { now, type Row } from './http'
import { removeImage, type storeReference } from './images'
import { filesOf, filesReleased, mapAttachment, mapCommission, mapPayment, updatesOf } from './model'
import { newTrackingCode } from './security'
import { isBlocked } from './spam'

export const COMMISSION_SELECT = `
  SELECT c.*, COALESCE((SELECT SUM(amount) FROM payments p WHERE p.commission_id = c.id), 0) AS paid
  FROM commissions c`

export function getDetail(id: number): CommissionDetail {
  const row = db.prepare(`${COMMISSION_SELECT} WHERE c.id = ?`).get(id) as Row | undefined
  if (!row) fail(404, 'Commission not found.')
  return {
    ...mapCommission(row!),
    payments: db.prepare('SELECT * FROM payments WHERE commission_id = ? ORDER BY paid_at DESC, id DESC').all(id).map((r) => mapPayment(r as Row)),
    updates: updatesOf(id),
    attachments: db.prepare('SELECT * FROM attachments WHERE commission_id = ? ORDER BY id').all(id).map((r) => mapAttachment(r as Row)),
    files: filesOf(id),
    senderBlocked: isBlocked(row!.client_contact, row!.request_ip ?? ''),
    canBlock: !!(normContact(row!.client_contact) || row!.request_ip),
    client: row!.client_id ? clientLink(row!.client_id) : null,
    returningClient: row!.client_id
      ? null
      : (() => {
          const match = clientByContact(row!.client_contact)
          const link = match ? clientLink(match.id) : null
          return link ? { id: link.id, name: link.name, count: link.count } : null
        })(),
  }
}

export const touch = (id: number) => db.prepare('UPDATE commissions SET updated_at = ? WHERE id = ?').run(now(), id)

export function insertCommission(input: {
  clientName: string
  clientContact: string
  typeName: string
  title: string
  description: string
  refs: string
  status: Status
  price: number | null
  dueDate: string | null
  /** Where a request from the public form came from. */
  requestIp?: string
}): { id: number; code: string } {
  const code = newTrackingCode()
  const stamp = now()
  const result = db
    .prepare(
      `INSERT INTO commissions (code, client_name, client_contact, type_name, title, description, refs, status, price, due_date, created_at, updated_at, request_ip)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(code, input.clientName, input.clientContact, input.typeName, input.title, input.description, input.refs, input.status, input.price, input.dueDate, stamp, stamp, input.requestIp || null)
  return { id: Number(result.lastInsertRowid), code }
}

export type StoredReference = Awaited<ReturnType<typeof storeReference>> & { name: string }

export function insertAttachments(commissionId: number, images: StoredReference[]) {
  const insert = db.prepare('INSERT INTO attachments (commission_id, file_key, ext, mime, name, size, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
  db.transaction(() => {
    for (const image of images) insert.run(commissionId, image.key, image.ext, image.mime, image.name, image.size, now())
  })()
}

/** Removes a commission with everything stored for it. False when it does not exist. */
export function deleteCommission(id: number): boolean {
  const files = db.prepare('SELECT file_key, ext FROM attachments WHERE commission_id = ?').all(id) as Row[]
  const finished = db.prepare('SELECT file_key FROM deliverables WHERE commission_id = ?').all(id) as Row[]
  const previews = db.prepare('SELECT ui.file_key FROM update_images ui JOIN updates u ON u.id = ui.update_id WHERE u.commission_id = ?').all(id) as Row[]
  const result = db.prepare('DELETE FROM commissions WHERE id = ?').run(id)
  if (!result.changes) return false
  for (const file of files) removeImage('refs', file.file_key, file.ext)
  for (const file of finished) removeFile(file.file_key)
  for (const image of previews) removeImage('updates', image.file_key)
  return true
}

/** Looks a commission up by tracking code for the public routes below. */
export function commissionByCode(c: Context): Commission {
  const code = (c.req.param('code') ?? '').toLowerCase()
  const row = /^[a-z0-9]{12}$/.test(code) ? (db.prepare(`${COMMISSION_SELECT} WHERE c.code = ?`).get(code) as Row | undefined) : undefined
  if (!row) fail(404, 'No commission found for that code.')
  return mapCommission(row!)
}

/** What the client may see of their commission. */
export function publicTrack(cm: Commission): PublicTrack {
  const track: PublicTrack = {
    code: cm.code,
    clientName: cm.clientName.split(/\s+/)[0] ?? '',
    typeName: cm.typeName,
    title: cm.title,
    status: cm.status,
    // The starting price is only an estimate until the request has been accepted.
    price: cm.status === 'requested' ? null : cm.price,
    paid: cm.paid,
    dueDate: cm.dueDate,
    createdAt: cm.createdAt,
    updates: updatesOf(cm.id),
    canReview: cm.status === 'completed' && !db.prepare('SELECT 1 FROM reviews WHERE commission_id = ?').get(cm.id),
    files: filesOf(cm.id),
    filesLocked: false,
  }
  track.filesLocked = track.files.length > 0 && !filesReleased(cm)
  return track
}
