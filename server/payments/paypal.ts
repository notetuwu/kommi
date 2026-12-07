// PayPal Checkout (Orders v2). The browser shows PayPal's buttons; the order is created and
// captured here, so the amount and the result never depend on what the browser claims.

import { onConnectionsChange, paypalConfig } from '../core/secrets'

const baseUrl = (sandbox: boolean) => (sandbox ? 'https://api-m.sandbox.paypal.com' : 'https://api-m.paypal.com')

/** The public client id for the browser, or '' when PayPal Checkout is not set up. */
export const paypalClientId = () => paypalConfig()?.clientId ?? ''

/** Currencies PayPal only accepts as whole numbers. */
const NO_DECIMALS = new Set(['JPY', 'HUF', 'TWD'])

const toValue = (cents: number, currency: string) =>
  NO_DECIMALS.has(currency) ? String(Math.round(cents / 100)) : (cents / 100).toFixed(2)
const toCents = (value: unknown) => Math.round(parseFloat(String(value)) * 100)

export class PaypalError extends Error {
  constructor(
    public status: number,
    /** PayPal's machine-readable reason, e.g. ORDER_ALREADY_CAPTURED or INSTRUMENT_DECLINED. */
    public issue: string,
  ) {
    super(`PayPal ${status} ${issue}`)
  }
}

let token: { value: string; expiresAt: number } | null = null

onConnectionsChange(() => (token = null))

/** True when PayPal accepts this pair of keys. Used before they are saved. */
export const paypalKeysWork = (clientId: string, secret: string, sandbox: boolean) =>
  fetchToken(clientId, secret, sandbox).then(
    () => true,
    () => false,
  )

async function accessToken(): Promise<string> {
  if (token && token.expiresAt > Date.now() + 60_000) return token.value
  const config = paypalConfig()
  if (!config) throw new PaypalError(503, 'NOT_SET_UP')
  token = await fetchToken(config.clientId, config.secret, config.sandbox)

  return token.value
}

async function fetchToken(clientId: string, secret: string, sandbox: boolean) {
  const res = await fetch(`${baseUrl(sandbox)}/v1/oauth2/token`, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${Buffer.from(`${clientId}:${secret}`).toString('base64')}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: 'grant_type=client_credentials',
    signal: AbortSignal.timeout(15_000),
  })

  const data = (await res.json().catch(() => null)) as { access_token?: string; expires_in?: number } | null
  if (!res.ok || !data?.access_token) throw new PaypalError(res.status, 'AUTH_FAILED')

  return { value: data.access_token, expiresAt: Date.now() + (data.expires_in ?? 300) * 1000 }
}

// biome-ignore lint/suspicious/noExplicitAny: PayPal's answers are large; the few fields used are each checked where they are read
type PaypalAnswer = any

async function call(method: string, path: string, body?: unknown, requestId?: string): Promise<PaypalAnswer> {
  const res = await fetch(`${baseUrl(!!paypalConfig()?.sandbox)}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${await accessToken()}`,
      'Content-Type': 'application/json',
      // Makes a retried call return the first result instead of acting twice.
      ...(requestId ? { 'PayPal-Request-Id': requestId } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(20_000),
  })

  const data: PaypalAnswer = await res.json().catch(() => null)
  if (!res.ok) throw new PaypalError(res.status, data?.details?.[0]?.issue ?? data?.name ?? 'UNKNOWN')

  return data
}

/** Creates an order for `cents` and returns its PayPal id. */
export async function createOrder(input: {
  cents: number
  currency: string
  description: string
  reference: string
  brand: string
}): Promise<string> {
  const order = await call('POST', '/v2/checkout/orders', {
    intent: 'CAPTURE',
    purchase_units: [
      {
        amount: { currency_code: input.currency, value: toValue(input.cents, input.currency) },
        description: input.description.slice(0, 127),
        custom_id: input.reference.slice(0, 127),
      },
    ],
    payment_source: {
      paypal: {
        experience_context: {
          brand_name: input.brand.slice(0, 127) || undefined,
          // Digital artwork: there is nothing to ship.
          shipping_preference: 'NO_SHIPPING',
          user_action: 'PAY_NOW',
        },
      },
    },
  })

  if (typeof order?.id !== 'string') throw new PaypalError(502, 'NO_ORDER_ID')

  return order.id
}

export interface Capture {
  id: string
  /** COMPLETED means the money has arrived; PENDING means PayPal is still holding or reviewing it. */
  status: string
  cents: number
  currency: string
}

/** Takes the money for an approved order. Safe to call again for an order that was already captured. */
export async function captureOrder(orderId: string): Promise<Capture | null> {
  const path = `/v2/checkout/orders/${encodeURIComponent(orderId)}`
  let order: PaypalAnswer
  try {
    order = await call('POST', `${path}/capture`, undefined, `capture-${orderId}`)
  } catch (err) {
    if (!(err instanceof PaypalError) || err.issue !== 'ORDER_ALREADY_CAPTURED') throw err
    order = await call('GET', path)
  }

  const capture = order?.purchase_units?.[0]?.payments?.captures?.[0]
  if (typeof capture?.id !== 'string') return null

  return {
    id: capture.id,
    status: String(capture.status),
    cents: toCents(capture.amount?.value),
    currency: String(capture.amount?.currency_code),
  }
}

/** What PayPal's script, frames and calls need allowing in the page's Content-Security-Policy. */
export const PAYPAL_CSP_HOSTS = ['https://*.paypal.com', 'https://*.paypalobjects.com', 'https://*.venmo.com']
