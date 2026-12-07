import { useEffect, useRef, useState } from 'react'
import type { PublicTrack } from '../../shared/types'
import { api } from '../api'
import { useSave } from '../api/save'
import { t } from '../i18n'
import { fromCents, money, toCents } from '../lib'
import { Field, FormError } from '../ui'

// The small part of PayPal's JavaScript SDK used here.
interface PayPalButtons {
  render: (target: HTMLElement) => Promise<void>
  close: () => Promise<void>
}

interface PayPalSdk {
  Buttons: (options: {
    style?: Record<string, string | number | boolean>
    createOrder: () => Promise<string>
    onApprove: (data: { orderID: string }) => Promise<void>
    onError?: (err: unknown) => void
  }) => PayPalButtons
}

declare global {
  interface Window {
    paypal?: PayPalSdk
  }
}

let sdk: Promise<PayPalSdk> | null = null

/** Loads PayPal's script once, and only on pages that actually take a payment. */
function loadSdk(clientId: string, currency: string): Promise<PayPalSdk> {
  sdk ??= new Promise<PayPalSdk>((resolve, reject) => {
    const script = document.createElement('script')

    script.src = `https://www.paypal.com/sdk/js?client-id=${encodeURIComponent(clientId)}&currency=${encodeURIComponent(currency)}&intent=capture&components=buttons`
    script.onload = () => (window.paypal ? resolve(window.paypal) : reject(new Error('PayPal did not load.')))
    script.onerror = () => reject(new Error('PayPal did not load.'))
    document.head.appendChild(script)
  }).catch((err) => {
    sdk = null
    throw err
  })
  return sdk
}

/**
 * PayPal's own buttons, paying straight from the tracking page. The amount starts at everything
 * still owed and can be lowered for a deposit; the server checks it and records the payment.
 */
export function PayPalCheckout({
  code,
  clientId,
  currency,
  remaining,
  suggested = remaining,
  tip = 0,
  onPaid,
}: {
  /** A tip on top of what is paid, in cents. */
  tip?: number
  code: string
  clientId: string
  currency: string
  remaining: number
  /** The amount filled in to start with: the deposit while that is open, otherwise everything owed. */
  suggested?: number
  onPaid: (track: PublicTrack, amount: number) => void
}) {
  const [amount, setAmount] = useState(fromCents(suggested))
  const [error, setError] = useState<string | null>(null)
  const [ready, setReady] = useState(false)
  const tipNow = useRef(tip)
  tipNow.current = tip
  const create = useSave({
    save: (cents: number) => api.paypalCreate(code, cents, tipNow.current),
    showsOwnError: true,
  })
  const capture = useSave({ save: (orderId: string) => api.paypalCapture(code, orderId), showsOwnError: true })
  const busy = capture.isPending
  const holder = useRef<HTMLDivElement>(null)
  // PayPal's buttons are created once; they read the latest values through this ref.
  const latest = useRef({ amount, remaining, onPaid, create, capture })

  latest.current = { amount, remaining, onPaid, create, capture }

  // What is owed changed (a part payment, or the price was raised): start from the new balance.
  useEffect(() => setAmount(fromCents(suggested)), [suggested])

  useEffect(() => {
    let cancelled = false
    let buttons: PayPalButtons | null = null
    // Our own message for a failed step, so PayPal's generic error does not replace it.
    let reason: string | null = null

    loadSdk(clientId, currency)
      .then((paypal) => {
        if (cancelled || !holder.current) return

        buttons = paypal.Buttons({
          style: { layout: 'vertical', label: 'pay', height: 44 },
          createOrder: async () => {
            reason = null
            setError(null)
            const { amount, remaining } = latest.current
            const cents = toCents(amount)
            if (!cents) reason = t('track.paypal.badAmount')
            else if (cents > remaining) reason = t('track.paypal.tooMuch', { amount: money(remaining, currency) })

            if (reason) throw new Error(reason)

            try {
              return (await latest.current.create.mutateAsync(cents ?? 0)).id
            } catch (err) {
              reason = (err as Error).message
              throw err
            }
          },
          onApprove: async ({ orderID }) => {
            const cents = toCents(latest.current.amount) ?? 0
            try {
              const track = await latest.current.capture.mutateAsync(orderID)
              latest.current.onPaid(track, cents)
            } catch (err) {
              reason = (err as Error).message
              throw err
            }
          },
          onError: () => setError(reason ?? t('track.paypal.failed')),
        })

        return buttons.render(holder.current).then(() => {
          if (!cancelled) setReady(true)
        })
      })
      .catch(() => {
        if (!cancelled) setError(t('track.paypal.notLoaded'))
      })

    return () => {
      cancelled = true
      void buttons?.close().catch(() => {})
    }
  }, [clientId, currency])

  return (
    <div className="stack tight" style={{ marginTop: 16 }}>
      <Field label={t('track.paypal.amount', { currency })} hint={t('track.paypal.hint')}>
        <input
          className="input"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          inputMode="decimal"
          disabled={busy}
        />
      </Field>
      {/* PayPal draws on white; keep it readable on the dark theme too. */}
      <div ref={holder} style={{ minHeight: ready ? undefined : 44, colorScheme: 'light' }} aria-busy={!ready} />
      {busy && <p className="muted small">{t('track.paypal.confirming')}</p>}
      <FormError message={error} />
      <p className="muted small">{t('track.paypal.secure')}</p>
    </div>
  )
}
