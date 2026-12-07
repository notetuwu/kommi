import { Hono } from 'hono'
import { linkClientSchema } from '../../shared/schemas/commission'
import { db } from '../core/db'
import { fail } from '../core/errors'
import { type AdminEnv, idParam, type Row } from '../core/http'
import { validate } from '../core/validate'
import { blockSender } from '../requests/spam'
import { clientLink, createClient, normContact } from './clients'
import { getDetail } from './commissions'

/** Who a commission came from: blocking its sender, and putting it on a client's own page or taking it off. */
export const commissionClientApi = new Hono<AdminEnv>()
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
