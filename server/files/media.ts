// Sound and video shared in updates. They are stored like finished files (streamed to disk, under a
// random name), and what they are is read from their first bytes: the name and the type the browser
// claims are never trusted.
import fs from 'node:fs'
import { Readable } from 'node:stream'
import type { UpdateMedia } from '../../shared/types'
import { filePath } from './files'

/** What a file is, from how it begins. Only kinds every current browser can play are accepted. */
export function sniffMedia(key: string): { kind: UpdateMedia['kind']; mime: string } | null {
  const head = Buffer.alloc(16)
  const fd = fs.openSync(filePath(key), 'r')
  try {
    fs.readSync(fd, head, 0, 16, 0)
  } finally {
    fs.closeSync(fd)
  }

  const text = (from: number, to: number) => head.subarray(from, to).toString('latin1')
  if (text(0, 3) === 'ID3' || (head[0] === 0xff && (head[1] & 0xe0) === 0xe0))
    return { kind: 'audio', mime: 'audio/mpeg' }

  if (text(0, 4) === 'RIFF' && text(8, 12) === 'WAVE') return { kind: 'audio', mime: 'audio/wav' }
  if (text(0, 4) === 'OggS') return { kind: 'audio', mime: 'audio/ogg' }
  if (text(0, 4) === 'fLaC') return { kind: 'audio', mime: 'audio/flac' }

  if (text(4, 8) === 'ftyp') {
    const brand = text(8, 12)
    if (brand === 'M4A ' || brand === 'M4B ') return { kind: 'audio', mime: 'audio/mp4' }

    return { kind: 'video', mime: brand === 'qt  ' ? 'video/quicktime' : 'video/mp4' }
  }

  if (head.readUInt32BE(0) === 0x1a45dfa3) return { kind: 'video', mime: 'video/webm' }

  return null
}

/**
 * Plays a file in the page. Players ask for parts of it ("range" requests) so that people can skip ahead,
 * and get just that part.
 */
export function mediaResponse(key: string, mime: string, size: number, range: string | undefined): Response {
  const headers: Record<string, string> = {
    'Content-Type': mime,
    'Accept-Ranges': 'bytes',
    'Cache-Control': 'private, max-age=86400',
    'Content-Security-Policy': "default-src 'none'; sandbox",
    'X-Content-Type-Options': 'nosniff',
  }

  const asked = /^bytes=(\d*)-(\d*)$/.exec(range ?? '')
  if (!asked || (!asked[1] && !asked[2])) {
    const body = Readable.toWeb(fs.createReadStream(filePath(key))) as ReadableStream
    return new Response(body, { headers: { ...headers, 'Content-Length': String(size) } })
  }

  // "bytes=-500" is the last 500 bytes.
  let start = asked[1] ? Number(asked[1]) : Math.max(0, size - Number(asked[2]))
  let end = asked[1] && asked[2] ? Number(asked[2]) : size - 1

  end = Math.min(end, size - 1)

  if (start > end || start >= size) {
    return new Response(null, { status: 416, headers: { ...headers, 'Content-Range': `bytes */${size}` } })
  }

  start = Math.max(0, start)
  const body = Readable.toWeb(fs.createReadStream(filePath(key), { start, end })) as ReadableStream

  return new Response(body, {
    status: 206,
    headers: {
      ...headers,
      'Content-Range': `bytes ${start}-${end}/${size}`,
      'Content-Length': String(end - start + 1),
    },
  })
}
