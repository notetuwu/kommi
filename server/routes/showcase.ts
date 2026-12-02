import { Hono } from 'hono'
import { workSchema } from '../../shared/schemas/request'
import { approveReviewSchema, newReviewSchema, workTitleSchema } from '../../shared/schemas/showcase'
import { db } from '../db'
import { fail } from '../errors'
import { type AdminEnv, idParam, now, type Row, readUpload } from '../http'
import { removeImage, storeWork, withUploadSlot } from '../images'
import { showcase } from '../model'
import { check, takesUpload, validate } from '../validate'

/** The gallery and the reviews. */
export const showcaseApi = new Hono<AdminEnv>()
  .get('/admin/showcase', (c) => c.json(showcase()))

  .post('/admin/works', takesUpload(workSchema), async (c) =>
    withUploadSlot(async () => {
      const { texts, files } = await readUpload(c)
      if (!files.length) return fail(400, 'Choose at least one image.')
      const { title } = check(workSchema, texts)
      const insert = db.prepare(
        'INSERT INTO works (file_key, title, width, height, size, created_at) VALUES (?, ?, ?, ?, ?, ?)',
      )
      for (const file of files) {
        const image = await storeWork(file)
        insert.run(image.key, title, image.width, image.height, image.size, now())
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
