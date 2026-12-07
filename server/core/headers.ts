import type { MiddlewareHandler } from 'hono'
import { secureHeaders } from 'hono/secure-headers'
import { PAYPAL_CSP_HOSTS, paypalClientId } from '../payments/paypal'
import { CAPTCHA_CSP_HOSTS, captchaSiteKey } from '../requests/captcha'
import { PROD } from './config'

function build(paypal: boolean, captcha: boolean): MiddlewareHandler {
  const paypalHosts = paypal ? PAYPAL_CSP_HOSTS : []
  const captchaHosts = captcha ? CAPTCHA_CSP_HOSTS : []
  const frameHosts = [...paypalHosts, ...captchaHosts]

  return secureHeaders({
    contentSecurityPolicy: {
      defaultSrc: ["'self'"],
      // PayPal's buttons and the spam check load a script and open frames; only allowed while they are set up.
      scriptSrc: ["'self'", ...paypalHosts, ...captchaHosts],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", 'data:', 'blob:', ...paypalHosts],
      fontSrc: ["'self'"],
      connectSrc: ["'self'", ...paypalHosts],
      // The site's own pages may be shown inside it: the preview in Settings -> Appearance. Nobody else may frame it.
      frameSrc: ["'self'", ...frameHosts],
      objectSrc: ["'none'"],
      baseUri: ["'self'"],
      formAction: ["'self'"],
      frameAncestors: ["'self'"],
    },
    // Tracking links are secrets; never leak them to other sites through the Referer header.
    referrerPolicy: 'no-referrer',
    // The PayPal window has to be able to report back to the page that opened it.
    crossOriginOpenerPolicy: paypal ? 'same-origin-allow-popups' : 'same-origin',
    xFrameOptions: 'SAMEORIGIN',
    strictTransportSecurity: PROD ? 'max-age=31536000; includeSubDomains' : false,
  })
}

let current: { key: string; run: MiddlewareHandler } | null = null

/** The security headers. Rebuilt when PayPal or the spam check is switched on or off in Settings. */
export const securityHeaders: MiddlewareHandler = (c, next) => {
  // The status badge and the pictures in emails are made to be shown elsewhere, and set their own headers for that.
  if (c.req.path === '/api/public/badge.svg' || c.req.path.startsWith('/api/public/email-images/')) return next()
  const paypal = !!paypalClientId()
  const captcha = !!captchaSiteKey()
  const key = `${paypal}:${captcha}`
  if (current?.key !== key) current = { key, run: build(paypal, captcha) }

  return current.run(c, next)
}
