import { existsSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { Hono } from 'hono'
import { imagesSchema } from '../../shared/schemas/request'
import {
  streamCurrentSchema,
  streamLayoutSchema,
  streamQueueSchema,
  streamShowSchema,
} from '../../shared/schemas/stream'
import { getDetail } from '../commissions/commissions'
import { updateImage } from '../commissions/model'
import { MIN } from '../core/config'
import { db } from '../core/db'
import { fail } from '../core/errors'
import { type AdminEnv, clientIp, idParam, readUpload, siteUrl } from '../core/http'
import { overLimit } from '../core/security'
import { takesUpload, validate } from '../core/validate'
import { imagePath, withUploadSlot } from '../files/images'
import {
  addLayout,
  allLayouts,
  layoutByToken,
  removeLayout,
  renewLayout,
  saveLayout,
  shownPreview,
  storeStreamImage,
  streamData,
  streamImagePath,
} from './stream'
import { streamAdmin } from './stream-admin'
import { setCurrent, setQueue } from './stream-queue'

/** Read by the streaming program, which cannot log in: the secret address is the key. */
export const streamPublicApi = new Hono()
  .get('/public/stream/:token', (c) => {
    if (overLimit(`stream:${clientIp(c)}`, 300, MIN)) return fail(429, 'Too many requests.')
    const layout = layoutByToken(c.req.param('token'))
    if (!layout) return fail(404, 'Not found.')
    const { blocks, css, width, height, words } = layout

    return c.json({ blocks, css, width, height, data: { ...streamData(siteUrl(c)), words } })
  })

  .get('/public/stream/:token/preview/:imageId', async (c) => {
    if (overLimit(`stream:${clientIp(c)}`, 300, MIN)) return fail(429, 'Too many requests.')
    const key = layoutByToken(c.req.param('token')) && shownPreview(idParam(c, 'imageId'))
    if (!key) return fail(404, 'Not found.')

    return updateImage(await readFile(imagePath('updates', key, 'full')))
  })

  .get('/public/stream-images/:name', async (c) => {
    const name = c.req.param('name')
    if (!/^[a-f0-9]{32}$/.test(name) || !existsSync(streamImagePath(name))) return fail(404, 'Not found.')

    return c.body(await readFile(streamImagePath(name)), 200, {
      'Content-Type': 'image/webp',
      'Cache-Control': 'public, max-age=31536000, immutable',
    })
  })

export const streamApi = new Hono<AdminEnv>()
  .get('/admin/stream', (c) => c.json(streamAdmin(siteUrl(c))))

  .post('/admin/stream', validate('json', streamLayoutSchema), (c) => {
    if (allLayouts().length >= 20) return fail(400, 'There can be up to 20 layouts.')
    const { name, ...layout } = c.req.valid('json')
    addLayout(name, layout)

    return c.json(streamAdmin(siteUrl(c)), 201)
  })

  .put('/admin/stream/:id', validate('json', streamLayoutSchema), (c) => {
    const { name, ...layout } = c.req.valid('json')
    if (!saveLayout(idParam(c), name, layout)) return fail(404, 'Layout not found.')

    return c.json(streamAdmin(siteUrl(c)))
  })

  .delete('/admin/stream/:id', (c) => {
    removeLayout(idParam(c))
    return c.json(streamAdmin(siteUrl(c)))
  })

  .post('/admin/stream/:id/renew', (c) => {
    renewLayout(idParam(c))
    return c.json(streamAdmin(siteUrl(c)))
  })

  .put('/admin/stream-current', validate('json', streamCurrentSchema), (c) => {
    setCurrent(c.req.valid('json').commissionId)
    return c.json(streamAdmin(siteUrl(c)))
  })

  .put('/admin/stream-queue', validate('json', streamQueueSchema), (c) => {
    setQueue(c.req.valid('json'))
    return c.json(streamAdmin(siteUrl(c)))
  })

  .post('/admin/stream-images', takesUpload(imagesSchema), async (c) =>
    withUploadSlot(async () => {
      const { files } = await readUpload(c)
      if (!files.length) return fail(400, 'Choose an image.')

      return c.json({ name: await storeStreamImage(files[0]) }, 201)
    }),
  )

  .put('/admin/commissions/:id/stream', validate('json', streamShowSchema), (c) => {
    const { id } = getDetail(idParam(c))
    db.prepare('UPDATE commissions SET stream_show = ? WHERE id = ?').run(Number(c.req.valid('json').show), id)

    return c.json(getDetail(id))
  })
