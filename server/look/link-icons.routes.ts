import fs from 'node:fs'
import { readFile } from 'node:fs/promises'
import { Hono } from 'hono'
import { imagesSchema } from '../../shared/schemas/request'
import { fail } from '../core/errors'
import { type AdminEnv, readUpload } from '../core/http'
import { takesUpload } from '../core/validate'
import { withUploadSlot } from '../files/images'
import { getSettings } from '../site/settings'
import { dropUnusedLinkIcons, linkIconPath, storeLinkIcon } from './link-icons'

/** The artist's own icon for one of their link buttons. Answers with its key. */
export const linkIconApi = new Hono<AdminEnv>().post('/admin/link-icon', takesUpload(imagesSchema), async (c) =>
  withUploadSlot(async () => {
    const { files } = await readUpload(c)
    if (!files.length) return fail(400, 'Choose an image.')

    dropUnusedLinkIcons(getSettings().links.map((link) => link.icon))

    return c.json({ key: await storeLinkIcon(files[0]) }, 201)
  }),
)

/** Public: the icons are part of the home page. A new icon gets a new name, so it can be cached for good. */
export const linkIconPublicApi = new Hono().get('/public/link-icon/:key', async (c) => {
  const key = c.req.param('key')
  if (!/^[a-f0-9]{16}$/.test(key) || !fs.existsSync(linkIconPath(key))) return fail(404, 'Not found.')

  return c.body(await readFile(linkIconPath(key)), 200, {
    'Content-Type': 'image/webp',
    'Cache-Control': 'public, max-age=31536000, immutable',
  })
})
