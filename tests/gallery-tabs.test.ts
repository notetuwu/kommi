import { describe, expect, it } from 'vitest'
import { image, ok, refused, startSite } from './helpers'

const site = await startSite()
const artist = site.browser()

await artist.login()
const { admin } = artist.api
const sound = new Uint8Array([...new TextEncoder().encode('ID3'), 3, 0, 0, ...Array.from({ length: 64 }, (_, i) => i)])
const tabNames = (data: { tabs: { name: string }[] }) => data.tabs.map((tab) => tab.name)
const tabId = (data: { tabs: { id: number; name: string }[] }, name: string) =>
  data.tabs.find((tab) => tab.name === name)?.id ?? 0

describe('the tabs of the gallery', () => {
  it('adds, renames, sorts and deletes tabs', async () => {
    await ok(admin['gallery-tabs'].$post({ json: { name: 'Fanart' } }))
    await ok(admin['gallery-tabs'].$post({ json: { name: 'Personal' } }))
    const added = await ok(admin['gallery-tabs'].$post({ json: { name: 'Commissions' } }))

    expect(tabNames(added)).toEqual(['Fanart', 'Personal', 'Commissions'])
    await refused(admin['gallery-tabs'].$post({ json: { name: '   ' } }), 400)

    const personal = tabId(added, 'Personal')
    const renamed = await ok(
      admin['gallery-tabs'][':id'].$patch({ param: { id: String(personal) }, json: { name: 'Personal work' } }),
    )

    expect(tabNames(renamed)).toEqual(['Fanart', 'Personal work', 'Commissions'])

    const order = [tabId(added, 'Commissions'), tabId(added, 'Fanart'), personal]
    const sorted = await ok(admin['gallery-tabs'].order.$put({ json: { order } }))

    expect(tabNames(sorted)).toEqual(['Commissions', 'Fanart', 'Personal work'])

    const left = await ok(
      admin['gallery-tabs'][':id'].$delete({ param: { id: String(tabId(added, 'Commissions')) }, query: {} }),
    )

    expect(tabNames(left)).toEqual(['Fanart', 'Personal work'])
  })

  it('holds to twelve tabs at most', async () => {
    let data = await ok(admin.showcase.$get())
    for (let n = data.tabs.length; n < 12; n++)
      data = await ok(admin['gallery-tabs'].$post({ json: { name: `Extra ${n}` } }))

    await refused(admin['gallery-tabs'].$post({ json: { name: 'One too many' } }), 400)

    for (const tab of data.tabs.filter((each) => each.name.startsWith('Extra')))
      await ok(admin['gallery-tabs'][':id'].$delete({ param: { id: String(tab.id) }, query: {} }))
  })

  it('puts pieces into a tab, on upload or afterwards, and shows the tabs to visitors', async () => {
    const before = await ok(admin.showcase.$get())
    const fanart = tabId(before, 'Fanart')

    const uploaded = await ok(admin.works.$post({ form: { title: 'Fox', images: [image()], tab: String(fanart) } }))
    const fox = uploaded.works.find((work) => work.title === 'Fox')

    expect(fox?.tab).toBe(fanart)

    await artist.fetch(`/admin/showcase-media?title=Reel&tab=${fanart}`, {
      method: 'POST',
      headers: { 'content-type': 'application/octet-stream' },
      body: sound,
    })
    const withReel = await ok(admin.showcase.$get())

    expect(withReel.media.find((m) => m.title === 'Reel')?.tab).toBe(fanart)

    const plain = await ok(admin.works.$post({ form: { title: 'Owl', images: [image()] } }))
    const owl = plain.works.find((work) => work.title === 'Owl')

    expect(owl?.tab).toBe(null)

    const personal = tabId(before, 'Personal work')
    const moved = await ok(admin.showcase.tab.$put({ json: { key: `w${owl?.id}`, tab: personal } }))

    expect(moved.works.find((work) => work.id === owl?.id)?.tab).toBe(personal)
    await refused(admin.showcase.tab.$put({ json: { key: `w${owl?.id}`, tab: 9999 } }), 404)
    await refused(admin.showcase.tab.$put({ json: { key: 'w9999', tab: null } }), 404)
    await refused(admin.works.$post({ form: { title: 'Lost', images: [image()], tab: '9999' } }), 404)

    const visitor = await ok(site.browser().api.public.site.$get())

    expect(tabNames(visitor)).toEqual(['Fanart', 'Personal work'])
    expect(visitor.works.find((work) => work.title === 'Fox')?.tab).toBe(fanart)
  })

  it('never puts an example of a commission type into a tab', async () => {
    await ok(admin.types.$post({ json: { name: 'Icon', description: '', price: 2000, slots: null } }))
    const type = (await ok(admin.types.$get())).find((one) => one.name === 'Icon')
    const fanart = tabId(await ok(admin.showcase.$get()), 'Fanart')

    await ok(admin.works.$post({ form: { images: [image()], exampleOf: String(type?.id), tab: String(fanart) } }))
    const [example] = (await ok(admin.types.$get())).find((one) => one.id === type?.id)?.examples ?? []

    await refused(admin.showcase.tab.$put({ json: { key: `w${example.id}`, tab: fanart } }), 404)
  })

  it('keeps the pieces of a deleted tab, without a tab', async () => {
    const before = await ok(admin.showcase.$get())
    const fanart = tabId(before, 'Fanart')
    const inFanart = before.works.filter((work) => work.tab === fanart).map((work) => work.id)

    expect(inFanart.length).toBeGreaterThan(0)

    const after = await ok(admin['gallery-tabs'][':id'].$delete({ param: { id: String(fanart) }, query: {} }))

    expect(after.works.filter((work) => inFanart.includes(work.id)).map((work) => work.tab)).toEqual(
      inFanart.map(() => null),
    )
    expect(after.media.find((m) => m.title === 'Reel')?.tab).toBe(null)
  })

  it('deletes the pieces with the tab when asked to', async () => {
    const added = await ok(admin['gallery-tabs'].$post({ json: { name: 'Doodles' } }))
    const doodles = tabId(added, 'Doodles')
    const kept = added.works.map((work) => work.id)

    await ok(admin.works.$post({ form: { title: 'Doodle', tab: String(doodles), images: [image(), image()] } }))

    const after = await ok(
      admin['gallery-tabs'][':id'].$delete({ param: { id: String(doodles) }, query: { pieces: 'delete' } }),
    )

    expect(after.tabs.some((tab) => tab.id === doodles)).toBe(false)
    expect(after.works.map((work) => work.id).sort()).toEqual(kept.sort())
  })
})
