import { describe, expect, it } from 'vitest'
import type { LoyaltyInput } from '../shared/schemas/loyalty'
import { image, ok, refused, startSite } from './helpers'

const site = await startSite()
const { db } = await import('../server/core/db')
const { artist, client, code, id } = await site.withRequest()
const { admin } = artist.api
const one = admin.commissions[':id']
const cards = admin.loyalty.cards[':card']
const param = (card: number) => ({ card: String(card) })
const track = async () => (await ok(client.api.public.track[':code'].$get({ param: { code } }))).loyalty
const onCommission = (commission: string | number) => ok(one.loyalty.$get({ param: { id: String(commission) } }))
const moveTo = (commission: string | number, card: number) =>
  one.loyalty.card.$put({ param: { id: String(commission) }, json: { card } })

const business: LoyaltyInput = {
  on: true,
  name: 'Business card',
  earn: 'commission',
  perCommission: 2,
  perAmount: 1000,
  size: 6,
  repeat: true,
  rewards: [{ at: 2, kind: 'amount', value: 500, text: '' }],
  style: 'tracker',
  stamp: 'tick',
  stampImage: '',
  picture: '',
  pictureZoom: 100,
  pictureX: 50,
  pictureY: 50,
  pictureDim: 0,
  showName: true,
}

/** A finished commission from the same client, as if it had been done before. */
const finished = (title: string) =>
  ok(
    admin.commissions.$post({
      json: { clientName: 'Alex', clientContact: 'alex@example.com', title, status: 'completed', price: 4000 },
    }),
  )

// A site from before there were several cards: the one card was stored on its own.
db.prepare("INSERT INTO settings (key, value) VALUES ('loyalty', ?)").run(
  JSON.stringify({ on: true, name: 'Old stamp card', size: 4 }),
)
await ok(one.$patch({ param: { id }, json: { status: 'queued', price: 5000 } }))
const independent = await finished('For myself')
const forWork = await finished('For the shop')

describe('several loyalty cards', () => {
  it('reads the card from before as card 1', async () => {
    const { cards: all } = await ok(admin.loyalty.$get())

    expect(all.map((card) => [card.id, card.name, card.on, card.size])).toEqual([[1, 'Old stamp card', true, 4]])
  })

  it('adds a card, switched off, with the standard settings and its own name', async () => {
    await refused(admin.loyalty.cards.$post({ json: { name: ' ' } }), 400)
    const { cards: all } = await ok(admin.loyalty.cards.$post({ json: { name: 'Business card' } }))

    expect(all.map((card) => [card.id, card.name, card.on])).toEqual([
      [1, 'Old stamp card', true],
      [2, 'Business card', false],
    ])
  })

  it('edits one card without touching the other', async () => {
    const { cards: all } = await ok(cards.$put({ param: param(2), json: business }))

    expect([all[0].size, all[1].size, all[1].perCommission]).toEqual([4, 6, 2])
    await refused(cards.$put({ param: param(9), json: business }), 404)
  })

  it('counts a commission on card 2 only on card 2', async () => {
    await ok(moveTo(forWork.id, 2))
    await ok(moveTo(id, 2))
    const here = await onCommission(id)
    const other = await onCommission(independent.id)

    expect([here?.card, here?.progress.total, here?.progress.look.name]).toEqual([2, 2, 'Business card'])
    expect(here?.progress.cards[0].stamps.map((stamp) => stamp.title)).toEqual(['For the shop', 'For the shop'])
    expect([other?.card, other?.progress.total]).toEqual([1, 1])
    expect(here?.cards.map((card) => card.name)).toEqual(['Old stamp card', 'Business card'])
  })

  it("shows the commission's own card on the tracking page", async () => {
    const shown = await track()

    expect([shown?.look.name, shown?.look.style, shown?.total, shown?.coming]).toEqual([
      'Business card',
      'tracker',
      2,
      2,
    ])
  })

  it('keeps points changed by hand with their card', async () => {
    await ok(one.loyalty.points.$post({ param: { id }, json: { points: 3, note: 'Welcome' } }))

    expect((await onCommission(id))?.progress.total).toBe(5)
    expect((await onCommission(independent.id))?.progress.total).toBe(1)
    expect((await onCommission(independent.id))?.changes).toEqual([])
  })

  it('will not change the card while a reward from it is used on the commission', async () => {
    const used = await ok(one.loyalty.$post({ param: { id }, json: { round: 1, at: 2 } }))
    await refused(moveTo(id, 1), 400)

    // The reward belongs to card 2: a client on card 1 does not have it used.
    expect((await onCommission(independent.id))?.usedHere).toEqual([])
    await ok(one.loyalty[':used'].$delete({ param: { id, used: String(used?.usedHere[0].id) } }))
    const moved = await ok(moveTo(id, 1))

    expect([moved?.card, moved?.progress.look.name]).toEqual([1, 'Old stamp card'])
    await ok(moveTo(id, 2))
  })

  it('keeps the pictures of every card when another card gets one', async () => {
    const first = (await ok(cards.picture.$post({ param: param(1), form: { images: [image()] } }))).cards[0]
    const { cards: all } = await ok(cards.picture.$post({ param: param(2), form: { images: [image()] } }))
    const still = await client.fetch(`/public/loyalty-picture/${first.picture}`)

    expect(all[0].picture).toBe(first.picture)
    expect(all[1].picture).toMatch(/^[a-f0-9]{16}$/)
    expect(still.status).toBe(200)
  })

  it('sends the commissions of a deleted card back to the standard card, and forgets its points', async () => {
    const before = (await ok(admin.loyalty.$get())).commissions
    expect(before['2']).toBe(2)

    const after = await ok(cards.$delete({ param: param(2) }))
    const here = await onCommission(id)

    expect(after.cards.map((card) => card.id)).toEqual([1])
    expect(after.commissions).toEqual({ '1': before['1'] + 2 })
    expect([here?.card, here?.progress.total, here?.changes]).toEqual([1, 2, []])
    expect(db.prepare('SELECT COUNT(*) AS n FROM loyalty_points').get()).toEqual({ n: 0 })
  })

  it('keeps the last card, and never gives out an id twice', async () => {
    await refused(cards.$delete({ param: param(1) }), 400)
    const { cards: all } = await ok(admin.loyalty.cards.$post({ json: { name: 'Independent card' } }))

    expect(all.map((card) => card.id)).toEqual([1, 3])
  })

  it('makes the next card the standard one when the first is deleted', async () => {
    await ok(cards.$put({ param: param(3), json: { ...business, name: 'Independent card' } }))
    await ok(moveTo(independent.id, 3))
    const before = (await ok(admin.loyalty.$get())).commissions
    const after = await ok(cards.$delete({ param: param(1) }))

    expect(after.cards.map((card) => card.id)).toEqual([3])
    expect(after.commissions).toEqual({ '3': before['1'] + before['3'] })
    expect((await onCommission(id))?.card).toBe(3)
  })
})
