import { readFile } from 'node:fs/promises'
import { getDetail, insertAttachments, touch, type StoredReference } from '../commissions'
import { MIN } from '../config'
import { db } from '../db'
import { fail } from '../errors'
import { downloadResponse, removeFile, storeFile } from '../files'
import { fileName, idParam, now, readUpload, type Api, type Row } from '../http'
import { forDownload, imagePath, MAX_IMAGES_PER_COMMISSION, removeImage, storeReference, withUploadSlot } from '../images'
import { filesReleased, updateImage } from '../model'
import { overLimit } from '../security'
import { notifyClient } from '../settings'

/** Files on a commission: preview images, finished files and reference images. */
export function uploadRoutes(api: Api) {
  api.get('/admin/update-images/:id', async (c) => {
    const id = idParam(c)
    const image = db.prepare('SELECT file_key FROM update_images WHERE id = ?').get(id) as Row | undefined
    if (!image) fail(404, 'Not found.')
    const stored = await readFile(imagePath('updates', image!.file_key, c.req.query('size') === 'thumb' ? 'thumb' : 'full'))
    if (!c.req.query('download')) return updateImage(stored)
    // Downloads are handed over as JPEG or PNG, which every art program can open.
    const file = await forDownload(stored)
    return new Response(new Uint8Array(file.data), {
      headers: { 'Content-Type': file.mime, 'Content-Disposition': `attachment; filename="image-${id}.${file.ext}"`, 'Cache-Control': 'private, no-store' },
    })
  })

  /** One file per request, sent as the raw body with its name in the query string. */
  api.post('/admin/commissions/:id/files', async (c) => {
    const id = idParam(c)
    const before = getDetail(id)
    if (before.files.length >= 30) fail(400, 'A commission can hold up to 30 finished files.')
    const name = fileName(c.req.query('name') ?? '')
    return withUploadSlot(async () => {
      const stored = await storeFile(c.req.raw.body, Number(c.req.header('content-length') ?? 0))
      db.prepare('INSERT INTO deliverables (commission_id, file_key, name, size, created_at) VALUES (?, ?, ?, ?, ?)').run(id, stored.key, name, stored.size, now())
      touch(id)
      const after = getDetail(id)
      // One email per batch: several files uploaded together should not each send a message.
      if (!overLimit(`files-mail:${id}`, 1, 15 * MIN)) {
        notifyClient(c, after, filesReleased(after) ? 'files_ready' : 'files_locked')
      }
      return c.json(after, 201)
    })
  })

  api.get('/admin/files/:id', (c) => {
    const file = db.prepare('SELECT * FROM deliverables WHERE id = ?').get(idParam(c)) as Row | undefined
    if (!file) fail(404, 'Not found.')
    return downloadResponse(file!.file_key, file!.name, file!.size)
  })

  api.delete('/admin/files/:id', (c) => {
    const file = db.prepare('SELECT * FROM deliverables WHERE id = ?').get(idParam(c)) as Row | undefined
    if (!file) fail(404, 'Not found.')
    db.prepare('DELETE FROM deliverables WHERE id = ?').run(file!.id)
    removeFile(file!.file_key)
    return c.json(getDetail(file!.commission_id))
  })

  api.post('/admin/commissions/:id/attachments', async (c) => {
    const id = idParam(c)
    getDetail(id)
    return withUploadSlot(async () => {
      const { files } = await readUpload(c)
      if (!files.length) fail(400, 'Choose at least one image.')
      const existing = (db.prepare('SELECT COUNT(*) AS n FROM attachments WHERE commission_id = ?').get(id) as Row).n as number
      if (existing + files.length > MAX_IMAGES_PER_COMMISSION) fail(400, `A commission can hold up to ${MAX_IMAGES_PER_COMMISSION} images.`)
      const stored: StoredReference[] = []
      try {
        for (const file of files) stored.push({ ...(await storeReference(file)), name: fileName(file.name) })
      } catch (err) {
        for (const image of stored) removeImage('refs', image.key, image.ext)
        throw err
      }
      insertAttachments(id, stored)
      return c.json(getDetail(id), 201)
    })
  })

  /** Reference images are private: this route sits behind the admin login like everything under /admin. */
  api.get('/admin/attachments/:id', async (c) => {
    const row = db.prepare('SELECT * FROM attachments WHERE id = ?').get(idParam(c)) as Row | undefined
    if (!row) fail(404, 'Not found.')
    const thumb = c.req.query('size') === 'thumb'
    const stored = await readFile(imagePath('refs', row!.file_key, thumb ? 'thumb' : 'full', row!.ext))
    const headers: Record<string, string> = {
      'Content-Type': thumb ? 'image/webp' : row!.mime,
      'Cache-Control': 'private, max-age=86400',
      // Never let an uploaded file be treated as a page.
      'Content-Security-Policy': "default-src 'none'; sandbox",
    }
    if (!c.req.query('download')) return c.body(stored, 200, headers)

    // Downloads are handed over as JPEG or PNG, which every art program can open.
    const file = await forDownload(stored)
    const baseName = String(row!.name).replace(/\.[A-Za-z0-9]{1,5}$/, '') || 'reference'
    headers['Content-Type'] = file.mime
    headers['Content-Disposition'] = `attachment; filename="reference-${row!.id}.${file.ext}"; filename*=UTF-8''${encodeURIComponent(`${baseName}.${file.ext}`)}`
    return c.body(new Uint8Array(file.data), 200, headers)
  })

  api.delete('/admin/attachments/:id', (c) => {
    const row = db.prepare('SELECT * FROM attachments WHERE id = ?').get(idParam(c)) as Row | undefined
    if (!row) fail(404, 'Not found.')
    db.prepare('DELETE FROM attachments WHERE id = ?').run(row!.id)
    removeImage('refs', row!.file_key, row!.ext)
    return c.json(getDetail(row!.commission_id))
  })
}
