import { describe, expect, it } from 'vitest'
import { ok, refused, startSite } from './helpers'

const site = await startSite()
const artist = site.browser()

await artist.login()
const { admin } = artist.api
const client = site.browser()

describe('physical items', () => {
  it('need an address, add their shipping to the price, and keep the address from the tracking page', async () => {
    const types = await ok(
      admin.types.$post({ json: { name: 'Plushie', description: '', price: 10000, shipping: 800 } }),
    )
    const plushie = types.find((t) => t.name === 'Plushie')

    expect(plushie?.shipping).toBe(800)
    const form = { name: 'Alex Example', contact: 'alex@example.com', description: 'A plushie of my cat, please.' }
    const typeId = String(plushie?.id)

    await refused(client.api.public.requests.$post({ form: { ...form, typeId } }), 400)

    const answer = await ok(
      client.api.public.requests.$post({
        form: { ...form, typeId, address: 'Alex Example\n1 Main Street\nSpringfield' },
      }),
    )

    const code = 'code' in answer ? answer.code : ''

    const { commissions } = await ok(admin.commissions.$get())
    const id = String(commissions[0].id)
    const detail = await ok(admin.commissions[':id'].$get({ param: { id } }))
    // Forms send line breaks as \r\n, as browsers do.
    expect([detail.price, detail.shippingFee, detail.shippingAddress.replace(/\r\n/g, '\n')]).toEqual([
      10800,
      800,
      'Alex Example\n1 Main Street\nSpringfield',
    ])

    const track = client.api.public.track[':code']
    const before = await track.$get({ param: { code } })

    expect(await before.text()).not.toContain('Main Street')

    await ok(admin.commissions[':id'].shipped.$post({ param: { id }, json: { tracking: 'https://track.example/123' } }))
    const sent = await ok(track.$get({ param: { code } }))
    expect([sent.shipping?.fee, sent.shipping?.tracking, !!sent.shipping?.shippedAt]).toEqual([
      800,
      'https://track.example/123',
      true,
    ])

    await ok(admin.commissions[':id'].shipped.$delete({ param: { id } }))
    expect((await ok(track.$get({ param: { code } }))).shipping?.shippedAt).toBeNull()
  })
})
