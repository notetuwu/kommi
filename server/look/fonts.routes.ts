import fs from 'node:fs'
import { readFile } from 'node:fs/promises'
import { Hono } from 'hono'
import { imagesSchema } from '../../shared/schemas/request'
import { fail } from '../core/errors'
import { type AdminEnv, readUpload } from '../core/http'
import { takesUpload } from '../core/validate'
import { withUploadSlot } from '../files/images'
import { sitePath } from './backdrop'
import { findFont, fontMime, removeFont, storeFont } from './fonts'

/** The artist's own fonts for the site's lettering. Both routes answer with the settings. */
export const fontApi = new Hono<AdminEnv>()
  /** One font file, sent like a picture is. */
  .post('/admin/fonts', takesUpload(imagesSchema), async (c) =>
    withUploadSlot(async () => {
      const { files } = await readUpload(c)
      if (!files.length) return fail(400, 'Choose a font file.')

      return c.json(await storeFont(files[0]), 201)
    }),
  )

  .delete('/admin/fonts/:key', (c) => {
    const key = c.req.param('key')
    if (!findFont(key)) return fail(404, 'Not found.')

    return c.json(removeFont(key))
  })

/** Public: the fonts are part of the page everyone sees. A font's name changes with every upload, so it can be cached for good. */
export const fontPublicApi = new Hono().get('/public/font/:key', async (c) => {
  const font = findFont(c.req.param('key'))
  if (!font || !fs.existsSync(sitePath(font))) return fail(404, 'Not found.')

  return c.body(await readFile(sitePath(font)), 200, {
    'Content-Type': fontMime(font.format),
    'Cache-Control': 'public, max-age=31536000, immutable',
    'X-Content-Type-Options': 'nosniff',
  })
})
