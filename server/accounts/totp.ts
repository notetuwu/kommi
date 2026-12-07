// Time-based one-time passwords (RFC 6238): the 6-digit codes authenticator apps show.
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto'

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'
const STEP_SECONDS = 30

function base32Encode(bytes: Buffer): string {
  let bits = ''
  for (const byte of bytes) bits += byte.toString(2).padStart(8, '0')
  let out = ''
  for (let i = 0; i < bits.length; i += 5) out += ALPHABET[parseInt(bits.slice(i, i + 5).padEnd(5, '0'), 2)]

  return out
}

function base32Decode(text: string): Buffer {
  let bits = ''
  for (const char of text.toUpperCase().replace(/[^A-Z2-7]/g, ''))
    bits += ALPHABET.indexOf(char).toString(2).padStart(5, '0')

  const bytes: number[] = []
  for (let i = 0; i + 8 <= bits.length; i += 8) bytes.push(parseInt(bits.slice(i, i + 8), 2))

  return Buffer.from(bytes)
}

export const newSecret = (): string => base32Encode(randomBytes(20))

export const currentStep = (): number => Math.floor(Date.now() / 1000 / STEP_SECONDS)

export function codeAt(secret: string, step: number): string {
  const counter = Buffer.alloc(8)

  counter.writeBigUInt64BE(BigInt(step))
  const digest = createHmac('sha1', base32Decode(secret)).update(counter).digest()
  const offset = digest[digest.length - 1] & 0x0f
  const value = (digest.readUInt32BE(offset) & 0x7fffffff) % 1_000_000

  return String(value).padStart(6, '0')
}

/**
 * Checks a code against the current 30-second step and its neighbours (for clocks that are a little off).
 * Returns the step it matched, or null. Steps at or before `lastStep` are refused so a code works only once.
 */
export function verifyCode(secret: string, code: string, lastStep: number): number | null {
  const now = currentStep()
  for (const step of [now, now - 1, now + 1]) {
    if (step <= lastStep) continue
    if (timingSafeEqual(Buffer.from(codeAt(secret, step)), Buffer.from(code.padEnd(6).slice(0, 6)))) return step
  }

  return null
}

export function otpauthUri(secret: string, issuer: string, account: string): string {
  const label = encodeURIComponent(`${issuer}:${account}`)
  return `otpauth://totp/${label}?secret=${secret}&issuer=${encodeURIComponent(issuer)}&algorithm=SHA1&digits=6&period=30`
}
