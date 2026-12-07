// Finished files the artist hands over to a client: any file type, possibly large.
// They are written straight to disk while they arrive, never held in memory.
import { randomBytes } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { Readable, Transform } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import { PROD } from '../core/config'
import { DATA_DIR } from '../core/db'
import { fail, HttpError } from '../core/errors'
import { checkQuota } from './images'

/** 500 MB on a real site unless MAX_FILE_MB says otherwise; while developing, as good as no limit. */
export const MAX_FILE_BYTES = Number(process.env.MAX_FILE_MB ?? (PROD ? 500 : 100_000)) * 1024 * 1024

const DIR = path.join(DATA_DIR, 'uploads', 'files')

fs.mkdirSync(DIR, { recursive: true })

/** Files are stored under a random name with no extension, so nothing uploaded can ever be run or served as a page. */
export const filePath = (key: string) => path.join(DIR, key)

export const removeFile = (key: string) => fs.rmSync(filePath(key), { force: true })

/** Streams an upload to disk, stopping as soon as it grows past the size limit. */
export async function storeFile(
  body: ReadableStream<Uint8Array> | null,
  declaredSize: number,
): Promise<{ key: string; size: number }> {
  if (!body) return fail(400, 'No file was sent.')

  if (declaredSize > MAX_FILE_BYTES)
    return fail(413, `Files can be up to ${Math.round(MAX_FILE_BYTES / 1024 / 1024)} MB.`)

  checkQuota(Math.max(declaredSize, 0))

  const key = randomBytes(16).toString('hex')
  let size = 0
  const counter = new Transform({
    transform(chunk: Buffer, _encoding, done) {
      size += chunk.length

      if (size > MAX_FILE_BYTES)
        done(new HttpError(413, `Files can be up to ${Math.round(MAX_FILE_BYTES / 1024 / 1024)} MB.`))
      else done(null, chunk)
    },
  })

  try {
    await pipeline(
      Readable.fromWeb(body as import('node:stream/web').ReadableStream),
      counter,
      fs.createWriteStream(filePath(key)),
    )

    if (size === 0) return fail(400, 'That file is empty.')
    checkQuota(0)
  } catch (err) {
    removeFile(key)
    throw err instanceof HttpError ? err : new HttpError(400, 'The upload was interrupted. Please try again.')
  }

  return { key, size }
}

/** A download response that streams from disk and is always saved as a file, never opened in the page. */
export function downloadResponse(key: string, name: string, size: number): Response {
  const fallback = name.replace(/[^\x20-\x7E]/g, '_').replace(/["\\]/g, '_') || 'file'
  return new Response(Readable.toWeb(fs.createReadStream(filePath(key))) as ReadableStream, {
    headers: {
      'Content-Type': 'application/octet-stream',
      'Content-Length': String(size),
      'Content-Disposition': `attachment; filename="${fallback}"; filename*=UTF-8''${encodeURIComponent(name)}`,
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'none'; sandbox",
    },
  })
}
