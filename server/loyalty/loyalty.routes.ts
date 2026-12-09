import fs from 'node:fs'
import { readFile } from 'node:fs/promises'
import { type Context, Hono } from 'hono'
import { applyRewardSchema, changePointsSchema, loyaltySchema } from '../../shared/schemas/loyalty'
import { imagesSchema } from '../../shared/schemas/request'
import { getDetail } from '../commissions/commissions'
import { fail } from '../core/errors'
import { type AdminEnv, idParam, readUpload } from '../core/http'
import { takesUpload, validate } from '../core/validate'
import { withUploadSlot } from '../files/images'
import { getLoyalty, loyaltyKey, saveLoyalty } from './loyalty'
import { loyaltyPicturePath, type PictureKind, removeLoyaltyPicture, storeLoyaltyPicture } from './picture'
import { applyReward, loyaltyOnCommission, undoReward } from './rewards'
import { changePoints, removePointsChange } from './stamps'

/** Stores the uploaded picture as the card's own, or as its stamp. */
function upload(c: Context, kind: PictureKind) {
  return withUploadSlot(async () => {
    const { files } = await readUpload(c)
    if (!files.length) return fail(400, 'Choose an image.')

    return c.json(await storeLoyaltyPicture(kind, files[0]), 201)
  })
}

/** The loyalty card's settings and pictures, and the rewards used on each commission. */
export const loyaltyApi = new Hono<AdminEnv>()
  .get('/admin/loyalty', (c) => c.json(getLoyalty()))

  /** The pictures are changed only by uploading or removing them, never by saving the rest. */
  .put('/admin/loyalty', validate('json', loyaltySchema), (c) => {
    const { picture, stampImage } = getLoyalty()

    return c.json(saveLoyalty({ ...c.req.valid('json'), picture, stampImage }))
  })

  .post('/admin/loyalty/picture', takesUpload(imagesSchema), async (c) => upload(c, 'card'))
  .delete('/admin/loyalty/picture', (c) => c.json(removeLoyaltyPicture('card')))
  .post('/admin/loyalty/stamp', takesUpload(imagesSchema), async (c) => upload(c, 'stamp'))
  .delete('/admin/loyalty/stamp', (c) => c.json(removeLoyaltyPicture('stamp')))

  .get('/admin/commissions/:id/loyalty', (c) => c.json(loyaltyOnCommission(getDetail(idParam(c)))))

  .post('/admin/commissions/:id/loyalty', validate('json', applyRewardSchema), (c) => {
    const { round, at } = c.req.valid('json')
    applyReward(getDetail(idParam(c)), round, at)

    return c.json(loyaltyOnCommission(getDetail(idParam(c))))
  })

  /** Points added or taken off by hand, for the client of this commission. */
  .post('/admin/commissions/:id/loyalty/points', validate('json', changePointsSchema), (c) => {
    const cm = getDetail(idParam(c))
    const key = loyaltyKey(cm.clientContact)
    if (!key) return fail(400, 'Points belong to an email address, and this commission has none.')
    const { points, note } = c.req.valid('json')
    changePoints(key, points, note)

    return c.json(loyaltyOnCommission(cm))
  })

  .delete('/admin/commissions/:id/loyalty/points/:change', (c) => {
    const cm = getDetail(idParam(c))
    if (!removePointsChange(loyaltyKey(cm.clientContact), idParam(c, 'change'))) {
      return fail(404, 'That change was not made for this client.')
    }

    return c.json(loyaltyOnCommission(cm))
  })

  .delete('/admin/commissions/:id/loyalty/:used', (c) => {
    const notice = undoReward(getDetail(idParam(c)), idParam(c, 'used'))
    const loyalty = loyaltyOnCommission(getDetail(idParam(c)))

    return c.json(loyalty && notice ? { ...loyalty, notice } : loyalty)
  })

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
