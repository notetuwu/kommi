import { afterEach, describe, expect, it, vi } from 'vitest'
import { inSeason } from '../shared/emotes'
import { ok, refused, startSite } from './helpers'

const site = await startSite()
const artist = site.browser()

await artist.login()
const { admin } = artist.api
const visitor = site.browser()
const ID = '01FHPDFPMG000DWASEV07BSCYM'
const SET = '01JH0VF0VXCK1WM83GC8WFMCDR'
const set = {
  id: SET,
  name: 'My emotes',
  emotes: [
    { id: ID, name: 'catJAM' },
    { id: 'short', name: 'bad' },
    { id: ID, name: 'two words' },
  ],
}

afterEach(() => vi.unstubAllGlobals())

describe('7TV emotes', () => {
  it('has none until a set is connected', async () => {
    expect(await ok(visitor.api.public.emotes.$get())).toEqual({})
    expect(await ok(admin.emotes.$get())).toEqual([])
    await refused(visitor.fetch(`/public/emotes/${ID}`), 404)
  })

  it('refuses what is not a 7TV link, without asking 7TV', async () => {
    const seven = vi.fn()
    vi.stubGlobal('fetch', seven)
    await refused(admin.emotes.$post({ json: { link: 'https://example.com/../../etc' } }), 400)
    expect(seven).not.toHaveBeenCalled()
  })

  it('connects a set by its link, keeps the usable emotes and hands out their pictures', async () => {
    const seven = vi
      .fn()
      .mockImplementation(async (address: string) =>
        address.includes('/emote-sets/')
          ? Response.json(set)
          : new Response(new Uint8Array([1, 2, 3]), { headers: { 'content-type': 'image/webp' } }),
      )

    vi.stubGlobal('fetch', seven)
    const [info] = await ok(admin.emotes.$post({ json: { link: `https://7tv.app/emote-sets/${SET}` } }))

    expect([info.id, info.name, info.count, info.active]).toEqual([SET, 'My emotes', 1, true])
    expect(seven.mock.calls[0][0]).toBe(`https://7tv.io/v3/emote-sets/${SET}`)
    expect(await ok(visitor.api.public.emotes.$get())).toEqual({ catJAM: ID })

    const picture = await visitor.fetch(`/public/emotes/${ID}`)

    expect([picture.status, picture.headers.get('content-type')]).toEqual([200, 'image/webp'])
    // The second time it comes from the site's own copy.
    await visitor.fetch(`/public/emotes/${ID}`)
    expect(seven).toHaveBeenCalledTimes(2)
    // Only emotes of the connected sets are fetched, so the site cannot be used to fetch anything else.
    await refused(visitor.fetch('/public/emotes/01FHPDFPMG000DWASEV07BSXXX'), 404)
    // Connecting it again fetches it again; it is still one set.
    expect(await ok(admin.emotes.$post({ json: { link: SET } }))).toHaveLength(1)
  })

  it('uses a set only in its part of the year', async () => {
    expect(inSeason('', '', '07-01')).toBe(true)
    expect(inSeason('12-01', '01-06', '12-24')).toBe(true)
    expect(inSeason('12-01', '01-06', '01-03')).toBe(true)
    expect(inSeason('12-01', '01-06', '07-01')).toBe(false)
    expect(inSeason('03-01', '', '02-28')).toBe(false)

    const now = new Date()
    const day = (shift: number) => {
      const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() + shift)
      return `${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
    }

    const season = admin.emotes[':id']
    const [later] = await ok(season.$patch({ param: { id: SET }, json: { from: day(10), to: day(20) } }))

    expect(later.active).toBe(false)
    expect(await ok(visitor.api.public.emotes.$get())).toEqual({})
    const [current] = await ok(season.$patch({ param: { id: SET }, json: { from: day(-1), to: day(1) } }))

    expect(current.active).toBe(true)
    await refused(season.$patch({ param: { id: SET }, json: { from: '13-40', to: '' } }), 400)

    expect(await ok(season.$delete({ param: { id: SET } }))).toEqual([])
    expect(await ok(visitor.api.public.emotes.$get())).toEqual({})
  })
})
