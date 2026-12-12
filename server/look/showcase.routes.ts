import { Hono } from 'hono'
import { workSchema } from '../../shared/schemas/request'
import {
  approveReviewSchema,
  featuredSchema,
  movePieceSchema,
  newReviewSchema,
  showcaseOrderSchema,
  workTitleSchema,
} from '../../shared/schemas/showcase'
import { db } from '../core/db'
import { fail } from '../core/errors'
import { type AdminEnv, idParam, now, type Row, readUpload } from '../core/http'
import { check, takesUpload, validate } from '../core/validate'
import { removeFile, storeFile } from '../files/files'
import { removeImage, storeWork, withUploadSlot } from '../files/images'
import { sniffMedia } from '../files/media'
import { tabOrNone } from './gallery-tabs'
import { firstPlace, movePiece, showcase } from './showcase'

const lastExample = (type: number) =>
  ((db.prepare('SELECT MAX(sort) AS s FROM works WHERE example_of = ?').get(type) as Row).s as number | null) ?? 0

/** The gallery and the reviews. */
export const showcaseApi = new Hono<AdminEnv>()
  .get('/admin/showcase', (c) => c.json(showcase()))

  .post('/admin/works', takesUpload(workSchema), async (c) =>
    withUploadSlot(async () => {
      const { texts, files } = await readUpload(c)
      if (!files.length) return fail(400, 'Choose at least one image.')
      const { title, exampleOf, tab } = check(workSchema, texts)
      const type = exampleOf ? Number(exampleOf) : null
      if (type !== null) {
        if (!db.prepare('SELECT 1 FROM commission_types WHERE id = ?').get(type)) return fail(404, 'Type not found.')
      }
      // Examples of a type are not in the gallery, so never in one of its tabs.
      const tabId = type === null ? tabOrNone(tab) : null

      const insert = db.prepare(
        'INSERT INTO works (file_key, title, width, height, size, created_at, sort, example_of, tab_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      )

      for (const file of files) {
        const image = await storeWork(file)
        // A piece of the portfolio goes first; an example goes after the type's other examples.
        const place = type === null ? firstPlace() : lastExample(type) + 1
        insert.run(image.key, title, image.width, image.height, image.size, now(), place, type, tabId)
      }

      return c.json(showcase(), 201)
    }),
  )

  .patch('/admin/works/:id', validate('json', workTitleSchema), (c) => {
    const result = db.prepare('UPDATE works SET title = ? WHERE id = ?').run(c.req.valid('json').title, idParam(c))
    if (!result.changes) return fail(404, 'Not found.')

    return c.json(showcase())
  })

  .delete('/admin/works/:id', (c) => {
    const row = db.prepare('SELECT * FROM works WHERE id = ?').get(idParam(c)) as Row | undefined
    if (!row) return fail(404, 'Not found.')
    db.prepare('DELETE FROM works WHERE id = ?').run(row.id)
    removeImage('works', row.file_key)

    return c.json(showcase())
  })

  /** A sound or video piece, sent as the raw body with its title (and maybe its tab) in the query string. */
  .post('/admin/showcase-media', async (c) =>
    withUploadSlot(async () => {
      const { title, tab } = check(workSchema, { title: c.req.query('title'), tab: c.req.query('tab') })
      const tabId = tabOrNone(tab)
      const stored = await storeFile(c.req.raw.body, Number(c.req.header('content-length') ?? 0))
      const found = sniffMedia(stored.key)
      if (!found) {
        removeFile(stored.key)
        return fail(400, 'This site can play MP3, WAV, OGG, FLAC and M4A sound, and MP4, MOV and WebM video.')
      }

      db.prepare(
        'INSERT INTO showcase_media (file_key, kind, mime, title, size, created_at, sort, tab_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      ).run(stored.key, found.kind, found.mime, title, stored.size, now(), firstPlace(), tabId)

      return c.json(showcase(), 201)
    }),
  )

  .patch('/admin/showcase-media/:id', validate('json', workTitleSchema), (c) => {
    const { title } = c.req.valid('json')
    const result = db.prepare('UPDATE showcase_media SET title = ? WHERE id = ?').run(title, idParam(c))
    if (!result.changes) return fail(404, 'Not found.')

    return c.json(showcase())
  })

  .delete('/admin/showcase-media/:id', (c) => {
    const row = db.prepare('SELECT * FROM showcase_media WHERE id = ?').get(idParam(c)) as Row | undefined
    if (!row) return fail(404, 'Not found.')
    db.prepare('DELETE FROM showcase_media WHERE id = ?').run(row.id)
    removeFile(row.file_key)

    return c.json(showcase())
  })

  /** The order of the portfolio, as keys: "w12" for a picture, "m3" for a recording or video. */
  .put('/admin/showcase/order', validate('json', showcaseOrderSchema), (c) => {
    const setWork = db.prepare('UPDATE works SET sort = ? WHERE id = ?')
    const setMedia = db.prepare('UPDATE showcase_media SET sort = ? WHERE id = ?')
    db.transaction(() => {
      c.req.valid('json').order.forEach((key, place) => {
        const id = Number(key.slice(1))
        if (key[0] === 'w') setWork.run(place, id)
        else if (key[0] === 'm') setMedia.run(place, id)
      })
    })()

    return c.json(showcase())
  })

  /** Moves one piece next to another. Unlike the whole order above, this works for any number of pieces. */
  .put('/admin/showcase/move', validate('json', movePieceSchema), (c) => {
    const { key, target, after } = c.req.valid('json')
    if (!movePiece(key, target, after)) return fail(404, 'Not found.')

    return c.json(showcase())
  })

  /** Stars a piece to be shown at the top of the home page, or takes the star away. Up to three. */
  .put('/admin/showcase/featured', validate('json', featuredSchema), (c) => {
    const { key, featured } = c.req.valid('json')
    const table = key[0] === 'm' ? 'showcase_media' : 'works'
    if (featured) {
      const starred = (
        db
          .prepare(
            'SELECT (SELECT COUNT(*) FROM works WHERE featured = 1) + (SELECT COUNT(*) FROM showcase_media WHERE featured = 1) AS n',
          )
          .get() as Row
      ).n as number

      if (starred >= 3) return fail(400, 'Up to three pieces can be at the top. Take the star off one first.')
    }

    const result = db
      .prepare(`UPDATE ${table} SET featured = ? WHERE id = ?`)
      .run(Number(featured), Number(key.slice(1)))
    if (!result.changes) return fail(404, 'Not found.')

    return c.json(showcase())
  })

  .post('/admin/reviews', validate('json', newReviewSchema), (c) => {
    const data = c.req.valid('json')
    db.prepare('INSERT INTO reviews (author, body, rating, approved, created_at) VALUES (?, ?, ?, 1, ?)').run(
      data.author,
      data.body,
      data.rating,
      now(),
    )

    return c.json(showcase(), 201)
  })

  .patch('/admin/reviews/:id', validate('json', approveReviewSchema), (c) => {
    const approved = Number(c.req.valid('json').approved === true)
    const result = db.prepare('UPDATE reviews SET approved = ? WHERE id = ?').run(approved, idParam(c))
    if (!result.changes) return fail(404, 'Not found.')

    return c.json(showcase())
  })

  .delete('/admin/reviews/:id', (c) => {
    db.prepare('DELETE FROM reviews WHERE id = ?').run(idParam(c))
    return c.json(showcase())
  })
