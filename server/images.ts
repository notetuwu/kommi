import { randomBytes } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'
import { DATA_DIR, db } from './db'
import { fail } from './errors'

export const MAX_IMAGE_BYTES = 10 * 1024 * 1024
export const MAX_IMAGES_PER_UPLOAD = 8
export const MAX_IMAGES_PER_COMMISSION = 24
const MAX_PIXELS = 60_000_000
const QUOTA_BYTES = Number(process.env.UPLOAD_QUOTA_MB ?? 8000) * 1024 * 1024

export type ImageKind = 'refs' | 'works' | 'updates'

const ROOT = path.join(DATA_DIR, 'uploads')
for (const kind of ['refs', 'works', 'updates']) fs.mkdirSync(path.join(ROOT, kind), { recursive: true })

// What the file really is, judged by decoding it. The uploaded name and type are never trusted.
const FORMATS: Record<string, { mime: string; ext: string }> = {
  jpeg: { mime: 'image/jpeg', ext: 'jpg' },
  png: { mime: 'image/png', ext: 'png' },
  webp: { mime: 'image/webp', ext: 'webp' },
  gif: { mime: 'image/gif', ext: 'gif' },
}

export function imagePath(kind: ImageKind, key: string, variant: 'full' | 'thumb', ext = 'webp'): string {
  return path.join(ROOT, kind, variant === 'thumb' ? `${key}.thumb.webp` : `${key}.${ext}`)
}

export function removeImage(kind: ImageKind, key: string, ext = 'webp'): void {
  for (const variant of ['full', 'thumb'] as const) fs.rmSync(imagePath(kind, key, variant, ext), { force: true })
}

export async function decode(file: File) {
  if (file.size > MAX_IMAGE_BYTES) return fail(413, `"${file.name}" is larger than 10 MB.`)
  const input = Buffer.from(await file.arrayBuffer())
  let format: { mime: string; ext: string } | undefined
  try {
    const meta = await sharp(input, { limitInputPixels: MAX_PIXELS }).metadata()
    format = FORMATS[meta.format ?? '']
  } catch {
    fail(400, `"${file.name}" is not an image this site can read.`)
  }
  if (!format) return fail(400, 'Only JPG, PNG, WebP and GIF images are supported.')
  return { input, format: format }
}

/** Refuses an upload that would take all stored files past the total allowance. */
export function checkQuota(extraBytes: number) {
  const used = (
    db
      .prepare(
        'SELECT (SELECT COALESCE(SUM(size), 0) FROM attachments) + (SELECT COALESCE(SUM(size), 0) FROM works) + (SELECT COALESCE(SUM(size), 0) FROM deliverables) + (SELECT COALESCE(SUM(size), 0) FROM update_images) + (SELECT COALESCE(SUM(size), 0) FROM pending_requests) + (SELECT COALESCE(SUM(size), 0) FROM update_media) + (SELECT COALESCE(SUM(size), 0) FROM showcase_media) AS used',
      )
      .get() as { used: number }
  ).used
  if (used + extraBytes > QUOTA_BYTES)
    return fail(413, 'File storage is full. Remove some older files, or use links instead.')
}

const pipeline = (input: Buffer) => sharp(input, { limitInputPixels: MAX_PIXELS }).rotate()

// Long edge of a stored reference image. Plenty to zoom into details, a fraction of a camera original.
const REFERENCE_MAX_EDGE = 2560

/**
 * Reference image: stored as WebP, scaled down if it is very large. That is typically several times
 * smaller than the upload and drops location data and other metadata. Animated GIFs keep their first frame.
 */
export async function storeReference(file: File) {
  const { input } = await decode(file)
  const full = await pipeline(input)
    .resize(REFERENCE_MAX_EDGE, REFERENCE_MAX_EDGE, { fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 86 })
    .toBuffer()
  checkQuota(full.length)
  const key = randomBytes(16).toString('hex')
  const thumb = await pipeline(input)
    .resize(480, 480, { fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 78 })
    .toBuffer()
  fs.writeFileSync(imagePath('refs', key, 'full'), full)
  fs.writeFileSync(imagePath('refs', key, 'thumb'), thumb)
  return { key, ext: 'webp', mime: 'image/webp', size: full.length }
}

/**
 * A stored image converted for download into a format every art program opens:
 * PNG when it has transparency, JPEG otherwise.
 */
export async function forDownload(data: Buffer): Promise<{ data: Buffer; ext: 'png' | 'jpg'; mime: string }> {
  const image = sharp(data, { limitInputPixels: MAX_PIXELS })
  const { hasAlpha } = await image.metadata()
  return hasAlpha
    ? { data: await image.png().toBuffer(), ext: 'png', mime: 'image/png' }
    : { data: await image.jpeg({ quality: 92 }).toBuffer(), ext: 'jpg', mime: 'image/jpeg' }
}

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
 */
export async function storeUpdateImage(file: File, watermark: string | null) {
  const { input } = await decode(file)
  const base = await pipeline(input)
    .resize(1600, 1600, { fit: 'inside', withoutEnlargement: true })
    .png({ compressionLevel: 1 })
    .toBuffer({ resolveWithObject: true })
  const { width, height } = base.info
  const label = watermark?.trim().slice(0, 40)
  const stamped = label
    ? sharp(base.data).composite([{ input: watermarkOverlay(width, height, label) }])
    : sharp(base.data)
  const full = await stamped.webp({ quality: 84 }).toBuffer()
  checkQuota(full.length)
  const key = randomBytes(16).toString('hex')
  const thumb = await sharp(full)
    .resize(600, 600, { fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 78 })
    .toBuffer()
  fs.writeFileSync(imagePath('updates', key, 'full'), full)
  fs.writeFileSync(imagePath('updates', key, 'thumb'), thumb)
  return { key, width, height, size: full.length }
}

/** Gallery image: re-encoded for the web, which also drops location data and other metadata. */
export async function storeWork(file: File) {
  const { input } = await decode(file)
  const full = await pipeline(input)
    .resize(1800, 1800, { fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 85 })
    .toBuffer({ resolveWithObject: true })
  checkQuota(full.data.length)
  const key = randomBytes(16).toString('hex')
  const thumb = await pipeline(input)
    .resize(720, 720, { fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 80 })
    .toBuffer()
  fs.writeFileSync(imagePath('works', key, 'full'), full.data)
  fs.writeFileSync(imagePath('works', key, 'thumb'), thumb)
  return { key, width: full.info.width, height: full.info.height, size: full.data.length }
}

// Uploads are read into memory, so only a few are handled at once.
let activeUploads = 0
export async function withUploadSlot<T>(work: () => Promise<T>): Promise<T> {
  if (activeUploads >= 3) return fail(503, 'The server is busy. Please try again in a moment.')
  activeUploads++
  try {
    return await work()
  } finally {
    activeUploads--
  }
}
