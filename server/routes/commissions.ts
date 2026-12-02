import { EMAIL_TEMPLATES } from '../../shared/emails'
import { STATUSES, type AdminOverview, type Status } from '../../shared/types'
import { clientLink, createClient, normContact } from '../clients'
import { COMMISSION_SELECT, deleteCommission, getDetail, insertCommission, pulseOf } from '../commissions'
import { db } from '../db'
import { fail } from '../errors'
import { body, cents, idParam, isoDate, now, text, type Api, type Row } from '../http'
import { mapCommission } from '../model'
import { getSettings, notifyClient } from '../settings'
import { blockSender } from '../spam'

/** The dashboard: listing, creating, editing and deleting commissions. */
export function commissionRoutes(api: Api) {
  api.get('/admin/commissions', (c) => {
    const commissions = db.prepare(`${COMMISSION_SELECT} ORDER BY c.id DESC`).all().map((r) => mapCommission(r as Row))
    const monthStart = `${new Date().toISOString().slice(0, 7)}-01`
    const sum = (sql: string, ...args: unknown[]) => (db.prepare(sql).get(...args) as Row).total as number

    // The last 12 calendar months, including the ones with no payments.
    const today = new Date()
    const monthKeys = Array.from({ length: 12 }, (_, i) =>
      new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() - 11 + i, 1)).toISOString().slice(0, 7),
    )
    const perMonth = new Map(
      (db.prepare('SELECT substr(paid_at, 1, 7) AS month, SUM(amount) AS total FROM payments WHERE paid_at >= ? GROUP BY month').all(`${monthKeys[0]}-01`) as Row[]).map(
        (r) => [r.month as string, r.total as number],
      ),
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

  api.post('/admin/commissions', async (c) => {
    const data = await body(c)
    const clientName = text(data.clientName, 80)
    if (!clientName) fail(400, 'Client name is required.')
    const typeName = text(data.typeName, 80)
    const status = STATUSES.includes(data.status as Status) ? (data.status as Status) : 'queued'
    const { id } = insertCommission({
      clientName,
      clientContact: text(data.clientContact, 160),
      typeName,
      title: text(data.title, 120) || `${typeName || 'Commission'} for ${clientName}`,
      description: text(data.description, 4000, true),
      refs: text(data.refs, 2000, true),
      status,
      price: cents(data.price, 'Price', true),
      dueDate: isoDate(data.dueDate, 'Due date', true),
    })
    return c.json(getDetail(id), 201)
  })

  api.get('/admin/commissions/:id', (c) => {
    const detail = getDetail(idParam(c))
    // Opening the commission counts as having read the client's messages.
    if (detail.clientUnread) db.prepare('UPDATE commissions SET client_unread = 0 WHERE id = ?').run(detail.id)
    return c.json(detail)
  })

  /** Asked every few seconds by an open commission page. Unlike opening the commission, it marks nothing as read. */
  api.get('/admin/commissions/:id/pulse', (c) => c.json({ pulse: pulseOf(idParam(c)) }))

  api.patch('/admin/commissions/:id', async (c) => {
    const id = idParam(c)
    const data = await body(c)
    const set: Record<string, unknown> = {}
    const before = getDetail(id)

    if ('clientName' in data) {
      set.client_name = text(data.clientName, 80)
      if (!set.client_name) fail(400, 'Client name is required.')
    }
    if ('title' in data) {
      set.title = text(data.title, 120)
      if (!set.title) fail(400, 'Title is required.')
    }
    if ('clientContact' in data) set.client_contact = text(data.clientContact, 160)
    if ('typeName' in data) set.type_name = text(data.typeName, 80)
    if ('description' in data) set.description = text(data.description, 4000, true)
    if ('refs' in data) set.refs = text(data.refs, 2000, true)
    if ('privateNotes' in data) set.private_notes = text(data.privateNotes, 4000, true)
    if (typeof data.holdFiles === 'boolean') set.hold_files = data.holdFiles ? 1 : 0
    if ('price' in data) set.price = cents(data.price, 'Price', true)
    if ('dueDate' in data) set.due_date = isoDate(data.dueDate, 'Due date', true)
    // Empty goes back to the site's standard; 0 means none for this commission.
    if ('deposit' in data) set.deposit = cents(data.deposit, 'Deposit', true)
    if ('revisions' in data) {
      const rounds = data.revisions
      if (rounds !== null && rounds !== '' && !(typeof rounds === 'number' && Number.isInteger(rounds) && rounds >= 0 && rounds <= 20)) fail(400, 'Rounds of changes must be a whole number.')
      set.revisions = typeof rounds === 'number' ? rounds : null
    }
    if ('status' in data) {
      if (!STATUSES.includes(data.status as Status)) fail(400, 'Unknown status.')
      set.status = data.status
    }

    // Column names come from the fixed list above, never from the request.
    const columns = Object.keys(set)
    if (columns.length) {
      const result = db
        .prepare(`UPDATE commissions SET ${columns.map((col) => `${col} = ?`).join(', ')}, updated_at = ? WHERE id = ?`)
        .run(...Object.values(set), now(), id)
      if (!result.changes) fail(404, 'Commission not found.')
    }
    const after = getDetail(id)
    const news = after.status !== before.status ? EMAIL_TEMPLATES.find((t) => t.key === `status_${after.status}`) : undefined
    // A request that is accepted with a deposit still to pay gets the email that says so.
    const depositDue = after.status === 'queued' && before.status === 'requested' ? Math.max(0, after.deposit - after.paid) : 0
    if (news && depositDue) notifyClient(c, after, 'deposit', { amount: `${(depositDue / 100).toFixed(2)} ${getSettings().currency}` })
    else if (news) notifyClient(c, after, news.key)
    return c.json(after)
  })

  api.delete('/admin/commissions/:id', (c) => {
    if (!deleteCommission(idParam(c))) fail(404, 'Commission not found.')
    return c.json({ ok: true })
  })

  /** Clearing up after a wave of spam: deletes many commissions at once, optionally blocking their senders. */
  api.post('/admin/commissions/bulk-delete', async (c) => {
    const data = await body(c)
    const ids = Array.isArray(data.ids) ? [...new Set(data.ids.filter((v): v is number => Number.isInteger(v) && v > 0))].slice(0, 500) : []
    if (!ids.length) fail(400, 'Nothing is selected.')
    let deleted = 0
    for (const id of ids) {
      if (data.block === true) {
        const row = db.prepare('SELECT client_contact, request_ip FROM commissions WHERE id = ?').get(id) as Row | undefined
        if (row) blockSender(row)
      }
      if (deleteCommission(id)) deleted++
    }
    return c.json({ deleted })
  })

  api.post('/admin/commissions/:id/block', (c) => {
    const id = idParam(c)
    const row = db.prepare('SELECT client_contact, request_ip FROM commissions WHERE id = ?').get(id) as Row | undefined
    if (!row) fail(404, 'Commission not found.')
    if (!normContact(row!.client_contact) && !row!.request_ip) fail(400, 'There is no contact or address to block on this commission.')
    blockSender(row!)
    return c.json(getDetail(id))
  })

  api.post('/admin/commissions/:id/client', async (c) => {
    const id = idParam(c)
    const detail = getDetail(id)
    const data = await body(c)
    let clientId: number
    if (data.clientId !== undefined) {
      clientId = Number(data.clientId)
      if (!clientLink(clientId)) fail(404, 'Client not found.')
    } else {
      clientId = createClient(detail.clientName, detail.clientContact)
      if (normContact(detail.clientContact)) {
        db.prepare("UPDATE commissions SET client_id = ? WHERE client_id IS NULL AND status != 'requested' AND LOWER(TRIM(client_contact)) = ?").run(clientId, normContact(detail.clientContact))
      }
    }
    db.prepare('UPDATE commissions SET client_id = ? WHERE id = ?').run(clientId, id)
    return c.json(getDetail(id))
  })

  api.delete('/admin/commissions/:id/client', (c) => {
    const id = idParam(c)
    const detail = getDetail(id)
    db.prepare('UPDATE commissions SET client_id = NULL WHERE id = ?').run(id)
    // A client page with nothing left on it is removed, which also retires its link.
    if (detail.client && detail.client.count <= 1) db.prepare('DELETE FROM clients WHERE id = ?').run(detail.client.id)
    return c.json(getDetail(id))
  })
}
