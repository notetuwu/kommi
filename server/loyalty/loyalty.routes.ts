import fs from 'node:fs'
import { readFile } from 'node:fs/promises'
import { type Context, Hono } from 'hono'
import { loyaltySchema, newCardSchema } from '../../shared/schemas/loyalty'
import { imagesSchema } from '../../shared/schemas/request'
import { fail } from '../core/errors'
import { type AdminEnv, idParam, readUpload } from '../core/http'
import { takesUpload, validate } from '../core/validate'
import { withUploadSlot } from '../files/images'
import { addCard, deleteCard, findCard, loyaltyCards, saveCard } from './cards'
import {
  loyaltyPicturePath,
  type PictureKind,
  removeLoyaltyPicture,
  storeLoyaltyPicture,
  sweepLoyaltyPictures,
} from './picture'

/** Stores the uploaded picture as the card's own, or as its stamp. */
function upload(c: Context, kind: PictureKind) {
  return withUploadSlot(async () => {
    const { files } = await readUpload(c)
    if (!files.length) return fail(400, 'Choose an image.')

    return c.json(await storeLoyaltyPicture(idParam(c, 'card'), kind, files[0]), 201)
  })
}

/** The loyalty cards' settings and pictures. Every answer is the whole list of cards. */
export const loyaltyApi = new Hono<AdminEnv>()
  .get('/admin/loyalty', (c) => c.json(loyaltyCards()))

  .post('/admin/loyalty/cards', validate('json', newCardSchema), (c) => {
    addCard(c.req.valid('json').name)

    return c.json(loyaltyCards(), 201)
  })

  /** The pictures are changed only by uploading or removing them, never by saving the rest. */
  .put('/admin/loyalty/cards/:card', validate('json', loyaltySchema), (c) => {
    const { id, picture, stampImage } = findCard(idParam(c, 'card'))
    saveCard({ ...c.req.valid('json'), id, picture, stampImage })

    return c.json(loyaltyCards())
  })

  .delete('/admin/loyalty/cards/:card', (c) => {
    deleteCard(idParam(c, 'card'))
    sweepLoyaltyPictures()

    return c.json(loyaltyCards())
  })

  .post('/admin/loyalty/cards/:card/picture', takesUpload(imagesSchema), async (c) => upload(c, 'card'))
  .delete('/admin/loyalty/cards/:card/picture', (c) => c.json(removeLoyaltyPicture(idParam(c, 'card'), 'card')))
  .post('/admin/loyalty/cards/:card/stamp', takesUpload(imagesSchema), async (c) => upload(c, 'stamp'))
  .delete('/admin/loyalty/cards/:card/stamp', (c) => c.json(removeLoyaltyPicture(idParam(c, 'card'), 'stamp')))

/** Public: the pictures are part of every client's tracking page. Their names change with each upload. */
export const loyaltyPublicApi = new Hono()
  .get('/public/loyalty-picture/:key', (c) => serve(c, 'card'))
  .get('/public/loyalty-stamp/:key', (c) => serve(c, 'stamp'))

async function serve(c: Context, kind: PictureKind) {
  const key = c.req.param('key') ?? ''
  if (!/^[a-f0-9]{16}$/.test(key) || !fs.existsSync(loyaltyPicturePath(kind, key))) return fail(404, 'Not found.')

  return c.body(await readFile(loyaltyPicturePath(kind, key)), 200, {
    'Content-Type': 'image/webp',
    'Cache-Control': 'public, max-age=31536000, immutable',
  })
}
