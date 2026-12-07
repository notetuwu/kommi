import { useEffect, useRef, useState } from 'react'
import { t } from '../i18n'

// The small part of Cloudflare Turnstile used here.
interface Turnstile {
  render: (
    target: HTMLElement,
    options: {
      sitekey: string
      theme?: 'light' | 'dark' | 'auto'
      callback: (token: string) => void
      'expired-callback'?: () => void
      'error-callback'?: () => void
    },
  ) => string
  reset: (id: string) => void
  remove: (id: string) => void
}

declare global {
  interface Window {
    turnstile?: Turnstile
  }
}

let script: Promise<Turnstile> | null = null

function loadTurnstile(): Promise<Turnstile> {
  script ??= new Promise<Turnstile>((resolve, reject) => {
    const tag = document.createElement('script')

    tag.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
    tag.onload = () =>
      window.turnstile ? resolve(window.turnstile) : reject(new Error('The spam check did not load.'))
    tag.onerror = () => reject(new Error('The spam check did not load.'))
    document.head.appendChild(tag)
  }).catch((err) => {
    script = null
    throw err
  })
  return script
}

/**
 * The spam check on the request form. Most visitors only see it tick itself. Reports a token to
 * send along with the form, and '' while there is none. Change `round` to get a fresh token
 * after a failed attempt: each token works once.
 */
export function Captcha({
  siteKey,
  round,
  onToken,
}: {
  siteKey: string
  round: number
  onToken: (token: string) => void
}) {
  const holder = useRef<HTMLDivElement>(null)
  const widget = useRef<string | null>(null)
  const report = useRef(onToken)

  report.current = onToken
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let cancelled = false
    loadTurnstile()
      .then((turnstile) => {
        if (cancelled || !holder.current) return
        const theme = document.documentElement.dataset.theme
        widget.current = turnstile.render(holder.current, {
          sitekey: siteKey,
          theme: theme === 'dark' || theme === 'light' ? theme : 'auto',
          callback: (token) => report.current(token),
          'expired-callback': () => report.current(''),
          'error-callback': () => report.current(''),
        })
      })
      .catch(() => !cancelled && setFailed(true))

    return () => {
      cancelled = true
      if (widget.current) window.turnstile?.remove(widget.current)
      widget.current = null
    }
  }, [siteKey])

  useEffect(() => {
    if (round > 0 && widget.current) {
      report.current('')
      window.turnstile?.reset(widget.current)
    }
  }, [round])

  if (failed) {
    return (
      <p className="muted small" role="alert">
        {t('common.captchaFailed')}
      </p>
    )
  }

  return <div ref={holder} style={{ minHeight: 65 }} />
}
