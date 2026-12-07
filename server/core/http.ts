import { getConnInfo } from '@hono/node-server/conninfo'
import type { Context } from 'hono'
import type { UserRow } from '../accounts/users'
import { MAX_IMAGES_PER_UPLOAD } from '../files/images'
import { BASE_URL, TRUST_PROXY } from './config'
import { fail } from './errors'

/** What routes behind the login can read: the account that is logged in, as `c.get('user')`. */
export type AdminEnv = { Variables: { user: UserRow } }
/** One row as the database hands it over. Each query maps it to a proper type straight away (see model.ts). */
// biome-ignore lint/suspicious/noExplicitAny: SQLite rows carry no types of their own
export type Row = Record<string, any>

export function clientIp(c: Context): string {
  if (TRUST_PROXY) {
    const forwarded = c.req.header('x-forwarded-for')?.split(',').pop()?.trim()
    if (forwarded) return forwarded
  }

  return getConnInfo(c).remote.address ?? 'unknown'
}

/** Reads a form with pictures: its text fields as they were sent (check them with `check`), and the image files. */
export async function readUpload(c: Context) {
  const form = await c.req.parseBody({ all: true }).catch(() => fail(400, 'Invalid upload.'))
  const raw = form.images
  const files = (Array.isArray(raw) ? raw : [raw]).filter((f): f is File => f instanceof File && f.size > 0)
  if (files.length > MAX_IMAGES_PER_UPLOAD)
    return fail(400, `Please add at most ${MAX_IMAGES_PER_UPLOAD} images at a time.`)

  const texts: Record<string, string> = {}
  for (const [key, value] of Object.entries(form)) if (typeof value === 'string') texts[key] = value

  return { texts, files }
}

export const fileName = (name: string) =>
  name
    .replace(/[\\/\u0000-\u001F\u007F]/g, ' ')
    .trim()
    .slice(0, 120) || 'image'

/** Where links in emails should point. */
export function siteUrl(c: Context): string {
  return BASE_URL || (c.req.header('origin') ?? new URL(c.req.url).origin)
}

export function idParam(c: Context, name = 'id'): number {
  const id = Number(c.req.param(name))
  if (!Number.isInteger(id) || id <= 0) return fail(404, 'Not found.')

  return id
}

export const now = () => new Date().toISOString()
