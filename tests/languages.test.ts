import { describe, expect, it } from 'vitest'
import { ok, refused, startSite } from './helpers'

const site = await startSite()
const artist = site.browser()

await artist.login()
const { admin } = artist.api
const visitor = site.browser()
const language = admin.languages[':code']

describe('added languages', () => {
  it('keep only the texts the site has, and count them', async () => {
    const texts = { home: { hero: { open: 'Commandes ouvertes', nonsense: 'x' } }, invented: { key: 'y' } }
    const [fr] = await ok(language.$put({ param: { code: 'FR' }, json: { name: 'Français', texts } }))

    expect([fr.code, fr.name, fr.filled]).toEqual(['fr', 'Français', 1])
    expect(fr.total).toBeGreaterThan(100)
    expect(await ok(visitor.api.public.languages[':code'].$get({ param: { code: 'fr' } }))).toEqual({
      home: { hero: { open: 'Commandes ouvertes' } },
    })
    expect((await ok(visitor.api.public.site.$get())).languages).toEqual([{ code: 'fr', name: 'Français' }])
  })

  it('refuse a built-in language and a code that is not one', async () => {
    await refused(language.$put({ param: { code: 'de' }, json: { name: 'Deutsch', texts: {} } }), 400)
    await refused(language.$put({ param: { code: 'not a code' }, json: { name: 'X', texts: {} } }), 400)
  })

  it('can be removed', async () => {
    expect(await ok(language.$delete({ param: { code: 'fr' } }))).toEqual([])
    await refused(visitor.api.public.languages[':code'].$get({ param: { code: 'fr' } }), 404)
  })
})
