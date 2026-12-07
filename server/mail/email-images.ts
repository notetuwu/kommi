// Pictures in emails. They are kept for good: an email that was sent last year still shows them.
import { randomBytes } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'
import { EMAIL_WIDTH } from '../../shared/email-html'
import { DATA_DIR } from '../core/db'
import { fail } from '../core/errors'
import { checkQuota, decode } from '../files/images'

const DIR = path.join(DATA_DIR, 'uploads', 'email')

fs.mkdirSync(DIR, { recursive: true })

const MAX_IMAGES = 200
/** Twice as wide as it is shown, so it stays sharp on phones. */
const MAX_EDGE = EMAIL_WIDTH * 2

export const emailImagePath = (name: string) => path.join(DIR, name)

/**
 * Stores a picture as PNG when it has see-through parts and as JPEG otherwise: the two kinds every
 * mail program shows. Re-encoding also drops location data. Returns its address and size on screen.
 */
export async function storeEmailImage(file: File): Promise<{ src: string; width: number }> {
  if (fs.readdirSync(DIR).length >= MAX_IMAGES) return fail(400, `There can be up to ${MAX_IMAGES} pictures in emails.`)
  const { input } = await decode(file)
  const image = sharp(input, { limitInputPixels: 60_000_000 })
    .rotate()
    .resize(MAX_EDGE, MAX_EDGE, { fit: 'inside', withoutEnlargement: true })
  const clear = !(await sharp(input).stats()).isOpaque
  const { data, info } = await (clear ? image.png() : image.jpeg({ quality: 84 })).toBuffer({ resolveWithObject: true })

  checkQuota(data.length)
  const name = `${randomBytes(16).toString('hex')}.${clear ? 'png' : 'jpg'}`

  fs.writeFileSync(emailImagePath(name), data)

  return { src: `/api/public/email-images/${name}`, width: Math.min(info.width, EMAIL_WIDTH) }
}
