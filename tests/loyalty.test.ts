import { describe, expect, it } from 'vitest'
import type { LoyaltyInput } from '../shared/schemas/loyalty'
import { image, ok, refused, startSite } from './helpers'

const site = await startSite()
const { artist, client, code, id } = await site.withRequest()
const { admin } = artist.api
const one = admin.commissions[':id']
const track = async () => (await ok(client.api.public.track[':code'].$get({ param: { code } }))).loyalty
const standard = admin.loyalty.cards[':card']
const card = (id: string) => ok(one.loyalty.$get({ param: { id } }))

const settings: LoyaltyInput = {
  on: true,
  name: 'Stamp card',
  earn: 'commission',
  perCommission: 1,
  perAmount: 1000,
  size: 3,
  repeat: true,
  rewards: [
    { at: 2, kind: 'percent', value: 10, text: '' },
    { at: 3, kind: 'gift', value: 0, text: 'A free sticker' },
  ],
  style: 'card',
  stamp: 'tick',
  stampImage: '',
  picture: '',
  pictureZoom: 150,
  pictureX: 20,
  pictureY: 50,
  pictureDim: 0,
  showName: true,
}

/** A finished commission from the same client, as if it had been done before. */
const finished = (price = 4000) =>
  ok(
    admin.commissions.$post({
      json: { clientName: 'Alex', clientContact: 'Alex@Example.com ', status: 'completed', price },
    }),
  )

describe('loyalty card', () => {
  it('stays hidden until switched on and the request is accepted', async () => {
    await finished()
    expect(await track()).toBeNull()
    await ok(admin.loyalty.cards[':card'].$put({ param: { card: '1' }, json: settings }))
    expect(await track()).toBeNull()

    await ok(one.$patch({ param: { id }, json: { status: 'queued', price: 5000 } }))
    const shown = await track()

    expect([shown?.total, shown?.filled, shown?.coming]).toEqual([1, 1, 1])
  })

  it('counts finished commissions under the same email address', async () => {
    await finished()
    const shown = await track()

    expect([shown?.total, shown?.round, shown?.filled]).toEqual([2, 1, 2])
    expect(shown?.ready.map((reward) => reward.at)).toEqual([2])
  })

  it('takes a used discount off the price, and puts it back when taken back', async () => {
    const used = await ok(one.loyalty.$post({ param: { id }, json: { round: 1, at: 2 } }))

    expect(used?.usedHere[0].discount).toBe(500)
    expect((await ok(one.$get({ param: { id } }))).price).toBe(4500)
    await refused(one.loyalty.$post({ param: { id }, json: { round: 1, at: 2 } }), 400)

    const back = await ok(one.loyalty[':used'].$delete({ param: { id, used: String(used?.usedHere[0].id) } }))
    expect(back?.usedHere).toEqual([])
    expect((await ok(one.$get({ param: { id } }))).price).toBe(5000)
  })

  it('refuses a reward that is not collected yet', async () => {
    await refused(one.loyalty.$post({ param: { id }, json: { round: 1, at: 3 } }), 400)
  })

  it('starts a new card once one is full', async () => {
    await ok(one.$patch({ param: { id }, json: { status: 'completed' } }))
    await finished()
    const shown = (await card(id))?.progress

    expect([shown?.total, shown?.round, shown?.filled]).toEqual([4, 2, 1])
    expect(shown?.ready.map((reward) => `${reward.round}:${reward.at}`)).toEqual(['1:2', '1:3'])
  })

  it('keeps earlier cards, with what each stamp was for', async () => {
    const cards = (await card(id))?.progress.cards ?? []

    expect(cards.map((one) => [one.round, one.filled, one.stamps.length])).toEqual([
      [1, 3, 3],
      [2, 1, 1],
    ])
    // The request finished third, after the two made as finished before it.
    expect(cards[0].stamps[2].title).toBe('Commission for Alex Example')
    expect(cards[0].stamps.every((stamp) => stamp.finishedAt)).toBe(true)
  })

  it('stops counting a commission that is taken out of finished', async () => {
    await ok(one.$patch({ param: { id }, json: { status: 'finishing' } }))
    const shown = (await card(id))?.progress

    expect([shown?.total, shown?.coming]).toEqual([3, 1])
    await ok(one.$patch({ param: { id }, json: { status: 'completed' } }))
  })

  it('can count money spent instead', async () => {
    await ok(
      admin.loyalty.cards[':card'].$put({
        param: { card: '1' },
        json: { ...settings, earn: 'spent', perAmount: 4000, size: 10 },
      }),
    )
    // 4000 + 4000 + 5000 + 4000 spent: 17000, so four points of 40.00.
    expect((await card(id))?.progress.total).toBe(4)
  })

  it('takes a picture of its own, cut to the card', async () => {
    const saved = (await ok(standard.picture.$post({ param: { card: '1' }, form: { images: [image()] } }))).cards[0]
    const picture = await client.fetch(`/public/loyalty-picture/${saved.picture}`)

    expect(saved.picture).toMatch(/^[a-f0-9]{16}$/)
    expect(picture.headers.get('content-type')).toBe('image/webp')
    expect((await ok(standard.picture.$delete({ param: { card: '1' } }))).cards[0].picture).toBe('')
  })

  it('takes a stamp picture of its own, and keeps where the card picture is moved to', async () => {
    const saved = (await ok(standard.stamp.$post({ param: { card: '1' }, form: { images: [image()] } }))).cards[0]
    const stamp = await client.fetch(`/public/loyalty-stamp/${saved.stampImage}`)

    expect(stamp.headers.get('content-type')).toBe('image/webp')
    expect([saved.pictureZoom, saved.pictureX]).toEqual([150, 20])
    expect((await ok(standard.stamp.$delete({ param: { card: '1' } }))).cards[0].stampImage).toBe('')
  })

  it('keeps its picture when the rest is saved', async () => {
    await ok(
      admin.loyalty.cards[':card'].$put({ param: { card: '1' }, json: { ...settings, picture: 'aaaaaaaaaaaaaaaa' } }),
    )
    expect((await ok(admin.loyalty.$get())).cards[0].picture).toBe('')
  })

  it('refuses rewards that do not fit on the card', async () => {
    const beyond = { ...settings, size: 2 }
    const twice = { ...settings, rewards: [settings.rewards[0], { ...settings.rewards[0] }] }

    await refused(admin.loyalty.cards[':card'].$put({ param: { card: '1' }, json: beyond }), 400)
    await refused(admin.loyalty.cards[':card'].$put({ param: { card: '1' }, json: twice }), 400)
  })
})
