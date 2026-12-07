import { Hono } from 'hono'
import { emoteLinkSchema, emoteSeasonSchema } from '../../shared/schemas/settings'
import type { AdminEnv } from '../core/http'
import { validate } from '../core/validate'
import { connectEmotes, emoteMap, emotePicture, emoteSets, removeEmotes, setEmoteSeason } from './emotes'

/** Public: the names of the emotes in use today, and the pictures. */
export const emotePublicApi = new Hono()
  .get('/public/emotes', (c) => c.json(emoteMap()))

  .get('/public/emotes/:id', async (c) =>
    c.body(new Uint8Array(await emotePicture(c.req.param('id'))), 200, {
      'Content-Type': 'image/webp',
      'Cache-Control': 'public, max-age=31536000, immutable',
    }),
  )

/** The connected 7TV emote sets: adding one, fetching it again, when it is used, and removing it. */
export const emoteApi = new Hono<AdminEnv>()
  .get('/admin/emotes', (c) => c.json(emoteSets()))
  .post('/admin/emotes', validate('json', emoteLinkSchema), async (c) =>
    c.json(await connectEmotes(c.req.valid('json').link)),
  )

  .patch('/admin/emotes/:id', validate('json', emoteSeasonSchema), (c) => {
    const { from, to } = c.req.valid('json')
    return c.json(setEmoteSeason(c.req.param('id'), from, to))
  })

  .delete('/admin/emotes/:id', (c) => c.json(removeEmotes(c.req.param('id'))))
