import { getConnInfo } from '@hono/node-server/conninfo'
import type { Context, Hono } from 'hono'
import { BASE_URL, TRUST_PROXY } from './config'
import { fail } from './errors'
import { MAX_IMAGES_PER_UPLOAD } from './images'
import type { UserRow } from './users'

/** The API router; admin routes can read the logged-in account from it. */
export type Api = Hono<{ Variables: { user: UserRow } }>
export type Row = Record<string, any>

export function clientIp(c: Context): string {
  if (TRUST_PROXY) {
    const forwarded = c.req.header('x-forwarded-for')?.split(',').pop()?.trim()
    if (forwarded) return forwarded
  }
  return getConnInfo(c).remote.address ?? 'unknown'
}

export async function body(c: Context): Promise<Record<string, unknown>> {
  const data: unknown = await c.req.json().catch(() => null)
  if (!data || typeof data !== 'object' || Array.isArray(data)) fail(400, 'Invalid request.')
  return data as Record<string, unknown>
}

/** Reads a multipart form and returns its text fields plus the uploaded image files. */
export async function readUpload(c: Context) {
  const form = await c.req.parseBody({ all: true }).catch(() => fail(400, 'Invalid upload.'))
  const raw = form.images
  const files = (Array.isArray(raw) ? raw : [raw]).filter((f): f is File => f instanceof File && f.size > 0)
  if (files.length > MAX_IMAGES_PER_UPLOAD) fail(400, `Please add at most ${MAX_IMAGES_PER_UPLOAD} images at a time.`)
  const field = (key: string) => (typeof form[key] === 'string' ? (form[key] as string) : '')
  return { field, files }
}

export const fileName = (name: string) => text(name.replace(/[\\/]/g, ' '), 120) || 'image'

/** Where links in emails should point. */
export function siteUrl(c: Context): string {
  return BASE_URL || (c.req.header('origin') ?? new URL(c.req.url).origin)
}

/** Trimmed string, capped in length. Control characters are stripped (newlines kept when multiline). */
export function text(value: unknown, max: number, multiline = false): string {
  if (typeof value !== 'string') return ''
  const cleaned = multiline
    ? value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    : value.replace(/[\u0000-\u001F\u007F]/g, ' ')
  return cleaned.trim().slice(0, max)
}

export function cents(value: unknown, field: string, allowNull = false): number | null {
  if (allowNull && (value === null || value === undefined || value === '')) return null
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 0 || value > 100_000_000) {
    fail(400, `${field} must be a valid amount.`)
  }
  return value as number
}

export function isoDate(value: unknown, field: string, allowNull = false): string | null {
  if (allowNull && (value === null || value === undefined || value === '')) return null
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value) || Number.isNaN(Date.parse(value))) {
    fail(400, `${field} must be a date.`)
  }
  return value as string
}

export function idParam(c: Context, name = 'id'): number {
  const id = Number(c.req.param(name))
  if (!Number.isInteger(id) || id <= 0) fail(404, 'Not found.')
  return id
}

export const now = () => new Date().toISOString()
