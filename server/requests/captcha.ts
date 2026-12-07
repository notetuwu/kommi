// Cloudflare Turnstile on the request form. Optional: without keys the form works as before.

import { captchaConfig } from '../core/secrets'

const VERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify'

/** The public key for the browser, or '' when the captcha is not set up. */
export const captchaSiteKey = () => captchaConfig()?.siteKey ?? ''

/** True unless Cloudflare says this secret key is not a real one. Used before the keys are saved. */
export async function captchaSecretWorks(secret: string): Promise<boolean> {
  try {
    const res = await fetch(VERIFY_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ secret, response: 'check' }),
      signal: AbortSignal.timeout(10_000),
    })

    const data = (await res.json().catch(() => null)) as { 'error-codes'?: string[] } | null

    return !data?.['error-codes']?.includes('invalid-input-secret')
  } catch {
    // Cloudflare could not be reached: do not refuse the keys over that.
    return true
  }
}

/** What the widget needs allowing in the page's Content-Security-Policy. */
export const CAPTCHA_CSP_HOSTS = ['https://challenges.cloudflare.com']

export type CaptchaResult = 'ok' | 'failed' | 'unreachable'

/** Asks Cloudflare whether the token from the visitor's browser is genuine. Each token works once. */
export async function checkCaptcha(token: string, ip: string): Promise<CaptchaResult> {
  if (!token || token.length > 2048) return 'failed'

  try {
    const res = await fetch(VERIFY_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        secret: captchaConfig()?.secret ?? '',
        response: token,
        ...(ip && ip !== 'unknown' ? { remoteip: ip } : {}),
      }),
      signal: AbortSignal.timeout(10_000),
    })

    const data = (await res.json().catch(() => null)) as { success?: boolean } | null
    if (!data) return 'unreachable'

    return data.success === true ? 'ok' : 'failed'
  } catch (err) {
    console.error('[captcha] could not verify:', (err as Error).message)
    return 'unreachable'
  }
}
