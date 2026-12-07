import { afterEach, describe, expect, it, vi } from 'vitest'
import { ok, refused, startSite } from './helpers'

const site = await startSite()
const { artist, client, code, id } = await site.withRequest()
const { admin } = artist.api
const track = client.api.public.track[':code']

afterEach(() => vi.unstubAllGlobals())

/** Stripe's answers, as far as the site asks for them. */
const stripe = (paid: boolean) =>
  vi.fn().mockImplementation(async (address: string) => {
    if (address.includes('/checkout/sessions?limit=1')) return Response.json({ data: [] })

    if (address.endsWith('/checkout/sessions'))
      return Response.json({ id: 'cs_test_1', url: 'https://checkout.stripe.com/c/pay/cs_test_1' })

    return Response.json({
      payment_status: paid ? 'paid' : 'unpaid',
      currency: 'eur',
      amount_total: 2500,
      payment_intent: 'pi_1',
    })
  })

describe('card payments', () => {
  it('are connected with a secret key Stripe accepts', async () => {
    await refused(admin.connections.stripe.$put({ json: { secret: 'pk_live_not_a_secret' } }), 400)
    vi.stubGlobal('fetch', stripe(false))
    const connections = await ok(admin.connections.stripe.$put({ json: { secret: 'sk_test_abc' } }))

    expect([connections.stripe.on, connections.stripe.test]).toEqual([true, true])
    expect((await ok(client.api.public.site.$get())).stripe).toBe(true)
  })

  it('start on Stripe, and are recorded once Stripe says they are paid', async () => {
    await ok(admin.commissions[':id'].$patch({ param: { id }, json: { price: 6000, status: 'queued' } }))
    vi.stubGlobal('fetch', stripe(false))
    await refused(track.stripe.$post({ param: { code }, json: { amount: 99999 } }), 400)
    const { url } = await ok(track.stripe.$post({ param: { code }, json: { amount: 2500 } }))

    expect(url).toContain('checkout.stripe.com')
    await refused(track.stripe[':sessionId'].$post({ param: { code, sessionId: 'cs_test_1' } }), 400)

    vi.stubGlobal('fetch', stripe(true))
    const paid = await ok(track.stripe[':sessionId'].$post({ param: { code, sessionId: 'cs_test_1' } }))

    expect([paid.paid, paid.payments.length]).toEqual([2500, 1])
    // Coming back twice records nothing more.
    const again = await ok(track.stripe[':sessionId'].$post({ param: { code, sessionId: 'cs_test_1' } }))

    expect(again.payments.length).toBe(1)
    await refused(track.stripe[':sessionId'].$post({ param: { code, sessionId: 'cs_someone_else' } }), 404)
  })
})
