import { describe, expect, it } from 'vitest'
import { ok, refused, startSite } from './helpers'

const site = await startSite()
const artist = site.browser()
const client = site.browser()

await artist.login()
const { admin } = artist.api
const open = client.api.public
const one = admin.commissions[':id']

const [sketch, flat] = await ok(admin.types.$get())
const addon = async (json: {
  name: string
  price?: number
  percent?: number
  multiple?: boolean
  types?: number[]
}) => {
  const list = await ok(admin.addons.$post({ json }))
  return list.find((entry) => entry.name === json.name)?.id ?? 0
}

const character = await addon({ name: 'Character', price: 1000, multiple: true })
const background = await addon({ name: 'Background', percent: 50 })
const flatOnly = await addon({ name: 'Flat only', price: 300, types: [flat.id] })

const request = async (typeId: string, addons: object) => {
  const form = { name: 'Robin', contact: 'robin@example.com', description: 'Something nice please.', typeId }
  const answer = await ok(open.requests.$post({ form: { ...form, addons: JSON.stringify(addons) } }))
  const code = 'code' in answer ? answer.code : ''
  const id = String((await ok(admin.commissions.$get())).commissions[0].id)

  return { code, id }
}

const detail = (id: string) => ok(one.$get({ param: { id } }))
const track = (code: string) => ok(open.track[':code'].$get({ param: { code } }))
const ask = (code: string, addonId: number, qty = 1) =>
  open.track[':code'].extras.$post({ param: { code }, json: { addonId, qty } })
const answer = (id: string, requestId: number, accept: boolean) =>
  one['extra-requests'][':requestId'].$post({ param: { id, requestId: String(requestId) }, json: { accept } })

describe('extras for some types only', () => {
  it('are left out of a request for another type, or for none', async () => {
    const other = await request(String(sketch.id), { [flatOnly]: 1, [character]: 1 })
    expect((await detail(other.id)).addons.map((entry) => entry.name)).toEqual(['Character'])
    const none = await request('', { [flatOnly]: 1 })
    expect((await detail(none.id)).addons).toEqual([])
  })

  it('can be had with their type', async () => {
    const { id } = await request(String(flat.id), { [flatOnly]: 1 })
    expect((await detail(id)).price).toBe(flat.price + 300)
  })
})

describe('extras asked for later', () => {
  let code = ''
  let id = ''

  it('are offered once the work is going on', async () => {
    ;({ code, id } = await request(String(flat.id), {}))
    expect((await track(code)).extrasOffered).toEqual([])
    await refused(ask(code, character), 400)
    await ok(one.$patch({ param: { id }, json: { status: 'sketch' } }))

    expect((await track(code)).extrasOffered.map((entry) => entry.name)).toEqual([
      'Character',
      'Background',
      'Flat only',
    ])
  })

  it('change nothing until they are accepted', async () => {
    const asked = await ok(ask(code, character, 2))

    expect(asked.extraRequests[0]).toMatchObject({ name: 'Character', qty: 2, amount: 2000, status: 'pending' })
    const before = await detail(id)

    expect([before.price, before.addons.length, before.extraRequests.length]).toEqual([flat.price, 0, 1])
    const after = await ok(answer(id, before.extraRequests[0].id, true))

    expect([after.price, after.extraRequests.length]).toEqual([flat.price + 2000, 0])
    expect(after.addons).toEqual([{ name: 'Character', qty: 2, amount: 2000 }])
    await refused(answer(id, before.extraRequests[0].id, true), 400)
  })

  it('work a share out from the starting price, and only once', async () => {
    const asked = await ok(ask(code, background, 5))

    expect(asked.extraRequests[0]).toMatchObject({ qty: 1, amount: flat.price / 2 })
    expect(asked.extrasOffered.map((entry) => entry.name)).not.toContain('Background')
    await refused(ask(code, background), 400)
    const declined = await ok(answer(id, asked.extraRequests[0].id, false))

    expect(declined.price).toBe(flat.price + 2000)
    const seen = await track(code)

    expect(seen.extraRequests[0].status).toBe('declined')
    expect(seen.extrasOffered.map((entry) => entry.name)).toContain('Background')
  })

  it('never ask for a second deposit', async () => {
    const settings = (await ok(open.site.$get())).settings

    await ok(admin.settings.$put({ json: { ...settings, depositPercent: 50 } }))
    const before = (await detail(id)).deposit
    const added = await ok(
      one.extras.$post({ param: { id }, json: { addonId: character, qty: 1, name: '', amount: 0, tell: false } }),
    )

    expect(added.deposit).toBe(before)
    await ok(admin.settings.$put({ json: { ...settings, depositPercent: 0 } }))
  })

  it('cannot answer for another commission', async () => {
    const other = await request(String(flat.id), {})
    const asked = await ok(ask(code, background))
    await refused(answer(other.id, asked.extraRequests[0].id, true), 400)
    await ok(answer(id, asked.extraRequests[0].id, false))
  })

  it('can be switched off', async () => {
    const settings = (await ok(open.site.$get())).settings

    expect(settings.lateExtras).toBe(true)
    await ok(admin.settings.$put({ json: { ...settings, lateExtras: false } }))
    expect((await track(code)).extrasOffered).toEqual([])
    await refused(ask(code, character), 400)
    await ok(admin.settings.$put({ json: { ...settings, lateExtras: true } }))
  })

  it('end with the work', async () => {
    await ok(one.$patch({ param: { id }, json: { status: 'completed' } }))
    await refused(ask(code, character), 400)
  })
})

describe('extras the artist adds', () => {
  it('can be anything, and taken away again', async () => {
    const made = await ok(admin.commissions.$post({ json: { clientName: 'Bo', price: flat.price, status: 'queued' } }))
    const id = String(made.id)
    const own = { addonId: null, qty: 1, name: 'Rush', amount: 750, tell: false }
    const added = await ok(one.extras.$post({ param: { id }, json: own }))

    expect([added.price, added.addons]).toEqual([flat.price + 750, [{ name: 'Rush', qty: 1, amount: 750 }]])
    await refused(one.extras.$post({ param: { id }, json: { ...own, name: ' ' } }), 400)
    const remove = (name: string) => one.extras[':index'].$delete({ param: { id, index: '0' }, json: { name } })

    await refused(remove('Other'), 404)
    const removed = await ok(remove('Rush'))

    expect([removed.price, removed.addons]).toEqual([flat.price, []])
  })

  it('leave a commission without a price as it is', async () => {
    const { id } = await ok(admin.commissions.$post({ json: { clientName: 'Bo', status: 'queued' } }))
    const param = { id: String(id) }
    const json = { addonId: character, qty: 1, name: '', amount: 0, tell: false }
    const added = await ok(one.extras.$post({ param, json }))

    expect([added.price, added.addons.length]).toEqual([null, 1])
    expect((await ok(one.extras.$get({ param }))).map((entry) => entry.name)).not.toContain('Flat only')
  })
})
