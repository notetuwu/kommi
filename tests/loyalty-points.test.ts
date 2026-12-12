import { describe, expect, it } from 'vitest'
import type { LoyaltyInput } from '../shared/schemas/loyalty'
import { ok, refused, startSite } from './helpers'

const site = await startSite()
const { artist, client, code, id } = await site.withRequest()
const { admin } = artist.api
const one = admin.commissions[':id']
const points = one.loyalty.points
const change = (amount: number, note = '') => ok(points.$post({ param: { id }, json: { points: amount, note } }))
const total = async () => (await ok(one.loyalty.$get({ param: { id } })))?.progress.total

const settings: LoyaltyInput = {
  on: true,
  name: 'Stamp card',
  earn: 'commission',
  perCommission: 1,
  perAmount: 1000,
  size: 10,
  repeat: true,
  rewards: [],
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

await ok(admin.loyalty.cards[':card'].$put({ param: { card: '1' }, json: settings }))
await ok(one.$patch({ param: { id }, json: { status: 'queued', price: 5000 } }))

describe('points changed by hand', () => {
  it('adds points, each a stamp with the note', async () => {
    const answer = await change(3, 'Welcome bonus')
    const stamps = answer?.progress.cards[0].stamps ?? []

    expect(answer?.progress.total).toBe(3)
    expect(stamps.map((stamp) => [stamp.title, stamp.added])).toEqual([
      ['Welcome bonus', true],
      ['Welcome bonus', true],
      ['Welcome bonus', true],
    ])
    expect(answer?.changes.map((one) => one.points)).toEqual([3])
  })

  it('takes points off, but never below none', async () => {
    await change(-1)
    expect(await total()).toBe(2)

    const below = await change(-10)
    expect(below?.progress.total).toBe(0)

    // Undoing the big one brings the two back.
    const last = below?.changes.at(-1)
    await ok(points[':change'].$delete({ param: { id, change: String(last?.id) } }))
    expect(await total()).toBe(2)
  })

  it('count with points from finished commissions', async () => {
    await ok(
      admin.commissions.$post({
        json: { clientName: 'Alex', clientContact: 'alex@example.com', status: 'completed', price: 4000 },
      }),
    )
    expect(await total()).toBe(3)
  })

  it('show no note on an unconfirmed request', async () => {
    const stamps = (await ok(client.api.public.track[':code'].$get({ param: { code } }))).loyalty?.cards[0].stamps

    expect(stamps?.[0]).toMatchObject({ title: '', added: true })
  })

  it('can only be undone for the same client', async () => {
    const other = await ok(
      admin.commissions.$post({ json: { clientName: 'Sam', clientContact: 'sam@example.com', status: 'queued' } }),
    )
    const mine = (await ok(one.loyalty.$get({ param: { id } })))?.changes[0]

    await refused(points[':change'].$delete({ param: { id: String(other.id), change: String(mine?.id) } }), 404)
  })

  it('need a change of at least one point', async () => {
    await refused(points.$post({ param: { id }, json: { points: 0, note: '' } }), 400)
  })
})
