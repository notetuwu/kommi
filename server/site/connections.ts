import type { Connections } from '../../shared/admin'
import { captchaConfig, discordConfig, emailConfig, paypalConfig, stripeConfig } from '../core/secrets'

/** What Settings shows. Passwords and secret keys never leave the server: only whether one is saved. */
export function connections(): Connections {
  const email = emailConfig()
  const paypal = paypalConfig()
  const captcha = captchaConfig()

  return {
    email: {
      on: !!email,
      locked: !!email?.locked,
      provider: email?.provider ?? 'smtp',
      host: email?.host ?? '',
      port: email?.port ?? 587,
      user: email?.user ?? '',
      from: email?.from ?? '',
      notify: email?.notify ?? '',
      hasSecret: !!email?.secret,
    },
    paypal: {
      on: !!paypal,
      locked: !!paypal?.locked,
      clientId: paypal?.clientId ?? '',
      sandbox: !!paypal?.sandbox,
      hasSecret: !!paypal?.secret,
    },
    stripe: {
      on: !!stripeConfig(),
      locked: !!stripeConfig()?.locked,
      hasSecret: !!stripeConfig(),
      test: !!stripeConfig()?.secret.includes('_test_'),
    },
    captcha: {
      on: !!captcha,
      locked: !!captcha?.locked,
      siteKey: captcha?.siteKey ?? '',
      hasSecret: !!captcha?.secret,
    },
    discord: { on: !!discordConfig(), locked: !!discordConfig()?.locked, hasSecret: !!discordConfig() },
  }
}
