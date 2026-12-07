import { describe, expect, it } from 'vitest'
import { ok, startSite } from './helpers'

const site = await startSite()
const artist = site.browser()

await artist.login()
const settings = async () => (await ok(artist.api.public.site.$get())).settings

describe('the example card on the home page', () => {
  it('takes its own stage and words, and keeps them when other settings are saved', async () => {
    const demo = { status: 'finishing', tag: '  Almost done ', title: 'Your plushie', text: 'Sewn by hand.' }
    const saved = await ok(artist.api.admin.settings.$put({ json: { ...(await settings()), demo } }))
    expect(saved.demo).toEqual({
      status: 'finishing',
      tag: 'Almost done',
      title: 'Your plushie',
      text: 'Sewn by hand.',
    })

    const odd = await ok(
      artist.api.admin.settings.$put({ json: { ...(await settings()), demo: { ...saved.demo, status: 'nonsense' } } }),
    )

    expect(odd.demo.status).toBe('finishing')
    const { demo: _demo, ...rest } = await settings()

    expect((await ok(artist.api.admin.settings.$put({ json: rest }))).demo).toEqual(saved.demo)
  })
})
