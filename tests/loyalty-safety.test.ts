import { describe, expect, it } from 'vitest'
import type { LoyaltyInput } from '../shared/schemas/loyalty'
import { ok, startSite } from './helpers'

const site = await startSite()
const { artist, client, code, id } = await site.withRequest()
const { admin } = artist.api
const one = admin.commissions[':id']
const track = async () => (await ok(client.api.public.track[':code'].$get({ param: { code } }))).loyalty
const card = (commission: string) => ok(one.loyalty.$get({ param: { id: commission } }))

const settings: LoyaltyInput = {
  on: true,
  name: 'Stamp card',
  earn: 'commission',
  perCommission: 1,
  perAmount: 1000,
  size: 4,
  repeat: true,
  rewards: [{ at: 2, kind: 'amount', value: 500, text: '' }],
  style: 'card',
  stamp: 'tick',
  stampImage: '',
  picture: '',
  pictureZoom: 100,
  pictureX: 50,
  pictureY: 50,
  pictureDim: 0,
  showName: true,
}

/** A finished commission, as the artist adds it. */
const finished = (contact: string, title: string) =>
  ok(
    admin.commissions.$post({
      json: { clientName: 'Alex', clientContact: contact, title, status: 'completed', price: 4000 },
    }),
  )

await ok(admin.loyalty.cards[':card'].$put({ param: { card: '1' }, json: settings }))
await finished('alex@example.com', 'Secret birthday present')
await finished('alex@example.com', 'Second piece')
await ok(one.$patch({ param: { id }, json: { status: 'queued', price: 6000 } }))

describe('loyalty card safety', () => {
  it('names no other commission to a request whose address was not confirmed', async () => {
    const stamps = (await track())?.cards[0].stamps ?? []

    expect(stamps.map((stamp) => stamp.title)).toEqual(['', ''])
    expect(stamps.every((stamp) => stamp.finishedAt)).toBe(true)
    // The artist sees them all the same.
    expect((await card(id))?.progress.cards[0].stamps[0].title).toBe('Secret birthday present')
  })

  it('names them once the artist enters the address themselves', async () => {
    await ok(one.$patch({ param: { id }, json: { clientContact: 'Alex@Example.com' } }))
    expect((await track())?.cards[0].stamps[0].title).toBe('Secret birthday present')
  })

  it('keeps a used reward used when the card is changed', async () => {
    await ok(one.loyalty.$post({ param: { id }, json: { round: 1, at: 2 } }))
    await ok(
      admin.loyalty.cards[':card'].$put({
        param: { card: '1' },
        json: { ...settings, size: 3, rewards: [{ ...settings.rewards[0], at: 1 }] },
      }),
    )

    expect((await card(id))?.progress.ready).toEqual([])
    await ok(admin.loyalty.cards[':card'].$put({ param: { card: '1' }, json: settings }))
  })

  it('leaves a price changed since the discount alone when the reward is taken back', async () => {
    const used = (await card(id))?.usedHere[0]
    await ok(one.$patch({ param: { id }, json: { price: 7000 } }))
    const back = await ok(one.loyalty[':used'].$delete({ param: { id, used: String(used?.id) } }))

    expect(back?.notice).toContain('left as it is')
    expect((await ok(one.$get({ param: { id } }))).price).toBe(7000)
  })

  it('puts the discount back while the price is untouched', async () => {
    await ok(one.loyalty.$post({ param: { id }, json: { round: 1, at: 2 } }))
    const used = (await card(id))?.usedHere[0]

    expect((await ok(one.$get({ param: { id } }))).price).toBe(6500)
    const back = await ok(one.loyalty[':used'].$delete({ param: { id, used: String(used?.id) } }))

    expect(back?.notice).toBeUndefined()
    expect((await ok(one.$get({ param: { id } }))).price).toBe(7000)
  })

  it('forgets what was used once a client has no commission left', async () => {
    const first = await finished('sam@example.com', 'One')
    await finished('sam@example.com', 'Two')
    const running = await ok(
      admin.commissions.$post({
        json: { clientName: 'Sam', clientContact: 'sam@example.com', status: 'queued', price: 4000 },
      }),
    )
    const param = { id: String(running.id) }

    await ok(one.loyalty.$post({ param, json: { round: 1, at: 2 } }))
    for (const gone of [first.id, running.id]) await ok(one.$delete({ param: { id: String(gone) } }))
    // Deleting the last one forgets the used reward, so a new start has it ready again.
    const last = (await ok(admin.commissions.$get())).commissions.find((c) => c.clientContact === 'sam@example.com')
    await ok(one.$delete({ param: { id: String(last?.id) } }))

    await finished('sam@example.com', 'Again one')
    await finished('sam@example.com', 'Again two')
    const fresh = await ok(
      admin.commissions.$post({
        json: { clientName: 'Sam', clientContact: 'sam@example.com', status: 'queued', price: 4000 },
      }),
    )
    expect((await card(String(fresh.id)))?.progress.ready.map((reward) => reward.at)).toEqual([2])
  })
})
