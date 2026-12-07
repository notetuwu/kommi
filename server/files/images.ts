import { randomBytes } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'
import { PROD } from '../core/config'
import { DATA_DIR, db } from '../core/db'
import { fail } from '../core/errors'

/** On a real site a picture can be up to 10 MB. While developing there is no limit worth the name. */
export const MAX_IMAGE_BYTES = (PROD ? 10 : 2000) * 1024 * 1024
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

/** Every table that records the size of a stored file. */
const STORED_IN = [
  'attachments',
  'works',
  'deliverables',
  'update_images',
  'pending_requests',
  'update_media',
  'showcase_media',
]

/** Refuses an upload that would take all stored files past the total allowance. */
export function checkQuota(extraBytes: number) {
  const { used } = db
    .prepare(`SELECT ${STORED_IN.map((table) => `(SELECT COALESCE(SUM(size), 0) FROM ${table})`).join(' + ')} AS used`)
    .get() as { used: number }

  if (used + extraBytes > QUOTA_BYTES)
    return fail(413, 'File storage is full. Remove some older files, or use links instead.')
}

/** A moving picture (a GIF or an animated WebP) is read with all its frames, so it may hold more in total. */
export const MAX_FRAME_PIXELS = MAX_PIXELS * 8

/** Opens an upload for storing. Every frame of a moving picture is kept, so it still moves afterwards. */
export const pipeline = (input: Buffer) => sharp(input, { animated: true, limitInputPixels: MAX_FRAME_PIXELS }).rotate()

// Long edge of a stored reference image. Plenty to zoom into details, a fraction of a camera original.
const REFERENCE_MAX_EDGE = 2560

/**
 * Reference image: stored as WebP, scaled down if it is very large. That is typically several times
 * smaller than the upload and drops location data and other metadata. A moving GIF keeps moving.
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
export async function forDownload(data: Buffer): Promise<{ data: Buffer; ext: 'png' | 'jpg' | 'webp'; mime: string }> {
  const image = sharp(data, { limitInputPixels: MAX_PIXELS })
  const { hasAlpha, pages = 1 } = await image.metadata()
  // A moving picture stays as it is: neither PNG nor JPEG can move.
  if (pages > 1) return { data, ext: 'webp', mime: 'image/webp' }

  return hasAlpha
    ? { data: await image.png().toBuffer(), ext: 'png', mime: 'image/png' }
    : { data: await image.jpeg({ quality: 92 }).toBuffer(), ext: 'jpg', mime: 'image/jpeg' }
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

  // A moving picture reports the height of all its frames stacked; one frame is what is shown.
  return { key, width: full.info.width, height: full.info.pageHeight ?? full.info.height, size: full.data.length }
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
