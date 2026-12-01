import { db } from '../db'
import { fail } from '../errors'
import { body, idParam, now, readUpload, text, type Api, type Row } from '../http'
import { removeImage, storeWork, withUploadSlot } from '../images'
import { showcase } from '../model'

/** The gallery and the reviews. */
export function showcaseRoutes(api: Api) {
  api.get('/admin/showcase', (c) => c.json(showcase()))

  api.post('/admin/works', async (c) =>
    withUploadSlot(async () => {
      const { field, files } = await readUpload(c)
      if (!files.length) fail(400, 'Choose at least one image.')
      const title = text(field('title'), 120)
      const insert = db.prepare('INSERT INTO works (file_key, title, width, height, size, created_at) VALUES (?, ?, ?, ?, ?, ?)')
      for (const file of files) {
        const image = await storeWork(file)
        insert.run(image.key, title, image.width, image.height, image.size, now())
      }
      return c.json(showcase(), 201)
    }),
  )

  api.patch('/admin/works/:id', async (c) => {
    const result = db.prepare('UPDATE works SET title = ? WHERE id = ?').run(text((await body(c)).title, 120), idParam(c))
    if (!result.changes) fail(404, 'Not found.')
    return c.json(showcase())
  })

  api.delete('/admin/works/:id', (c) => {
    const row = db.prepare('SELECT * FROM works WHERE id = ?').get(idParam(c)) as Row | undefined
    if (!row) fail(404, 'Not found.')
    db.prepare('DELETE FROM works WHERE id = ?').run(row!.id)
    removeImage('works', row!.file_key)
    return c.json(showcase())
  })

  api.post('/admin/reviews', async (c) => {
    const data = await body(c)
    const author = text(data.author, 60)
    const message = text(data.body, 800, true)
    const rating = Number(data.rating)
    if (!author) fail(400, 'Who is the review from?')
    if (!message) fail(400, 'Write the review text.')
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) fail(400, 'Pick a rating from 1 to 5.')
    db.prepare('INSERT INTO reviews (author, body, rating, approved, created_at) VALUES (?, ?, ?, 1, ?)').run(author, message, rating, now())
    return c.json(showcase(), 201)
  })

  api.patch('/admin/reviews/:id', async (c) => {
    const approved = (await body(c)).approved === true ? 1 : 0
    const result = db.prepare('UPDATE reviews SET approved = ? WHERE id = ?').run(approved, idParam(c))
    if (!result.changes) fail(404, 'Not found.')
    return c.json(showcase())
  })

  api.delete('/admin/reviews/:id', (c) => {
    db.prepare('DELETE FROM reviews WHERE id = ?').run(idParam(c))
    return c.json(showcase())
  })
}
