import { describe, expect, it } from 'vitest'
import type { StreamLayoutInput } from '../shared/schemas/stream'
import { image, ok, refused, startSite } from './helpers'

const site = await startSite()
const { artist, client, id } = await site.withRequest()
const { admin } = artist.api
const open = client.api.public
const one = admin.commissions[':id']
const block = { id: 'a1', kind: 'text', text: '{title}', x: 99999, size: 1, color: 'red;}', font: 'x;}' } as never
const layout = (name = 'Drawing'): StreamLayoutInput => ({ name, blocks: [block], css: '' })
const list = async () => (await ok(admin.stream.$get())).layouts
const view = (token: string) => open.stream[':token'].$get({ param: { token } })
const preview = (token: string, imageId: number) =>
  open.stream[':token'].preview[':imageId'].$get({ param: { token, imageId: String(imageId) } })

describe('the stream view', () => {
  it('keeps layouts and tidies odd values', async () => {
    const [saved] = (await ok(admin.stream.$post({ json: layout() }))).layouts
    expect([saved.blocks[0].x, saved.blocks[0].size, saved.blocks[0].color, saved.blocks[0].font]).toEqual([
      1920,
      8,
      '#ffffff',
      '',
    ])
    await refused(admin.stream.$post({ json: layout('') }), 400)
    await refused(client.api.admin.stream.$get(), 401)
    await refused(view('x'.repeat(43)), 404)
  })

  it('hides names, titles and pictures until the artist allows them', async () => {
    const [{ token }] = await list()
    await ok(one.$patch({ param: { id }, json: { status: 'sketch', title: 'Mochi the cat' } }))
    const form = { message: 'Sketch', images: [image()] }
    const imageId = (await ok(one.updates.$post({ param: { id }, form }))).updates[0].images[0].id
    const hidden = await ok(view(token))
    expect(hidden.data.current?.title).toBe('Commission')
    expect(JSON.stringify(hidden)).not.toMatch(/Mochi|Alex/)
    await refused(preview(token, imageId), 404)

    await ok(one.stream.$put({ param: { id }, json: { show: true } }))
    const { current } = (await ok(view(token))).data
    expect([current?.title, current?.client, current?.previewId]).toEqual(['Mochi the cat', 'Alex', imageId])
    expect((await preview(token, imageId)).status).toBe(200)
    await refused(preview('x'.repeat(43), imageId), 404)
  })

  it('shows the piece that was picked', async () => {
    const [{ token }] = await list()
    const json = { clientName: 'Sam', status: 'queued', typeName: 'Full render' } as const
    const other = (await ok(admin.commissions.$post({ json }))).id
    expect((await ok(view(token))).data.current?.title).toBe('Mochi the cat')
    await ok(admin['stream-current'].$put({ json: { commissionId: other } }))
    const { current, queue } = (await ok(view(token))).data
    expect([current?.title, queue.map((entry) => entry.label)]).toEqual(['Full render', ['Alex', 'Full render']])
  })

  it('stops an old address', async () => {
    const [{ id: layoutId, token }] = await list()
    await ok(admin.stream[':id'].renew.$post({ param: { id: String(layoutId) } }))
    await refused(view(token), 404)
    const [fresh] = await list()
    await ok(view(fresh.token))
    await ok(admin.stream[':id'].$delete({ param: { id: String(layoutId) } }))
    await refused(view(fresh.token), 404)
  })
})
