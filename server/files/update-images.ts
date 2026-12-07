// Preview pictures attached to updates: scaled down, and stamped with a watermark when one is asked for.
import { randomBytes } from 'node:crypto'
import fs from 'node:fs'
import sharp from 'sharp'
import { checkQuota, decode, imagePath, MAX_FRAME_PIXELS, pipeline } from './images'

const escapeXml = (value: string) => value.replace(/[<>&'"]/g, (ch) => `&#${ch.charCodeAt(0)};`)

/** The watermark text repeated diagonally over the whole picture, as a transparent overlay. */
function watermarkOverlay(width: number, height: number, label: string): Buffer {
  const size = Math.max(16, Math.round(Math.min(width, height) / 13))
  const tileWidth = Math.round(label.length * size * 0.62 + size * 2.4)
  const tileHeight = Math.round(size * 2.7)

  return Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
      <defs>
        <pattern id="w" width="${tileWidth}" height="${tileHeight}" patternUnits="userSpaceOnUse" patternTransform="rotate(-28)">
          <text x="${Math.round(size * 0.4)}" y="${Math.round(size * 1.3)}" font-family="DejaVu Sans, Arial, Helvetica, sans-serif"
            font-size="${size}" font-weight="700" fill="#ffffff" fill-opacity="0.36" stroke="#000000" stroke-opacity="0.3"
            stroke-width="${(size / 24).toFixed(1)}">${escapeXml(label)}</text>
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#w)"/>
    </svg>`,
  )
}

/**
 * Preview image attached to an update. It is scaled down and, when a watermark is asked for, stamped
 * all over; only that version is kept, so a clean copy of unfinished work never reaches the client.
 * A moving picture keeps moving, with the watermark on every frame.
 */
export async function storeUpdateImage(file: File, watermark: string | null) {
  const { input } = await decode(file)
  const label = watermark?.trim().slice(0, 40)
  const sized = pipeline(input).resize(1600, 1600, { fit: 'inside', withoutEnlargement: true })
  // Stamped pictures are encoded a second time, so the first pass loses nothing.
  const base = await sized
    .webp(label ? { lossless: true, effort: 0 } : { quality: 84 })
    .toBuffer({ resolveWithObject: true })

  const width = base.info.width
  const height = base.info.pageHeight ?? base.info.height
  const full = label
    ? await sharp(base.data, { animated: true, limitInputPixels: MAX_FRAME_PIXELS })
        .composite([{ input: watermarkOverlay(width, height, label), tile: true, gravity: 'northwest' }])
        .webp({ quality: 84 })
        .toBuffer()
    : base.data

  checkQuota(full.length)
  const key = randomBytes(16).toString('hex')
  const thumb = await sharp(full, { animated: true, limitInputPixels: MAX_FRAME_PIXELS })
    .resize(600, 600, { fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 78 })
    .toBuffer()

  fs.writeFileSync(imagePath('updates', key, 'full'), full)
  fs.writeFileSync(imagePath('updates', key, 'thumb'), thumb)

  return { key, width, height, size: full.length }
}
