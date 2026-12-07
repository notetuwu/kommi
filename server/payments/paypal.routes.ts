import { Hono } from 'hono'
import { payAmountSchema } from '../../shared/schemas/commission'
import { commissionByCode, publicTrack, touch } from '../commissions/commissions'
import { MIN } from '../core/config'
import { db } from '../core/db'
import { fail } from '../core/errors'
import { clientIp, now, type Row, siteUrl } from '../core/http'
import { overLimit } from '../core/security'
import { validate } from '../core/validate'
import { tellArtist } from '../mail/notify'
import { getSettings } from '../site/settings'
import { addTip } from '../tracking/extras'
import { captureOrder, createOrder, PaypalError, paypalClientId } from './paypal'

/** PayPal Checkout on the tracking page. */
export const paypalApi = new Hono()
  /** Starts a PayPal payment for part or all of what is still owed. */
  .post('/public/track/:code/paypal/orders', validate('json', payAmountSchema), async (c) => {
    if (!paypalClientId()) return fail(404, 'Not found.')

    if (overLimit(`paypal:${clientIp(c)}`, 20, 10 * MIN))
      return fail(429, 'Too many attempts. Please wait a few minutes.')

    const cm = commissionByCode(c)
    if (cm.price === null || ['requested', 'declined', 'cancelled'].includes(cm.status))
      return fail(400, 'This commission cannot be paid for right now.')

    // Worked out fresh each time, so a price that was raised later simply leaves more to pay.
    const remaining = cm.price - cm.paid
    if (remaining <= 0) return fail(400, 'This commission is already paid in full.')
    const { amount, tip: offered = 0 } = c.req.valid('json')
    if (amount < 100) return fail(400, 'The amount is too small to pay with PayPal.')
    if (amount > remaining) return fail(400, 'That is more than what is left to pay.')

    const settings = getSettings()
    // A tip is charged with the payment, and only where the artist takes tips.
    const tip = settings.tips ? offered : 0
    let orderId: string
    try {
      orderId = await createOrder({
        cents: amount + tip,
        currency: settings.currency,
        description: cm.title,
        reference: `commission-${cm.id}`,
        brand: settings.artistName,
      })
    } catch (err) {
      console.error('[paypal] create order failed:', err)
      return fail(503, 'PayPal could not be reached just now. Nothing was charged - please try again in a moment.')
    }

    db.prepare(
      'INSERT INTO paypal_orders (order_id, commission_id, amount, currency, created_at, tip) VALUES (?, ?, ?, ?, ?, ?)',
    ).run(orderId, cm.id, amount + tip, settings.currency, now(), tip)

    return c.json({ id: orderId }, 201)
  })

  /** Takes the money once the client has approved the payment at PayPal, and records it. */
  .post('/public/track/:code/paypal/orders/:orderId/capture', async (c) => {
    if (!paypalClientId()) return fail(404, 'Not found.')

    if (overLimit(`paypal:${clientIp(c)}`, 20, 10 * MIN))
      return fail(429, 'Too many attempts. Please wait a few minutes.')

    const cm = commissionByCode(c)
    const orderId = c.req.param('orderId')
    // Only orders this commission started itself: nobody can credit a payment made for something else.
    const order = db
      .prepare('SELECT * FROM paypal_orders WHERE order_id = ? AND commission_id = ?')
      .get(orderId, cm.id) as Row | undefined
    if (!order) return fail(404, 'Payment not found.')

    if (!order.capture_id) {
      let capture: Awaited<ReturnType<typeof captureOrder>>
      try {
        capture = await captureOrder(orderId)
      } catch (err) {
        console.error('[paypal] capture failed:', err)

        if (err instanceof PaypalError && err.status === 422) {
          return fail(
            400,
            'PayPal could not complete this payment (it may have been declined). Nothing was charged - please try again.',
          )
        }

        return fail(
          503,
          'PayPal could not be reached just now. If money left your account it will be confirmed by hand - otherwise please try again.',
        )
      }

      const link = `${siteUrl(c)}/admin/c/${cm.id}`
      if (!capture || capture.currency !== order.currency) {
        console.error('[paypal] unexpected capture for order', orderId, capture)

        tellArtist(
          `Check a PayPal payment from ${cm.clientName}`,
          `A PayPal payment for "${cm.title}" (order ${orderId}) could not be recorded automatically. Please check your PayPal account and record it by hand.`,
          link,
        )

        return fail(
          400,
          'Your payment went through, but it could not be added here automatically. It will be confirmed by hand.',
        )
      }

      if (capture.status !== 'COMPLETED') {
        // PayPal is holding or reviewing the money (an eCheck, for example). Not counted as paid until it clears.
        tellArtist(
          `Pending PayPal payment from ${cm.clientName}`,
          `${cm.clientName} paid for "${cm.title}" with PayPal, but PayPal has marked the payment as ${capture.status.toLowerCase()} (transaction ${capture.id}). Record it by hand once it clears.`,
          link,
        )
        return fail(400, 'PayPal is still processing your payment. It will show up here once it has cleared.')
      }

      const paid = capture
      const recorded = db.transaction(() => {
        // A second request for the same order finds it already claimed and records nothing.
        const claimed = db
          .prepare('UPDATE paypal_orders SET capture_id = ? WHERE order_id = ? AND capture_id IS NULL')
          .run(paid.id, orderId)
        if (!claimed.changes) return false
        const payment = db
          .prepare('INSERT INTO payments (commission_id, amount, method, note, paid_at) VALUES (?, ?, ?, ?, ?)')
          .run(cm.id, paid.cents, 'PayPal', `Paid online - PayPal transaction ${paid.id}`, now().slice(0, 10))

        db.prepare('UPDATE paypal_orders SET payment_id = ? WHERE order_id = ?').run(
          Number(payment.lastInsertRowid),
          orderId,
        )
        addTip(cm, order.tip)

        return true
      })()

      if (recorded) {
        touch(cm.id)
        const amount = `${(paid.cents / 100).toFixed(2)} ${paid.currency}`
        const left = Math.max(0, (cm.price ?? 0) - cm.paid - paid.cents)
        tellArtist(
          `${cm.clientName} paid ${amount}`,
          `${cm.clientName} paid ${amount} with PayPal for "${cm.title}". ${left ? `${(left / 100).toFixed(2)} ${paid.currency} is still to pay.` : 'It is now paid in full.'}`,
          link,
        )
      }
    }

    return c.json(publicTrack(commissionByCode(c)))
  })
