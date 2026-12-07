import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto'

// ---- Password hashing (scrypt) -------------------------------------------------
// Stored as "scrypt:<salt hex>:<hash hex>" so the plain password never sits on the server.

const SCRYPT = { N: 2 ** 15, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }
const KEY_LEN = 32

function derive(password: string, salt: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password.normalize('NFKC'), salt, KEY_LEN, SCRYPT, (err, key) => (err ? reject(err) : resolve(key)))
  })
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16)
  const key = await derive(password, salt)

  return `scrypt:${salt.toString('hex')}:${key.toString('hex')}`
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [scheme, saltHex, hashHex] = stored.split(':')
  if (scheme !== 'scrypt' || !saltHex || !hashHex) return false
  const expected = Buffer.from(hashHex, 'hex')
  if (expected.length !== KEY_LEN) return false
  const actual = await derive(password, Buffer.from(saltHex, 'hex'))

  return timingSafeEqual(actual, expected)
}

// ---- Tokens ----------------------------------------------------------------------

export const newToken = () => randomBytes(32).toString('base64url')
export const sha256 = (value: string) => createHash('sha256').update(value).digest('hex')

const CODE_ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789' // no look-alikes (0/o, 1/l/i)
/** Tracking code: 12 chars from a 31-letter alphabet, about 59 bits. Not guessable. */
export function newTrackingCode(): string {
  let out = ''
  while (out.length < 12) {
    for (const byte of randomBytes(16)) {
      // Rejection sampling keeps the distribution uniform.
      if (byte < 248 && out.length < 12) out += CODE_ALPHABET[byte % 31]
    }
  }

  return out
}

// ---- In-memory rate limiting (single process, which is all this app runs as) -----

const buckets = new Map<string, { count: number; resetAt: number }>()

setInterval(() => {
  const now = Date.now()
  for (const [key, b] of buckets) if (b.resetAt <= now) buckets.delete(key)
}, 60_000).unref()

/** True when `key` has already used up `max` hits in the current window. */
export function isLimited(key: string, max: number): boolean {
  const b = buckets.get(key)
  return !!b && b.resetAt > Date.now() && b.count >= max
}

export function hit(key: string, windowMs: number): void {
  const now = Date.now()
  const b = buckets.get(key)
  if (!b || b.resetAt <= now) buckets.set(key, { count: 1, resetAt: now + windowMs })
  else b.count++
}

/** Counts the hit and reports whether the caller is over the limit. */
export function overLimit(key: string, max: number, windowMs: number): boolean {
  if (isLimited(key, max)) return true
  hit(key, windowMs)

  return false
}
