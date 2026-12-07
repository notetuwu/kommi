import { Hono } from 'hono'
import { paymentSchema } from '../../shared/schemas/commission'
import { updateSchema } from '../../shared/schemas/request'
import { db } from '../core/db'
import { fail } from '../core/errors'
import { type AdminEnv, fileName, idParam, now, type Row, readUpload } from '../core/http'
import { check, takesUpload, validate } from '../core/validate'
import { removeFile, storeFile } from '../files/files'
import { removeImage, withUploadSlot } from '../files/images'
import { sniffMedia } from '../files/media'
import { storeUpdateImage } from '../files/update-images'
import { getSettings, notifyClient } from '../site/settings'
import { getDetail, touch, worked } from './commissions'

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

  /** A sound or video file as an update, sent as the raw body. The message and the approval come in the query string. */
  .post('/admin/commissions/:id/media', async (c) => {
    const id = idParam(c)

    getDetail(id)
    const { message, approval } = check(updateSchema, {
      message: c.req.query('message'),
      approval: c.req.query('approval'),
    })

    const name = fileName(c.req.query('name') ?? '')

    return withUploadSlot(async () => {
      const stored = await storeFile(c.req.raw.body, Number(c.req.header('content-length') ?? 0))
      const found = sniffMedia(stored.key)
      if (!found) {
        removeFile(stored.key)
        return fail(400, 'This site can play MP3, WAV, OGG, FLAC and M4A sound, and MP4, MOV and WebM video.')
      }

      db.transaction(() => {
        const update = db
          .prepare(
            "INSERT INTO updates (commission_id, message, author, created_at, approval) VALUES (?, ?, 'artist', ?, ?)",
          )
          .run(id, message, now(), approval === '1' ? 'pending' : null)

        db.prepare(
          'INSERT INTO update_media (update_id, file_key, kind, mime, name, size, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
        ).run(update.lastInsertRowid, stored.key, found.kind, found.mime, name, stored.size, now())
      })()

      touch(id)
      worked(id)
      const detail = getDetail(id)

      notifyClient(c, detail, approval === '1' ? 'approval' : 'update', {
        message: message || `There is new ${found.kind === 'video' ? 'video' : 'sound'} on your tracking page.`,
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

    const media = db
      .prepare(
        'SELECT m.file_key FROM update_media m JOIN updates u ON u.id = m.update_id WHERE u.id = ? AND u.commission_id = ?',
      )
      .all(updateId, id) as Row[]

    db.prepare('DELETE FROM updates WHERE id = ? AND commission_id = ?').run(updateId, id)
    for (const image of images) removeImage('updates', image.file_key)
    for (const file of media) removeFile(file.file_key)

    return c.json(getDetail(id))
  })
