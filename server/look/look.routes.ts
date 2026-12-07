import { randomBytes } from 'node:crypto'
import fs from 'node:fs'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { Readable } from 'node:stream'
import { ZipArchive } from 'archiver'
import { Hono } from 'hono'
import { imagesSchema } from '../../shared/schemas/request'
import { modeQuerySchema, themesSchema } from '../../shared/schemas/settings'
import { cleanThemes, type Theme } from '../../shared/types'
import { DATA_DIR, db } from '../core/db'
import { fail } from '../core/errors'
import { type AdminEnv, type Row, readUpload } from '../core/http'
import { takesUpload, validate } from '../core/validate'
import { withUploadSlot } from '../files/images'
import { getSettings } from '../site/settings'
import {
  backdropMode,
  backdropPath,
  dropUnusedQuestionImages,
  iconPath,
  movingIconPath,
  questionImagePath,
  removeBackdrop,
  removeIcon,
  storeBackdrop,
  storeIcon,
  storeQuestionImage,
} from './backdrop'

const RESTORE_NOTE = `This is a full copy of a Kommi site.

  commissions.db   the database: commissions, clients, payments, messages, settings, accounts
  uploads/         every image and finished file

To restore it on a server, stop the site, put both into its data folder (the "app_data"
volume, mounted at /data) and start the site again. Connection keys for email, PayPal and
the spam check are not part of this copy: connect those again in Settings.

Keep this file private. It contains your clients' contact details.
`

/** Colours the artist saved under a name, to come back to later. */
function savedThemes(): Theme[] {
  const row = db.prepare("SELECT value FROM settings WHERE key = 'themes'").get() as Row | undefined
  try {
    return cleanThemes(row ? JSON.parse(row.value) : [])
  } catch {
    return []
  }
}

/** The background picture, the app icon, the saved themes, and the download of everything the site stores. */
export const lookApi = new Hono<AdminEnv>()
  .get('/admin/themes', (c) => c.json(savedThemes()))

  .put('/admin/themes', validate('json', themesSchema), (c) => {
    const themes = cleanThemes(c.req.valid('json').themes)
    db.prepare(
      "INSERT INTO settings (key, value) VALUES ('themes', ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value",
    ).run(JSON.stringify(themes))

    return c.json(themes)
  })

  .post('/admin/background', validate('query', modeQuerySchema), takesUpload(imagesSchema), async (c) =>
    withUploadSlot(async () => {
      const { files } = await readUpload(c)
      if (!files.length) return fail(400, 'Choose an image.')

      return c.json(await storeBackdrop(files[0], backdropMode(c.req.valid('query').mode)), 201)
    }),
  )

  /** A picture for one of the questions on the request form. Answers with its key. */
  .post('/admin/question-image', takesUpload(imagesSchema), async (c) =>
    withUploadSlot(async () => {
      const { files } = await readUpload(c)
      if (!files.length) return fail(400, 'Choose an image.')
      dropUnusedQuestionImages(getSettings().questions.map((question) => question.image))

      return c.json({ key: await storeQuestionImage(files[0]) }, 201)
    }),
  )

  .delete('/admin/background', validate('query', modeQuerySchema), (c) =>
    c.json(removeBackdrop(backdropMode(c.req.valid('query').mode))),
  )

  .post('/admin/icon', takesUpload(imagesSchema), async (c) =>
    withUploadSlot(async () => {
      const { files } = await readUpload(c)
      if (!files.length) return fail(400, 'Choose an image.')

      return c.json(await storeIcon(files[0]), 201)
    }),
  )

  .delete('/admin/icon', (c) => c.json(removeIcon()))

  /** Everything in one zip, for moving to another server or simply keeping a copy. Owner only: it holds all client data. */
  .get('/admin/export', async (c) => {
    if (!c.get('user').is_owner) return fail(403, 'Only the owner account can download the data.')
    // A consistent snapshot of the database, even while the site is being used.
    const snapshot = path.join(DATA_DIR, `export-${randomBytes(6).toString('hex')}.db`)

    await db.backup(snapshot)
    const zip = new ZipArchive({ zlib: { level: 1 } })
    const cleanUp = () => fs.rmSync(snapshot, { force: true })

    zip.on('end', cleanUp).on('error', cleanUp)
    zip.file(snapshot, { name: 'commissions.db' })
    zip.directory(path.join(DATA_DIR, 'uploads'), 'uploads')
    zip.append(RESTORE_NOTE, { name: 'READ ME.txt' })
    void zip.finalize()

    return new Response(Readable.toWeb(zip) as ReadableStream, {
      headers: {
        'Content-Type': 'application/zip',
        'Content-Disposition': `attachment; filename="commissions-backup-${new Date().toISOString().slice(0, 10)}.zip"`,
        'Cache-Control': 'private, no-store',
      },
    })
  })

/** Public: the pictures are part of the page everyone sees. Their name changes with every upload, so it can be cached for good. */
export const backdropApi = new Hono()
  .get('/public/background/:key', async (c) => {
    const key = c.req.param('key')
    if (!/^[a-f0-9]{16}$/.test(key) || !fs.existsSync(backdropPath(key))) return fail(404, 'Not found.')

    return c.body(await readFile(backdropPath(key)), 200, {
      'Content-Type': 'image/webp',
      'Cache-Control': 'public, max-age=31536000, immutable',
    })
  })

  .get('/public/question-image/:key', async (c) => {
    const key = c.req.param('key')
    if (!/^[a-f0-9]{16}$/.test(key) || !fs.existsSync(questionImagePath(key))) return fail(404, 'Not found.')

    return c.body(await readFile(questionImagePath(key)), 200, {
      'Content-Type': 'image/webp',
      'Cache-Control': 'public, max-age=31536000, immutable',
    })
  })

  .get('/public/icon/:key', async (c) => {
    const key = c.req.param('key')
    if (!/^[a-f0-9]{16}$/.test(key) || !fs.existsSync(iconPath(key))) return fail(404, 'Not found.')

    return c.body(await readFile(iconPath(key)), 200, {
      'Content-Type': 'image/png',
      'Cache-Control': 'public, max-age=31536000, immutable',
    })
  })

  /** The same icon as it was uploaded: a moving GIF. */
  .get('/public/icon/:key/moving', async (c) => {
    const key = c.req.param('key')
    if (!/^[a-f0-9]{16}$/.test(key) || !fs.existsSync(movingIconPath(key))) return fail(404, 'Not found.')

    return c.body(await readFile(movingIconPath(key)), 200, {
      'Content-Type': 'image/gif',
      'Cache-Control': 'public, max-age=31536000, immutable',
    })
  })
