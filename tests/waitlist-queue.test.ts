import { describe, expect, it } from 'vitest'
import { ok, refused, startSite } from './helpers'

const site = await startSite({ email: true })
const artist = site.browser()
const visitor = site.browser()

await artist.login()
const { admin } = artist.api
const open = visitor.api.public
const { db } = await import('../server/core/db')

const settings = async () => (await ok(open.site.$get())).settings
const save = async (change: object) => ok(admin.settings.$put({ json: { ...(await settings()), ...change } }))

// Requests arrive straight away, without the confirmation email, to keep the steps short.
await save({ confirmRequests: false })
await ok(admin.types.$post({ json: { name: 'Bust', description: '', price: 4000, slots: 1 } }))
const bust = (await ok(admin.types.$get())).find((type) => type.name === 'Bust')?.id ?? 0

const entries = () => ok(admin.waitlist.$get())
const join = (email: string) => open.waitlist.$post({ json: { email, typeId: bust } })
/** Each person sends from a network of their own, as real people do. */
const networks = new Map<string, string>()
const from = (name: string) => {
  if (!networks.has(name)) networks.set(name, `10.0.0.${networks.size + 1}`)
  return site.browser(networks.get(name)).api.public
}
const request = (name: string, turn?: string) =>
  from(name).requests.$post({
    form: {
      name,
      contact: `${name}@example.com`,
      description: `A bust of the character ${name} plays.`,
      typeId: String(bust),
      turn,
    },
  })

const bustLeft = async () => (await ok(open.site.$get())).types.find((type) => type.id === bust)?.slotsLeft
const tokenOf = (email: string) =>
  (db.prepare('SELECT token FROM waitlist WHERE email = ?').get(email) as { token: string }).token
/** Frees the one slot of Bust by declining whichever request holds it. */
const freeSlot = async () => {
  const taken = (await ok(admin.commissions.$get())).commissions.find(
    (c) => c.typeName === 'Bust' && c.status === 'requested',
  )
  await ok(admin.commissions[':id'].$patch({ param: { id: String(taken?.id) }, json: { status: 'declined' } }))
}

describe('the waitlist of one type', () => {
  it('is only for a type that is full', async () => {
    await refused(join('early@example.com'), 400)
    await ok(request('first'))
    expect(await bustLeft()).toBe(0)
  })

  it('tells each newcomer where they stand', async () => {
    expect((await ok(join('ann@example.com'))).place).toBe(1)
    expect((await ok(join('ben@example.com'))).place).toBe(2)
    expect((await entries()).map((e) => [e.email, e.typeName])).toEqual([
      ['ann@example.com', 'Bust'],
      ['ben@example.com', 'Bust'],
    ])
  })
})

describe('the queue', () => {
  it('holds a freed slot for the first in line only', async () => {
    await save({ waitlistMode: 'queue', turnHours: 24 })
    await freeSlot()
    const [ann, ben] = await entries()

    expect([!!ann.turnUntil, !!ben.turnUntil]).toEqual([true, false])
    // Everyone else sees it as taken, so they cannot send a request for it.
    expect(await bustLeft()).toBe(0)
    await refused(request('sneaky'), 403)
  })

  it('takes the request of the one it is held for, and keeps the next in line waiting', async () => {
    await refused(request('ann', 'not-a-real-turn'), 403)
    expect((await ok(open.waitlist.turn[':token'].$get({ param: { token: tokenOf('ann@example.com') } }))).typeId).toBe(
      bust,
    )
    await ok(request('ann', tokenOf('ann@example.com')))
    const left = await entries()

    expect(left.map((e) => [e.email, !!e.turnUntil])).toEqual([['ben@example.com', false]])
  })

  it('passes a held slot on when its time runs out', async () => {
    await freeSlot()
    expect((await entries())[0].turnUntil).not.toBeNull()
    // While the slot is held for Ben, the type is full for everyone else, so Cat can get in line.
    expect((await ok(join('cat@example.com'))).place).toBe(2)
    db.prepare("UPDATE waitlist SET turn_until = '2000-01-01T00:00:00.000Z' WHERE turn_until IS NOT NULL").run()
    // Anything that looks at the slots again moves the queue on: the slot is free, and Ben had his chance.
    await save({})
    const now = await entries()

    expect(now.map((e) => [e.email, !!e.turnUntil])).toEqual([['cat@example.com', true]])
  })
})

describe('first come, first served', () => {
  it('tells whoever waits at once, and takes them off the list', async () => {
    await save({ waitlistMode: 'first' })
    await ok(request('cat', tokenOf('cat@example.com')))
    expect(await bustLeft()).toBe(0)
    // One more is all the 5 joins an hour from one address allow.
    await ok(join('dan@example.com'))
    await freeSlot()
    expect(await entries()).toEqual([])
    expect(await bustLeft()).toBe(1)
  })
})
