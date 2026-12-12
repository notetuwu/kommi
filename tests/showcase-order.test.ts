import { describe, expect, it } from 'vitest'
import { image, ok, refused, startSite } from './helpers'

const site = await startSite()
const artist = site.browser()

await artist.login()
const { admin } = artist.api
const sound = new Uint8Array([...new TextEncoder().encode('ID3'), 3, 0, 0, ...Array.from({ length: 64 }, (_, i) => i)])
const keysOf = (data: { works: { id: number; sort: number }[]; media: { id: number; sort: number }[] }) =>
  [
    ...data.works.map((w) => ({ key: `w${w.id}`, sort: w.sort })),
    ...data.media.map((m) => ({ key: `m${m.id}`, sort: m.sort })),
  ]
    .sort((a, b) => a.sort - b.sort)
    .map((p) => p.key)

describe('the portfolio order and the top of the home page', () => {
  it('puts new pieces first, keeps a new order, and stars up to three', async () => {
    await ok(admin.works.$post({ form: { title: 'One', images: [image()] } }))
    await ok(admin.works.$post({ form: { title: 'Two', images: [image()] } }))

    await artist.fetch('/admin/showcase-media?title=Reel', {
      method: 'POST',
      headers: { 'content-type': 'application/octet-stream' },
      body: sound,
    })

    const first = await ok(admin.showcase.$get())
    const [reel, two, one] = keysOf(first)

    expect([reel[0], first.works.find((w) => `w${w.id}` === two)?.title]).toEqual(['m', 'Two'])

    const reordered = await ok(admin.showcase.order.$put({ json: { order: [one, reel, two] } }))

    expect(keysOf(reordered)).toEqual([one, reel, two])

    for (const key of [one, reel, two]) await ok(admin.showcase.featured.$put({ json: { key, featured: true } }))
    await ok(admin.works.$post({ form: { title: 'Three', images: [image()] } }))
    const [four] = keysOf(await ok(admin.showcase.$get()))

    await refused(admin.showcase.featured.$put({ json: { key: four, featured: true } }), 400)
    const visitor = (await ok(site.browser().api.public.site.$get())).media

    expect(visitor[0].featured).toBe(true)
  })

  it('moves one piece next to another, whatever places the others have', async () => {
    const [first, second, third, fourth] = keysOf(await ok(admin.showcase.$get()))
    const moved = await ok(admin.showcase.move.$put({ json: { key: fourth, target: first, after: false } }))

    expect(keysOf(moved)).toEqual([fourth, first, second, third])

    const back = await ok(admin.showcase.move.$put({ json: { key: fourth, target: second, after: true } }))

    expect(keysOf(back)).toEqual([first, second, fourth, third])
    await refused(admin.showcase.move.$put({ json: { key: 'w999999', target: first, after: true } }), 404)
  })
})
