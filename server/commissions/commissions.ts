import type { Context } from 'hono'
import type { Answer, ChosenAddon, Commission, CommissionDetail, Flag, Status } from '../../shared/types'
import { db } from '../core/db'
import { fail } from '../core/errors'
import { now, type Row } from '../core/http'
import { newTrackingCode } from '../core/security'
import { removeFile } from '../files/files'
import { removeImage, type storeReference } from '../files/images'
import { isBlocked } from '../requests/spam'
import { extraRequests } from '../tracking/extras'
import { licenceOn, setLicence } from '../tracking/licences'
import { clientByContact, clientLink, normContact } from './clients'
import { filesOf, mapAttachment, mapCommission, mapPayment, updatesOf } from './model'

export const COMMISSION_SELECT = `
  SELECT c.*, COALESCE((SELECT SUM(amount) FROM payments p WHERE p.commission_id = c.id), 0) AS paid,
    (SELECT COUNT(*) FROM updates u WHERE u.commission_id = c.id AND u.approval = 'changes') AS revisions_used
  FROM commissions c`

export function getDetail(id: number): CommissionDetail {
  const row = db.prepare(`${COMMISSION_SELECT} WHERE c.id = ?`).get(id) as Row | undefined
  if (!row) return fail(404, 'Commission not found.')

  return {
    ...mapCommission(row),
    payments: db
      .prepare('SELECT * FROM payments WHERE commission_id = ? ORDER BY paid_at DESC, id DESC')
      .all(id)
      .map((r) => mapPayment(r as Row)),
    updates: updatesOf(id),
    attachments: db
      .prepare('SELECT * FROM attachments WHERE commission_id = ? ORDER BY id')
      .all(id)
      .map((r) => mapAttachment(r as Row)),
    files: filesOf(id),
    licence: licenceOn(id),
    extraRequests: extraRequests(id),
    termsText: row.terms_text ?? null,
    senderBlocked: isBlocked(row.client_contact, row.request_ip ?? ''),
    canBlock: !!(normContact(row.client_contact) || row.request_ip),
    client: row.client_id ? clientLink(row.client_id) : null,
    returningClient: row.client_id
      ? null
      : (() => {
          const match = clientByContact(row.client_contact)
          const link = match ? clientLink(match.id) : null

          return link ? { id: link.id, name: link.name, count: link.count } : null
        })(),
  }
}

/**
 * A short text that changes whenever anything a client or the artist can see on a commission changes:
 * a message, the status, a payment, a file. Open pages ask for it every few seconds and load the
 * commission again only when it differs, which is what makes the conversation feel live.
 */
export function pulseOf(id: number): string {
  const row = db
    .prepare(
      `SELECT c.updated_at, c.status,
         (SELECT COUNT(*) FROM updates u WHERE u.commission_id = c.id) AS updates,
         (SELECT COALESCE(SUM(amount), 0) FROM payments p WHERE p.commission_id = c.id) AS paid,
         (SELECT COUNT(*) FROM deliverables d WHERE d.commission_id = c.id) AS files
       FROM commissions c WHERE c.id = ?`,
    )
    .get(id) as Row | undefined
  return row ? [row.updated_at, row.status, row.updates, row.paid, row.files].join('|') : ''
}

/** Notes that the artist has just worked on it. */
export const worked = (id: number) => db.prepare('UPDATE commissions SET worked_at = ? WHERE id = ?').run(now(), id)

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
  /** Extras picked on the request form, already priced. */
  addons?: ChosenAddon[]
  /** The terms the client accepted on the request form, and when. */
  terms?: { text: string; acceptedAt: string } | null
  /** Answers to the artist's own questions. */
  answers?: Answer[]
  /** Where it ships to, and the shipping fee included in the price. */
  shipping?: { address: string; fee: number }
  /** Why a request from the public form looks suspicious. */
  flags?: Flag[]
  /** The usage rights the client chose on the request form. */
  licence?: { name: string; body: string } | null
  /** False for a request from the form that was not confirmed from its inbox: anyone could have typed the address. */
  contactConfirmed?: boolean
}): { id: number; code: string } {
  const code = newTrackingCode()
  const stamp = now()
  const result = db
    .prepare(
      `INSERT INTO commissions (code, client_name, client_contact, type_name, title, description, refs, status, price, due_date, created_at, updated_at, request_ip, addons, terms_text, terms_accepted_at, answers, shipping_address, shipping_fee, flags, contact_confirmed)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      code,
      input.clientName,
      input.clientContact,
      input.typeName,
      input.title,
      input.description,
      input.refs,
      input.status,
      input.price,
      input.dueDate,
      stamp,
      stamp,
      input.requestIp || null,
      JSON.stringify(input.addons ?? []),
      input.terms?.text ?? null,
      input.terms?.acceptedAt ?? null,
      JSON.stringify(input.answers ?? []),
      input.shipping?.address ?? '',
      input.shipping?.fee ?? null,
      JSON.stringify(input.flags ?? []),
      Number(input.contactConfirmed ?? true),
    )

  const id = Number(result.lastInsertRowid)
  if (input.licence) setLicence(id, input.licence)

  return { id, code }
}

export type StoredReference = Awaited<ReturnType<typeof storeReference>> & { name: string }

export function insertAttachments(commissionId: number, images: StoredReference[]) {
  const insert = db.prepare(
    'INSERT INTO attachments (commission_id, file_key, ext, mime, name, size, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
  )
  db.transaction(() => {
    for (const image of images)
      insert.run(commissionId, image.key, image.ext, image.mime, image.name, image.size, now())
  })()
}

/** Removes a commission with everything stored for it. False when it does not exist. */
export function deleteCommission(id: number): boolean {
  const files = db.prepare('SELECT file_key, ext FROM attachments WHERE commission_id = ?').all(id) as Row[]
  const finished = db.prepare('SELECT file_key FROM deliverables WHERE commission_id = ?').all(id) as Row[]
  const previews = db
    .prepare('SELECT ui.file_key FROM update_images ui JOIN updates u ON u.id = ui.update_id WHERE u.commission_id = ?')
    .all(id) as Row[]
  const media = db
    .prepare('SELECT m.file_key FROM update_media m JOIN updates u ON u.id = m.update_id WHERE u.commission_id = ?')
    .all(id) as Row[]
  const result = db.prepare('DELETE FROM commissions WHERE id = ?').run(id)
  if (!result.changes) return false
  for (const file of files) removeImage('refs', file.file_key, file.ext)
  for (const file of finished) removeFile(file.file_key)
  for (const image of previews) removeImage('updates', image.file_key)
  for (const file of media) removeFile(file.file_key)

  return true
}

/** Looks a commission up by tracking code for the public routes below. */
export function commissionByCode(c: Context): Commission {
  const code = (c.req.param('code') ?? '').toLowerCase()
  const row = /^[a-z0-9]{12}$/.test(code)
    ? (db.prepare(`${COMMISSION_SELECT} WHERE c.code = ?`).get(code) as Row | undefined)
    : undefined
  if (!row) return fail(404, 'No commission found for that code.')

  return mapCommission(row)
}

export { publicTrack } from '../tracking/public-track'
