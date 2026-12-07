import { describe, expect, it } from 'vitest'
import { image, ok, refused, startSite } from './helpers'

const site = await startSite()
const { artist, client, code, id } = await site.withRequest()
const commission = artist.api.admin.commissions[':id']
const track = client.api.public.track[':code']

describe('working on a commission', () => {
  let fileId = ''

  it('serves the reference picture to the artist', async () => {
    const detail = await ok(commission.$get({ param: { id } }))
    const attachment = artist.api.admin.attachments[':id']
    const picture = { id: String(detail.attachments[0].id) }

    expect((await attachment.$get({ param: picture, query: { size: 'thumb' } })).status).toBe(200)
    expect((await attachment.$get({ param: picture, query: { download: '1' } })).status).toBe(200)
  })

  it('takes a price and a status', async () => {
    const edited = await ok(
      commission.$patch({ param: { id }, json: { status: 'in_progress', price: 5000, holdFiles: true } }),
    )
    expect([edited.price, edited.status, edited.holdFiles]).toEqual([5000, 'in_progress', true])
  })

  it('leaves everything alone that an edit does not mention', async () => {
    const before = await ok(commission.$get({ param: { id } }))
    const after = await ok(commission.$patch({ param: { id }, json: { privateNotes: 'Note.' } }))
    const { updatedAt: _a, privateNotes: _b, ...rest } = after
    expect(before).toMatchObject(rest)
  })

  it('posts an update with a watermarked preview the client can see', async () => {
    const posted = await ok(
      commission.updates.$post({
        param: { id },
        form: { message: 'Sketch is done.', watermark: '1', images: [image()] },
      }),
    )

    const imageId = String(posted.updates[0].images[0].id)
    expect((await artist.api.admin['update-images'][':id'].$get({ param: { id: imageId }, query: {} })).status).toBe(
      200,
    )
    expect(
      (await track['update-images'][':imageId'].$get({ param: { code, imageId }, query: { size: 'thumb' } })).status,
    ).toBe(200)
  })

  it('keeps finished files locked until the commission is paid', async () => {
    const upload = await artist.fetch(`/admin/commissions/${id}/files?name=final.zip`, {
      method: 'POST',
      headers: { 'content-type': 'application/octet-stream' },
      body: new Uint8Array([1, 2, 3, 4]),
    })

    fileId = String(((await ok(Promise.resolve(upload))) as { files: { id: number }[] }).files[0].id)
    const download = () => track.files[':fileId'].$get({ param: { code, fileId } })

    await refused(download(), 403)

    const paid = await ok(
      commission.payments.$post({
        param: { id },
        json: { amount: 5000, method: 'Cash', note: '', paidAt: '2026-01-05' },
      }),
    )

    expect(paid.paid).toBe(5000)
    expect((await (await download()).arrayBuffer()).byteLength).toBe(4)
    expect((await artist.api.admin.files[':id'].$get({ param: { id: fileId } })).status).toBe(200)
    await ok(commission.payments[':paymentId'].$delete({ param: { id, paymentId: String(paid.payments[0].id) } }))
  })

  it('refuses a payment of nothing', async () => {
    const res = await commission.payments.$post({
      param: { id },
      json: { amount: 0, method: 'Cash', note: '', paidAt: '2026-01-05' },
    })

    expect(await res.json()).toEqual({ error: 'Amount must be more than zero.' })
  })

  it('groups the commission under a client page, and takes it off again', async () => {
    const linked = await ok(commission.client.$post({ param: { id }, json: {} }))
    const page = await ok(client.api.public.client[':token'].$get({ param: { token: linked.client?.token ?? '' } }))
    expect(page.commissions).toHaveLength(1)
    expect((await ok(commission.client.$delete({ param: { id } }))).client).toBeNull()
  })

  it('lets the client review it once it is finished', async () => {
    await refused(track.review.$post({ param: { code }, json: { body: 'Too early!', rating: 5 } }), 400)
    await ok(commission.$patch({ param: { id }, json: { status: 'completed' } }))
    await ok(track.review.$post({ param: { code }, json: { body: 'Lovely work!', rating: 5 } }))
    await refused(track.review.$post({ param: { code }, json: { body: 'Once more!', rating: 5 } }), 400)
  })
})
