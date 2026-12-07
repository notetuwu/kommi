export const PROD = process.env.NODE_ENV === 'production'
export const PORT = Number(process.env.PORT ?? 8787)
export const HOST = process.env.HOST ?? (PROD ? '0.0.0.0' : '127.0.0.1')
// Only believe X-Forwarded-For when a reverse proxy we control (Caddy) sits in front.
export const TRUST_PROXY = process.env.TRUST_PROXY === '1'
export const STATIC_DIR = process.env.STATIC_DIR ?? './dist'

export const SESSION_COOKIE = PROD ? '__Host-session' : 'session'
export const SESSION_DAYS = 30
export const MIN = 60_000

/** The site's public address when the server has been told it (PUBLIC_URL or DOMAIN). Empty otherwise. */
export const BASE_URL = baseUrl()

function baseUrl(): string {
  if (process.env.PUBLIC_URL) return process.env.PUBLIC_URL.replace(/\/$/, '')
  if (process.env.DOMAIN) return `https://${process.env.DOMAIN}`

  return ''
}
