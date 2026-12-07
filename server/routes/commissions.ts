import { Hono } from 'hono'
import { EMAIL_TEMPLATES } from '../../shared/emails'
import {
  bulkDeleteSchema,
  editCommissionSchema,
  linkClientSchema,
  newCommissionSchema,
} from '../../shared/schemas/commission'
import type { AdminOverview } from '../../shared/types'
import { clientLink, createClient, normContact } from '../clients'
import { COMMISSION_SELECT, deleteCommission, getDetail, insertCommission, pulseOf, worked } from '../commissions'
import { db } from '../db'
import { fail } from '../errors'
import { type AdminEnv, idParam, now, type Row } from '../http'
import { mapCommission } from '../model'
import { getSettings, notifyClient } from '../settings'
import { blockSender } from '../spam'
import { validate } from '../validate'
import { advanceWaitlist } from '../waitlist'

/** The dashboard: listing, creating, editing and deleting commissions. */
export const commissionApi = new Hono<AdminEnv>()
  .get('/admin/commissions', (c) => {
    const commissions = db
      .prepare(`${COMMISSION_SELECT} ORDER BY c.id DESC`)
      .all()
      .map((r) => mapCommission(r as Row))
    const monthStart = `${new Date().toISOString().slice(0, 7)}-01`
    const sum = (sql: string, ...args: unknown[]) => (db.prepare(sql).get(...args) as Row).total as number

    // The last 12 calendar months, including the ones with no payments.
    const today = new Date()
    const monthKeys = Array.from({ length: 12 }, (_, i) =>
      new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() - 11 + i, 1)).toISOString().slice(0, 7),
    )
    const perMonth = new Map(
      (
        db
          .prepare(
            'SELECT substr(paid_at, 1, 7) AS month, SUM(amount) AS total FROM payments WHERE paid_at >= ? GROUP BY month',
          )
          .all(`${monthKeys[0]}-01`) as Row[]
      ).map((r) => [r.month as string, r.total as number]),
    )
    const monthly = monthKeys.map((month) => ({ month, total: perMonth.get(month) ?? 0 }))

    const byType = (
      db
        .prepare(
          `SELECT COALESCE(NULLIF(c.type_name, ''), 'Custom') AS name, COUNT(DISTINCT c.id) AS count, COALESCE(SUM(p.amount), 0) AS earned
           FROM commissions c LEFT JOIN payments p ON p.commission_id = c.id
           WHERE c.status NOT IN ('requested', 'declined', 'cancelled')
           GROUP BY name ORDER BY earned DESC, count DESC, name`,
        )
        .all() as Row[]
    ).map((r) => ({ name: r.name as string, count: r.count as number, earned: r.earned as number }))
    return c.json({
      commissions,
      earnedThisMonth: sum('SELECT COALESCE(SUM(amount), 0) AS total FROM payments WHERE paid_at >= ?', monthStart),
      earnedTotal: sum('SELECT COALESCE(SUM(amount), 0) AS total FROM payments'),
      monthly,
      byType,
    } satisfies AdminOverview)
  })

  .post('/admin/commissions', validate('json', newCommissionSchema), (c) => {
    const data = c.req.valid('json')
    const title = data.title || `${data.typeName || 'Commission'} for ${data.clientName}`
    const { id } = insertCommission({ ...data, title })
    return c.json(getDetail(id), 201)
  })

  .get('/admin/commissions/:id', (c) => {
    const detail = getDetail(idParam(c))
    // Opening the commission counts as having read the client's messages.
    if (detail.clientUnread) db.prepare('UPDATE commissions SET client_unread = 0 WHERE id = ?').run(detail.id)
    return c.json(detail)
  })

  /** Asked every few seconds by an open commission page. Unlike opening the commission, it marks nothing as read. */
  .get('/admin/commissions/:id/pulse', (c) => c.json({ pulse: pulseOf(idParam(c)) }))

  .patch('/admin/commissions/:id', validate('json', editCommissionSchema), (c) => {
    const id = idParam(c)
    const data = c.req.valid('json')
    const before = getDetail(id)

    // Which column each field is stored in. Only fields that were sent are changed.
    const columns: Record<keyof typeof data, string> = {
      clientName: 'client_name',
      title: 'title',
      clientContact: 'client_contact',
      typeName: 'type_name',
      description: 'description',
      refs: 'refs',
      privateNotes: 'private_notes',
      holdFiles: 'hold_files',
      price: 'price',
      dueDate: 'due_date',
      deposit: 'deposit',
      revisions: 'revisions',
      status: 'status',
    }
    const set: Record<string, unknown> = {}
    for (const [field, value] of Object.entries(data)) {
      if (value !== undefined)
        set[columns[field as keyof typeof data]] = typeof value === 'boolean' ? Number(value) : value
    }

    // Column names come from the fixed list above, never from the request.
    const changed = Object.keys(set)
    if (changed.length) {
      const result = db
        .prepare(`UPDATE commissions SET ${changed.map((col) => `${col} = ?`).join(', ')}, updated_at = ? WHERE id = ?`)
        .run(...Object.values(set), now(), id)
      if (!result.changes) return fail(404, 'Commission not found.')
    }
    const after = getDetail(id)
    if (after.status !== before.status) {
      worked(id)
      // Finished, declined or cancelled frees a slot for whoever waits for one.
      advanceWaitlist(c)
    }
    const news =
      after.status !== before.status ? EMAIL_TEMPLATES.find((t) => t.key === `status_${after.status}`) : undefined
    // A request that is accepted with a deposit still to pay gets the email that says so.
    const depositDue =
      after.status === 'queued' && before.status === 'requested' ? Math.max(0, after.deposit - after.paid) : 0
    if (news && depositDue)
      notifyClient(c, after, 'deposit', { amount: `${(depositDue / 100).toFixed(2)} ${getSettings().currency}` })
    else if (news) notifyClient(c, after, news.key)
    return c.json(after)
  })

  .delete('/admin/commissions/:id', (c) => {
    if (!deleteCommission(idParam(c))) return fail(404, 'Commission not found.')
    advanceWaitlist(c)
    return c.json({ ok: true })
  })

  /** Clearing up after a wave of spam: deletes many commissions at once, optionally blocking their senders. */
  .post('/admin/commissions/bulk-delete', validate('json', bulkDeleteSchema), (c) => {
    const data = c.req.valid('json')
    let deleted = 0
    for (const id of new Set(data.ids)) {
      if (data.block) {
        const row = db.prepare('SELECT client_contact, request_ip FROM commissions WHERE id = ?').get(id) as
          | Row
          | undefined
        if (row) blockSender(row)
      }
      if (deleteCommission(id)) deleted++
    }
    advanceWaitlist(c)
    return c.json({ deleted })
  })

  .post('/admin/commissions/:id/block', (c) => {
    const id = idParam(c)
    const row = db.prepare('SELECT client_contact, request_ip FROM commissions WHERE id = ?').get(id) as Row | undefined
    if (!row) return fail(404, 'Commission not found.')
    if (!normContact(row.client_contact) && !row.request_ip)
      return fail(400, 'There is no contact or address to block on this commission.')
    blockSender(row)
    return c.json(getDetail(id))
  })

  .post('/admin/commissions/:id/client', validate('json', linkClientSchema), (c) => {
    const id = idParam(c)
    const detail = getDetail(id)
    let clientId = c.req.valid('json').clientId
    if (clientId !== undefined) {
      if (!clientLink(clientId)) return fail(404, 'Client not found.')
    } else {
      clientId = createClient(detail.clientName, detail.clientContact)
      if (normContact(detail.clientContact)) {
        db.prepare(
          "UPDATE commissions SET client_id = ? WHERE client_id IS NULL AND status != 'requested' AND LOWER(TRIM(client_contact)) = ?",
        ).run(clientId, normContact(detail.clientContact))
      }
    }
    db.prepare('UPDATE commissions SET client_id = ? WHERE id = ?').run(clientId, id)
    return c.json(getDetail(id))
  })

  .delete('/admin/commissions/:id/client', (c) => {
    const id = idParam(c)
    const detail = getDetail(id)
    db.prepare('UPDATE commissions SET client_id = NULL WHERE id = ?').run(id)
    // A client page with nothing left on it is removed, which also retires its link.
    if (detail.client && detail.client.count <= 1) db.prepare('DELETE FROM clients WHERE id = ?').run(detail.client.id)
    return c.json(getDetail(id))
  })
