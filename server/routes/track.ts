import { readFile } from 'node:fs/promises'
import { Hono } from 'hono'
import { pictureQuerySchema } from '../../shared/schemas/common'
import { messageSchema } from '../../shared/schemas/request'
import { approvalSchema } from '../../shared/schemas/track'
import { COMMISSION_SELECT, commissionByCode, publicTrack, pulseOf } from '../commissions'
import { MIN } from '../config'
import { db } from '../db'
import { fail } from '../errors'
import { downloadResponse } from '../files'
import { clientIp, idParam, now, type Row, readUpload, siteUrl } from '../http'
import { imagePath, removeImage, storeUpdateImage, withUploadSlot } from '../images'
import { filesReleased, mapCommission, updateImage, updatesOf } from '../model'
import { tellArtist } from '../notify'
import { hit, isLimited, overLimit } from '../security'
import { check, takesUpload, validate } from '../validate'

const MAX_REPLY_IMAGES = 4

/** The client's tracking page: progress, preview images, replies and finished files. */
export const trackApi = new Hono()
  .get('/public/track/:code', (c) => {
    if (overLimit(`track:${clientIp(c)}`, 60, MIN)) return fail(429, 'Too many lookups. Please wait a minute.')
    return c.json(publicTrack(commissionByCode(c)))
  })

  /** Asked every few seconds by an open tracking page, to learn whether there is anything new to load. */
  .get('/public/track/:code/pulse', (c) => {
    if (overLimit(`pulse:${clientIp(c)}`, 120, MIN)) return fail(429, 'Too many requests. Please wait a minute.')
    return c.json({ pulse: pulseOf(commissionByCode(c).id) })
  })

  /** A preview image from an update, for the client holding the tracking code. */
  .get('/public/track/:code/update-images/:imageId', validate('query', pictureQuerySchema), async (c) => {
    if (overLimit(`track-img:${clientIp(c)}`, 300, MIN)) return fail(429, 'Too many requests. Please wait a minute.')
    const cm = commissionByCode(c)
    const image = db
      .prepare(
        'SELECT ui.file_key FROM update_images ui JOIN updates u ON u.id = ui.update_id WHERE ui.id = ? AND u.commission_id = ?',
      )
      .get(idParam(c, 'imageId'), cm.id) as Row | undefined
    if (!image) return fail(404, 'Not found.')
    return updateImage(
      await readFile(imagePath('updates', image.file_key, c.req.query('size') === 'thumb' ? 'thumb' : 'full')),
    )
  })

  /**
   * The client writes back: a question or a change request, optionally with images such as a marked-up
   * screenshot. Limits are per minute, so a real back-and-forth is never cut off but a script is.
   */
  .post('/public/track/:code/messages', takesUpload(messageSchema), async (c) => {
    const ip = clientIp(c)
    // Checked before the body is read.
    if (isLimited(`msg:${ip}`, 5)) return fail(429, 'You are sending messages very quickly. Please wait a moment.')
    const cm = commissionByCode(c)
    if (cm.status === 'declined' || cm.status === 'cancelled') return fail(400, 'This commission is closed.')
    if (isLimited(`msg-commission:${cm.id}`, 200))
      return fail(429, 'This conversation has reached its limit for today. Please continue tomorrow.')

    return withUploadSlot(async () => {
      const { texts, files } = await readUpload(c)
      if (files.length > MAX_REPLY_IMAGES)
        return fail(400, `Please add at most ${MAX_REPLY_IMAGES} images per message.`)
      const { message } = check(messageSchema, texts)
      if (message.length < 2 && !files.length) return fail(400, 'Write your message or add an image.')
      if (files.length && isLimited(`msg-images:${ip}`, 40))
        return fail(429, 'You have added a lot of images. Please wait a while before adding more.')

      hit(`msg:${ip}`, MIN)
      hit(`msg-commission:${cm.id}`, 24 * 60 * MIN)
      for (let i = 0; i < files.length; i++) hit(`msg-images:${ip}`, 60 * MIN)

      // Same treatment as every other upload: decoded, scaled down and re-encoded, never kept as sent.
      const stored: Awaited<ReturnType<typeof storeUpdateImage>>[] = []
      try {
        for (const file of files) stored.push(await storeUpdateImage(file, null))
      } catch (err) {
        for (const image of stored) removeImage('updates', image.key)
        throw err
      }
      db.transaction(() => {
        const update = db
          .prepare("INSERT INTO updates (commission_id, message, author, created_at) VALUES (?, ?, 'client', ?)")
          .run(cm.id, message, now())
        const insert = db.prepare(
          'INSERT INTO update_images (update_id, file_key, width, height, size, created_at) VALUES (?, ?, ?, ?, ?, ?)',
        )
        for (const image of stored)
          insert.run(update.lastInsertRowid, image.key, image.width, image.height, image.size, now())
        db.prepare('UPDATE commissions SET client_unread = client_unread + 1, updated_at = ? WHERE id = ?').run(
          now(),
          cm.id,
        )
      })()

      // One email when a conversation starts, not one per message while it is still unread.
      if (cm.clientUnread === 0) {
        tellArtist(
          `Message from ${cm.clientName} about "${cm.title}"`,
          `${cm.clientName} wrote:\n\n${message || '(images only)'}${stored.length ? `\n\n${stored.length} image(s) attached.` : ''}`,
          `${siteUrl(c)}/admin/c/${cm.id}`,
        )
      }
      return c.json({ updates: updatesOf(cm.id) }, 201)
    })
  })

  /**
   * The client answers an update that asked for their approval: go ahead, or change something.
   * Asking for changes needs a few words on what to change, and uses up one of the included rounds.
   */
  .post('/public/track/:code/updates/:updateId/approval', validate('json', approvalSchema), (c) => {
    if (overLimit(`approval:${clientIp(c)}`, 20, 10 * MIN))
      return fail(429, 'Too many attempts. Please wait a few minutes.')
    const cm = commissionByCode(c)
    if (cm.status === 'declined' || cm.status === 'cancelled') return fail(400, 'This commission is closed.')
    const updateId = idParam(c, 'updateId')
    const { decision, message } = c.req.valid('json')

    const answered = db.transaction(() => {
      // Answered once: a second click, or a second tab, finds nothing left to answer.
      const claimed = db
        .prepare(
          "UPDATE updates SET approval = ?, answered_at = ? WHERE id = ? AND commission_id = ? AND author = 'artist' AND approval = 'pending'",
        )
        .run(decision, now(), updateId, cm.id)
      if (!claimed.changes) return false
      if (message)
        db.prepare("INSERT INTO updates (commission_id, message, author, created_at) VALUES (?, ?, 'client', ?)").run(
          cm.id,
          message,
          now(),
        )
      db.prepare('UPDATE commissions SET client_unread = client_unread + 1, updated_at = ? WHERE id = ?').run(
        now(),
        cm.id,
      )
      return true
    })()
    if (!answered) return fail(400, 'This has already been answered.')

    tellArtist(
      decision === 'approved'
        ? `${cm.clientName} approved "${cm.title}"`
        : `${cm.clientName} asked for changes on "${cm.title}"`,
      decision === 'approved'
        ? `${cm.clientName} is happy for you to continue.${message ? `\n\n${message}` : ''}`
        : `${cm.clientName} wrote:\n\n${message}`,
      `${siteUrl(c)}/admin/c/${cm.id}`,
    )
    return c.json(publicTrack(commissionByCode(c)))
  })

  .get('/public/track/:code/files/:fileId', (c) => {
    if (overLimit(`track:${clientIp(c)}`, 60, MIN)) return fail(429, 'Too many requests. Please wait a minute.')
    const code = c.req.param('code').toLowerCase()
    const row = /^[a-z0-9]{12}$/.test(code)
      ? (db.prepare(`${COMMISSION_SELECT} WHERE c.code = ?`).get(code) as Row | undefined)
      : undefined
    if (!row) return fail(404, 'Not found.')
    const cm = mapCommission(row)
    const file = db
      .prepare('SELECT * FROM deliverables WHERE id = ? AND commission_id = ?')
      .get(idParam(c, 'fileId'), cm.id) as Row | undefined
    if (!file) return fail(404, 'Not found.')
    if (!filesReleased(cm)) return fail(403, 'These files unlock once the commission is paid in full.')
    return downloadResponse(file.file_key, file.name, file.size)
  })
