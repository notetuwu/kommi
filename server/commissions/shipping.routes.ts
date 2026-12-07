import { Hono } from 'hono'
import { shippedSchema } from '../../shared/schemas/commission'
import { db } from '../core/db'
import { type AdminEnv, idParam, now } from '../core/http'
import { validate } from '../core/validate'
import { notifyClient } from '../site/settings'
import { getDetail, touch } from './commissions'

/** Sending a physical item: marking it as shipped with its tracking number or link, and taking that back. */
export const shippingApi = new Hono<AdminEnv>()
  .post('/admin/commissions/:id/shipped', validate('json', shippedSchema), (c) => {
    const id = idParam(c)
    const before = getDetail(id)
    const { tracking } = c.req.valid('json')
    db.prepare('UPDATE commissions SET tracking = ?, shipped_at = COALESCE(shipped_at, ?) WHERE id = ?').run(
      tracking,
      now(),
      id,
    )

    touch(id)
    const detail = getDetail(id)
    // Told once; changing the tracking number later sends nothing.
    if (!before.shippedAt) {
      notifyClient(c, detail, 'update', {
        message: tracking ? `It is on its way. Tracking: ${tracking}` : 'It is on its way.',
      })
    }

    return c.json(detail)
  })

  .delete('/admin/commissions/:id/shipped', (c) => {
    const id = idParam(c)

    getDetail(id)
    db.prepare("UPDATE commissions SET tracking = '', shipped_at = NULL WHERE id = ?").run(id)
    touch(id)

    return c.json(getDetail(id))
  })
