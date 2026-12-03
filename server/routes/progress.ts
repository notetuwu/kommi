import { Hono } from 'hono'
import { paymentSchema } from '../../shared/schemas/commission'
import { updateSchema } from '../../shared/schemas/request'
import { getDetail, touch, worked } from '../commissions'
import { db } from '../db'
import { fail } from '../errors'
import { type AdminEnv, idParam, now, type Row, readUpload } from '../http'
import { removeImage, storeUpdateImage, withUploadSlot } from '../images'
import { getSettings, notifyClient } from '../settings'
import { check, takesUpload, validate } from '../validate'

/** Payments and updates on a commission. */
export const progressApi = new Hono<AdminEnv>()
  .post('/admin/commissions/:id/payments', validate('json', paymentSchema), (c) => {
    const id = idParam(c)
    const data = c.req.valid('json')
    getDetail(id)
    db.prepare('INSERT INTO payments (commission_id, amount, method, note, paid_at) VALUES (?, ?, ?, ?, ?)').run(
      id,
      data.amount,
      data.method,
      data.note,
      data.paidAt,
    )
    touch(id)
    return c.json(getDetail(id), 201)
  })

  .delete('/admin/commissions/:id/payments/:paymentId', (c) => {
    const id = idParam(c)
    db.prepare('DELETE FROM payments WHERE id = ? AND commission_id = ?').run(idParam(c, 'paymentId'), id)
    touch(id)
    return c.json(getDetail(id))
  })

  /** An update for the client: a message, preview images, or both. Images can be watermarked. */
  .post('/admin/commissions/:id/updates', takesUpload(updateSchema), async (c) => {
    const id = idParam(c)
    getDetail(id)
    return withUploadSlot(async () => {
      const { texts, files } = await readUpload(c)
      const { message, ...flags } = check(updateSchema, texts)
      if (!message && !files.length) return fail(400, 'Write a message or add an image.')
      const settings = getSettings()
      /** The client is asked to approve this update before the artist carries on. */
      const approval = flags.approval === '1'
      const watermark = flags.watermark === '1' ? settings.watermarkText || settings.artistName : null

      const stored: Awaited<ReturnType<typeof storeUpdateImage>>[] = []
      try {
        for (const file of files) stored.push(await storeUpdateImage(file, watermark))
      } catch (err) {
        for (const image of stored) removeImage('updates', image.key)
        throw err
      }
      db.transaction(() => {
        const update = db
          .prepare(
            "INSERT INTO updates (commission_id, message, author, created_at, approval) VALUES (?, ?, 'artist', ?, ?)",
          )
          .run(id, message, now(), approval ? 'pending' : null)
        const insert = db.prepare(
          'INSERT INTO update_images (update_id, file_key, width, height, size, created_at) VALUES (?, ?, ?, ?, ?, ?)',
        )
        for (const image of stored)
          insert.run(update.lastInsertRowid, image.key, image.width, image.height, image.size, now())
      })()
      touch(id)
      worked(id)
      const detail = getDetail(id)
      notifyClient(c, detail, approval ? 'approval' : 'update', {
        message: message || 'There are new preview images on your tracking page.',
      })
      return c.json(detail, 201)
    })
  })

  .delete('/admin/commissions/:id/updates/:updateId', (c) => {
    const id = idParam(c)
    const updateId = idParam(c, 'updateId')
    const images = db
      .prepare(
        'SELECT ui.file_key FROM update_images ui JOIN updates u ON u.id = ui.update_id WHERE u.id = ? AND u.commission_id = ?',
      )
      .all(updateId, id) as Row[]
    db.prepare('DELETE FROM updates WHERE id = ? AND commission_id = ?').run(updateId, id)
    for (const image of images) removeImage('updates', image.file_key)
    return c.json(getDetail(id))
  })
