// Card payments with Stripe Checkout. The client pays on Stripe's own page and comes back; the session is
// created and its result read here, so the amount and "paid" never depend on what the browser claims.
import { stripeConfig } from '../core/secrets'

const API = 'https://api.stripe.com/v1'

/** Currencies Stripe counts in whole units: an amount of 500 yen is sent as 500, not 50000. */
const WHOLE = new Set([
  'BIF',
  'CLP',
  'DJF',
  'GNF',
  'JPY',
  'KMF',
  'KRW',
  'MGA',
  'PYG',
  'RWF',
  'UGX',
  'VND',
  'VUV',
  'XAF',
  'XOF',
  'XPF',
])

const toStripe = (cents: number, currency: string) => (WHOLE.has(currency) ? Math.round(cents / 100) : cents)
const fromStripe = (amount: number, currency: string) => (WHOLE.has(currency) ? amount * 100 : amount)

/** Card payments are on when a key is saved. */
export const stripeOn = () => !!stripeConfig()

async function call(method: 'GET' | 'POST', path: string, form?: Record<string, string>, key = stripeConfig()?.secret) {
  if (!key) throw new Error('Stripe is not connected.')

  const res = await fetch(`${API}${path}`, {
    method,
    headers: { authorization: `Bearer ${key}`, 'content-type': 'application/x-www-form-urlencoded' },
    body: form ? new URLSearchParams(form) : undefined,
    signal: AbortSignal.timeout(15_000),
  })

  const answer = (await res.json().catch(() => ({}))) as Record<string, unknown>
  if (!res.ok) throw new Error(`Stripe ${res.status}: ${(answer.error as { message?: string })?.message ?? 'error'}`)

  return answer
}

/** True when Stripe accepts the key. Checked before it is saved. */
export const stripeKeyWorks = (key: string) =>
  call('GET', '/checkout/sessions?limit=1', undefined, key).then(
    () => true,
    () => false,
  )

/** Starts a payment on Stripe's page and returns where to send the client. */
export async function createCheckout(input: {
  cents: number
  currency: string
  title: string
  brand: string
  /** Where the client comes back to; {CHECKOUT_SESSION_ID} is filled in by Stripe. */
  successUrl: string
  cancelUrl: string
  reference: string
}): Promise<{ id: string; url: string }> {
  const session = await call('POST', '/checkout/sessions', {
    mode: 'payment',
    'line_items[0][quantity]': '1',
    'line_items[0][price_data][currency]': input.currency.toLowerCase(),
    'line_items[0][price_data][unit_amount]': String(toStripe(input.cents, input.currency)),
    'line_items[0][price_data][product_data][name]': input.title.slice(0, 250) || 'Commission',
    'payment_intent_data[description]': `${input.brand}: ${input.title}`.slice(0, 500),
    'metadata[reference]': input.reference,
    success_url: input.successUrl,
    cancel_url: input.cancelUrl,
  })
  return { id: String(session.id), url: String(session.url) }
}

/** What became of a payment: whether it was paid, how much, and Stripe's reference for it. */
export async function checkoutResult(id: string) {
  const session = await call('GET', `/checkout/sessions/${encodeURIComponent(id)}`)
  const currency = String(session.currency ?? '').toUpperCase()

  return {
    paid: session.payment_status === 'paid',
    currency,
    cents: fromStripe(Number(session.amount_total ?? 0), currency),
    reference: String(session.payment_intent ?? session.id),
  }
}
