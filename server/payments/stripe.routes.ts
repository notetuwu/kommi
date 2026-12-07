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
import { checkoutResult, createCheckout, stripeOn } from './stripe'

/** Card payments on the tracking page, through Stripe Checkout. */
export const stripeApi = new Hono()
  /** Starts a card payment for part or all of what is still owed, and says where to send the client. */
  .post('/public/track/:code/stripe', validate('json', payAmountSchema), async (c) => {
    if (!stripeOn()) return fail(404, 'Not found.')

    if (overLimit(`stripe:${clientIp(c)}`, 20, 10 * MIN))
      return fail(429, 'Too many attempts. Please wait a few minutes.')

    const cm = commissionByCode(c)
    if (cm.price === null || ['requested', 'declined', 'cancelled'].includes(cm.status))
      return fail(400, 'This commission cannot be paid for right now.')

    const remaining = cm.price - cm.paid
    if (remaining <= 0) return fail(400, 'This commission is already paid in full.')
    const { amount, tip: offered = 0 } = c.req.valid('json')
    if (amount < 100) return fail(400, 'The amount is too small to pay by card.')
    if (amount > remaining) return fail(400, 'That is more than what is left to pay.')

    const settings = getSettings()
    // A tip is charged with the payment, and only where the artist takes tips.
    const tip = settings.tips ? offered : 0
    const page = `${siteUrl(c)}/track/${cm.code}`
    let session: { id: string; url: string }
    try {
      session = await createCheckout({
        cents: amount + tip,
        currency: settings.currency,
        title: cm.title,
        brand: settings.artistName,
        successUrl: `${page}?stripe={CHECKOUT_SESSION_ID}`,
        cancelUrl: page,
        reference: `commission-${cm.id}`,
      })
    } catch (err) {
      console.error('[stripe] create session failed:', err)
      return fail(
        503,
        'Card payments could not be started just now. Nothing was charged - please try again in a moment.',
      )
    }

    db.prepare(
      'INSERT INTO stripe_sessions (session_id, commission_id, amount, currency, created_at, tip) VALUES (?, ?, ?, ?, ?, ?)',
    ).run(session.id, cm.id, amount + tip, settings.currency, now(), tip)

    return c.json({ url: session.url }, 201)
  })

  /** Back from Stripe: asks Stripe whether the payment went through, and records it once. */
  .post('/public/track/:code/stripe/:sessionId', async (c) => {
    if (!stripeOn()) return fail(404, 'Not found.')

    if (overLimit(`stripe:${clientIp(c)}`, 20, 10 * MIN))
      return fail(429, 'Too many attempts. Please wait a few minutes.')

    const cm = commissionByCode(c)
    const sessionId = c.req.param('sessionId')
    // Only sessions this commission started itself: nobody can credit a payment made for something else.
    const session = db
      .prepare('SELECT * FROM stripe_sessions WHERE session_id = ? AND commission_id = ?')
      .get(sessionId, cm.id) as Row | undefined
    if (!session) return fail(404, 'Payment not found.')

    if (!session.payment_id) {
      let result: Awaited<ReturnType<typeof checkoutResult>>
      try {
        result = await checkoutResult(sessionId)
      } catch (err) {
        console.error('[stripe] reading session failed:', err)
        return fail(503, 'Stripe could not be reached just now. Your payment will show up here once it is confirmed.')
      }

      if (!result.paid) return fail(400, 'The payment is not complete yet.')
      const link = `${siteUrl(c)}/admin/c/${cm.id}`
      if (result.currency !== session.currency) {
        tellArtist(
          `Check a card payment from ${cm.clientName}`,
          `A Stripe payment for "${cm.title}" (${result.reference}) came in a different currency and was not recorded. Please check Stripe and record it by hand.`,
          link,
        )
        return fail(
          400,
          'Your payment went through, but it could not be added here automatically. It will be confirmed by hand.',
        )
      }

      const recorded = db.transaction(() => {
        const payment = db
          .prepare('INSERT INTO payments (commission_id, amount, method, note, paid_at) VALUES (?, ?, ?, ?, ?)')
          .run(cm.id, result.cents, 'Card', `Paid online - Stripe ${result.reference}`, now().slice(0, 10))
        // A second request for the same session finds it already claimed, and the payment is taken back.
        const claimed = db
          .prepare('UPDATE stripe_sessions SET payment_id = ? WHERE session_id = ? AND payment_id IS NULL')
          .run(Number(payment.lastInsertRowid), sessionId)
        if (!claimed.changes) db.prepare('DELETE FROM payments WHERE id = ?').run(payment.lastInsertRowid)
        else addTip(cm, session.tip)

        return claimed.changes > 0
      })()

      if (recorded) {
        touch(cm.id)
        const amount = `${(result.cents / 100).toFixed(2)} ${result.currency}`
        tellArtist(
          `${cm.clientName} paid ${amount}`,
          `${cm.clientName} paid ${amount} by card for "${cm.title}".`,
          link,
        )
      }
    }

    return c.json(publicTrack(commissionByCode(c)))
  })
