import { describe, expect, it } from 'vitest'
import { ok, startSite } from './helpers'

const site = await startSite()
const artist = site.browser()
const client = site.browser()

await artist.login()
const { admin } = artist.api
const open = client.api.public

const types = await ok(
  admin.types.$post({ json: { name: 'Mascot', description: 'Talk to me first.', price: 0, onRequest: true } }),
)
const mascot = types.find((type) => type.name === 'Mascot')
const [character] = await ok(admin.addons.$post({ json: { name: 'Character', price: 1000, multiple: true } }))

describe('a type with its price on request', () => {
  it('shows no starting price on the site', async () => {
    const offered = (await ok(open.site.$get())).types.find((type) => type.id === mascot?.id)
    expect(offered?.onRequest).toBe(true)
  })

  it('comes in without a price, keeping the extras asked for', async () => {
    const form = { name: 'Robin', contact: 'robin@example.com', description: 'A mascot for my shop.' }
    const addons = JSON.stringify({ [character.id]: 2 })

    await ok(open.requests.$post({ form: { ...form, typeId: String(mascot?.id), addons } }))
    const [made] = (await ok(admin.commissions.$get())).commissions

    expect([made.typeName, made.price]).toEqual(['Mascot', null])
    const detail = await ok(admin.commissions[':id'].$get({ param: { id: String(made.id) } }))

    expect(detail.addons.map((addon) => [addon.name, addon.qty, addon.amount])).toEqual([['Character', 2, 2000]])
  })

  it('can be switched back to a starting price', async () => {
    const id = String(mascot?.id)
    const json = { name: 'Mascot', description: '', price: 5000, onRequest: false }
    const after = (await ok(admin.types[':id'].$patch({ param: { id }, json }))).find((t) => t.name === 'Mascot')
    expect([after?.onRequest, after?.price]).toEqual([false, 5000])
  })
})

describe('slots left empty', () => {
  it('mean no limit, not none', async () => {
    const json = { name: 'Open ended', description: '', price: 100, slots: null }
    const made = (await ok(admin.types.$post({ json }))).find((t) => t.name === 'Open ended')

    expect([made?.slots, made?.slotsLeft]).toEqual([null, null])
    const id = String(made?.id)
    const after = (await ok(admin.types[':id'].$patch({ param: { id }, json: { ...json, slots: 3 } }))).find(
      (t) => t.name === 'Open ended',
    )

    expect(after?.slots).toBe(3)
  })
})
