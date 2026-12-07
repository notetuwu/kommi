import { describe, expect, it } from 'vitest'
import type { StreamLayoutInput } from '../shared/schemas/stream'
import { image, ok, refused, startSite } from './helpers'

const site = await startSite()
const { artist, client, id } = await site.withRequest()
const { admin } = artist.api
const open = client.api.public
const one = admin.commissions[':id']
const block = { id: 'a1', kind: 'text', text: '{title}', x: 99999, size: 1, color: 'red;}', font: 'x;}' } as never
const layout = (name = 'Drawing'): StreamLayoutInput => ({ name, blocks: [block], css: '', width: 1920, height: 1080 })
const list = async () => (await ok(admin.stream.$get())).layouts
const view = (token: string) => open.stream[':token'].$get({ param: { token } })
const preview = (token: string, imageId: number) =>
  open.stream[':token'].preview[':imageId'].$get({ param: { token, imageId: String(imageId) } })

describe('the stream view', () => {
  it('keeps layouts and tidies odd values', async () => {
    const [saved] = (await ok(admin.stream.$post({ json: layout() }))).layouts
    expect([saved.blocks[0].x, saved.blocks[0].size, saved.blocks[0].color, saved.blocks[0].font]).toEqual([
      3840,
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
    expect((await ok(admin.stream.$get())).preview).toBe('hidden')
    await refused(preview(token, imageId), 404)

    await ok(one.stream.$put({ param: { id }, json: { show: true } }))
    const { current } = (await ok(view(token))).data

    expect([current?.title, current?.client, current?.previewId]).toEqual(['Mochi the cat', 'Alex', imageId])
    expect((await preview(token, imageId)).status).toBe(200)
    expect((await ok(admin.stream.$get())).preview).toBe('ok')
    await refused(preview('x'.repeat(43), imageId), 404)
  })

  it('shows the piece that was picked', async () => {
    const [{ token }] = await list()
    const json = { clientName: 'Sam', status: 'queued', typeName: 'Full render' } as const
    const other = (await ok(admin.commissions.$post({ json }))).id

    expect((await ok(view(token))).data.current?.title).toBe('Mochi the cat')
    await ok(admin['stream-current'].$put({ json: { commissionId: other } }))
    const { current, queue } = (await ok(view(token))).data

    expect([current?.title, queue.map((entry) => entry.client)]).toEqual(['Full render', ['Alex', 'Full render']])
  })

  it('lists the queue as the artist put it', async () => {
    const [{ token }] = await list()
    const clients = async () => (await ok(view(token))).data.queue.map((entry) => entry.client)
    const all = (await ok(admin.commissions.$get())).commissions
    const sam = all.find((c) => c.clientName === 'Sam')?.id ?? 0
    const queue = (json: { order: number[]; hidden: number[] }) => ok(admin['stream-queue'].$put({ json }))

    await queue({ order: [sam, Number(id)], hidden: [] })
    expect(await clients()).toEqual(['Full render', 'Alex'])
    await queue({ order: [], hidden: [sam] })
    expect(await clients()).toEqual(['Alex'])
    await queue({ order: [], hidden: [] })
  })

  it('follows the artist, not messages from clients', async () => {
    await ok(admin['stream-current'].$put({ json: { commissionId: null } }))
    const json = { clientName: 'Kim', status: 'queued', typeName: 'Icon' } as const
    const kim = await ok(admin.commissions.$post({ json }))
    const showing = async () => (await ok(admin.stream.$get())).showing?.id

    expect(await showing()).toBe(Number(id))
    await ok(one.$patch({ param: { id: String(kim.id) }, json: { status: 'sketch' } }))
    expect(await showing()).toBe(kim.id)
    const { code } = await ok(one.$get({ param: { id } }))

    await ok(open.track[':code'].messages.$post({ param: { code }, form: { message: 'How is it going?' } }))
    expect(await showing()).toBe(kim.id)
  })

  it('keeps the shape of a layout', async () => {
    const phone = { ...layout('Phone'), width: 1080, height: 1920 }
    const made = (await ok(admin.stream.$post({ json: phone }))).layouts.at(-1)
    const seen = await ok(view(made?.token ?? ''))
    expect([seen.width, seen.height]).toEqual([1080, 1920])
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
