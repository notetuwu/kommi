import { describe, expect, it } from 'vitest'
import type { ApprovalInput } from '../shared/schemas/track'
import { image, ok, refused, startSite } from './helpers'

const site = await startSite()
const { artist, client, code, id } = await site.withRequest()
const { admin } = artist.api
const track = client.api.public.track[':code']

const page = () => ok(track.$get({ param: { code } }))
/** An update with a picture that asks for approval. */
const ask = async () =>
  (
    await ok(
      admin.commissions[':id'].updates.$post({
        param: { id },
        form: { message: 'The sketch', approval: '1', images: [image()] },
      }),
    )
  ).updates[0]

const answer = (updateId: number, json: ApprovalInput) =>
  track.updates[':updateId'].approval.$post({ param: { code, updateId: String(updateId) }, json })
const tick = (browser: typeof artist, pinId: number, done: boolean) =>
  browser.api.admin.commissions[':id'].pins[':pinId'].$patch({ param: { id, pinId: String(pinId) }, json: { done } })

describe('pins', () => {
  it('keeps what the client marked, as one round of changes', async () => {
    const update = await ask()
    const imageId = update.images[0].id
    const pins = [
      { imageId, x: 0.25, y: 0.5, note: 'Longer ear' },
      { imageId, x: 1, y: 0, note: 'Blue sky' },
    ]

    const answered = await ok(answer(update.id, { decision: 'changes', pins }))

    expect(answered.updates[0].pins.map((pin) => [pin.number, pin.x, pin.note, pin.done])).toEqual([
      [1, 0.25, 'Longer ear', false],
      [2, 1, 'Blue sky', false],
    ])

    expect(answered.revisionsUsed).toBe(1)
  })

  it('refuses pins without a note, off the picture, or on a picture of another update', async () => {
    const first = (await page()).updates[0]
    const update = await ask()
    const imageId = update.images[0].id
    for (const pin of [
      { imageId, x: 0.5, y: 0.5, note: ' ' },
      { imageId, x: 1.5, y: 0.5, note: 'Here' },
      { imageId: first.images[0].id, x: 0.5, y: 0.5, note: 'Here' },
    ])
      await refused(answer(update.id, { decision: 'changes', pins: [pin] }), 400)

    expect((await page()).updates[0].approval).toBe('pending')
  })

  it('leaves pins out of an approval', async () => {
    const update = (await page()).updates[0]
    const pins = [{ imageId: update.images[0].id, x: 0.5, y: 0.5, note: 'Here' }]
    expect((await ok(answer(update.id, { decision: 'approved', pins }))).updates[0].pins).toEqual([])
  })

  it('lets only the artist tick them off, and tells the open page', async () => {
    const pulse = async () => (await ok(track.pulse.$get({ param: { code } }))).pulse
    const [pin] = (await page()).updates[1].pins
    const before = await pulse()

    await refused(tick(client, pin.id, true), 401)
    await ok(tick(artist, pin.id, true))
    expect((await page()).updates[1].pins[0].done).toBe(true)
    expect(await pulse()).not.toBe(before)
    expect((await ok(tick(artist, pin.id, false))).updates[1].pins[0].done).toBe(false)
    await refused(tick(artist, 9999, true), 404)
  })

  it('goes away with its update', async () => {
    const update = (await page()).updates[1]
    await ok(admin.commissions[':id'].updates[':updateId'].$delete({ param: { id, updateId: String(update.id) } }))
    await refused(tick(artist, update.pins[0].id, true), 404)
  })
})
