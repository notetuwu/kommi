import { describe, expect, it } from 'vitest'
import { ok, refused, startSite } from './helpers'

const site = await startSite({ email: true })
const artist = site.browser()
await artist.login()
const { admin } = artist.api
const { db } = await import('../server/core/db')
const { stampAt } = await import('../server/requests/suspicion')

const settings = async () => (await ok(artist.api.public.site.$get())).settings
const save = async (change: object) => ok(admin.settings.$put({ json: { ...(await settings()), ...change } }))
await save({ confirmRequests: false })
await ok(admin.types.$post({ json: { name: 'Icon', description: '', price: 2000, slots: 2 } }))
const icon = (await ok(admin.types.$get())).find((type) => type.name === 'Icon')?.id ?? 0

/** Every sender gets a network of their own, unless the test wants them to share one. */
let senders = 0
const sender = () => site.browser(`10.1.0.${++senders}`).api.public
const form = (name: string, more: object = {}) => ({
  name,
  contact: `${name}@example.com`,
  description: `An icon of ${name}'s cat, in soft colours please.`,
  typeId: String(icon),
  ...more,
})
const requests = async () => (await ok(admin.commissions.$get())).commissions.filter((c) => c.status === 'requested')
const flagsOf = async (name: string) => (await requests()).find((c) => c.clientName === name)?.flags
const iconLeft = async () => (await ok(artist.api.public.site.$get())).types.find((type) => type.id === icon)?.slotsLeft
const clear = async () => {
  const ids = (await ok(admin.commissions.$get())).commissions.map((c) => c.id)
  if (ids.length) await ok(admin.commissions['bulk-delete'].$post({ json: { ids, block: false } }))
}

describe('a request that looks suspicious', () => {
  it('is marked with the reason, and takes no slot', async () => {
    await ok(sender().requests.$post({ form: form('honest') }))
    await ok(sender().requests.$post({ form: form('quick', { stamp: stampAt(Date.now() - 6_000) }) }))
    await ok(sender().requests.$post({ form: form('outside', { stamp: 'made-up' }) }))
    await ok(sender().requests.$post({ form: form('burner', { contact: 'x@mailinator.com' }) }))
    const links = 'Look at https://a.example and https://b.example for what I mean.'
    await ok(sender().requests.$post({ form: form('linker', { description: links }) }))

    expect(await flagsOf('honest')).toEqual([])
    expect(await flagsOf('quick')).toEqual(['fast'])
    expect(await flagsOf('outside')).toEqual(['direct'])
    expect(await flagsOf('burner')).toEqual(['throwaway'])
    expect(await flagsOf('linker')).toEqual(['links'])
    // Five requests, but only the honest one holds one of the two slots.
    expect(await iconLeft()).toBe(1)
  })

  it('is dropped without a trace when it was sent faster than a person can', async () => {
    const answer = await ok(sender().requests.$post({ form: form('bot', { stamp: stampAt(Date.now() - 500) }) }))
    expect('code' in answer).toBe(true)
    expect(await flagsOf('bot')).toBeUndefined()
  })

  it('is spotted by its network and by text sent before', async () => {
    await clear()
    const same = site.browser('10.9.9.9').api.public
    for (const name of ['one', 'two', 'three']) await ok(same.requests.$post({ form: form(name, { typeId: '' }) }))
    expect([await flagsOf('one'), await flagsOf('two'), await flagsOf('three')]).toEqual([[], [], ['network']])

    const copied = form('copycat', { description: form('one').description, typeId: '' })
    await ok(sender().requests.$post({ form: copied }))
    expect(await flagsOf('copycat')).toEqual(['copy'])
  })
})

describe('the rules against spam', () => {
  it('let a request take its slot only once it is accepted', async () => {
    await clear()
    await save({ slotsOnAccept: true })
    await ok(sender().requests.$post({ form: form('patient') }))
    expect(await iconLeft()).toBe(2)

    const [request] = await requests()
    await ok(admin.commissions[':id'].$patch({ param: { id: String(request.id) }, json: { status: 'queued' } }))
    expect(await iconLeft()).toBe(1)
    await save({ slotsOnAccept: false })
  })

  it('limit how many unanswered requests one person can have', async () => {
    await clear()
    await save({ requestLimit: 1 })
    const one = site.browser('10.8.8.8').api.public
    await ok(one.requests.$post({ form: form('eager') }))
    await refused(one.requests.$post({ form: form('eager-again') }), 429)
    // By contact too, from another network.
    await refused(sender().requests.$post({ form: form('other', { contact: 'eager@example.com' }) }), 429)
    await save({ requestLimit: 0 })
  })

  it('switch the guard on when requests pour in', async () => {
    await clear()
    await save({ autoGuard: true })
    expect((await ok(admin.me.$get())).guardUntil).toBeNull()

    for (let n = 0; n < 10; n++) await ok(sender().requests.$post({ form: form(`flood${n}`, { typeId: '' }) }))
    expect((await ok(admin.me.$get())).guardUntil).not.toBeNull()
    // Requests now have to be confirmed by email, and none of them holds a slot.
    expect((await ok(artist.api.public.site.$get())).confirmEmail).toBe(true)
    expect(await iconLeft()).toBe(2)
    await save({ autoGuard: false })
  })
})

describe('joining the waitlist where addresses are confirmed', () => {
  it('only counts once the link in the inbox was opened', async () => {
    await clear()
    await save({ confirmRequests: true, waitlistMode: 'queue' })
    await ok(
      admin.types[':id'].$patch({
        param: { id: String(icon) },
        json: { name: 'Icon', description: '', price: 2000, slots: 1 },
      }),
    )
    await ok(admin.commissions.$post({ json: { clientName: 'Holder', status: 'queued', typeName: 'Icon' } }))

    const join = (email: string) => sender().waitlist.$post({ json: { email, typeId: icon } })
    expect(await ok(join('fake@example.com'))).toEqual({ ok: true, place: 0, confirm: true })
    await ok(join('real@example.com'))
    expect((await ok(admin.waitlist.$get())).map((e) => e.confirmed)).toEqual([false, false])

    const token = (db.prepare("SELECT token FROM waitlist WHERE email = 'real@example.com'").get() as { token: string })
      .token
    const confirmed = await ok(sender().waitlist.confirm[':token'].$post({ param: { token } }))
    expect(confirmed).toEqual({ typeName: 'Icon', place: 1 })
    await refused(sender().waitlist.confirm[':token'].$post({ param: { token: 'nonsense' } }), 404)
  })

  it('gives a freed slot to the first confirmed place, and lets the artist pass it on', async () => {
    const holder = (await ok(admin.commissions.$get())).commissions.find((c) => c.clientName === 'Holder')
    await ok(admin.commissions[':id'].$patch({ param: { id: String(holder?.id) }, json: { status: 'cancelled' } }))

    const held = (await ok(admin.waitlist.$get())).filter((e) => e.turnUntil)
    expect(held.map((e) => e.email)).toEqual(['real@example.com'])

    const after = await ok(admin.waitlist[':id'].pass.$post({ param: { id: String(held[0].id) } }))
    expect(after.map((e) => [e.email, e.confirmed, !!e.turnUntil])).toEqual([['fake@example.com', false, false]])
  })
})
