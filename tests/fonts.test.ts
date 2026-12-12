import { describe, expect, it } from 'vitest'
import { image, ok, refused, startSite } from './helpers'

const site = await startSite()
const artist = site.browser()

await artist.login()
const { admin } = artist.api
const settings = async () => (await ok(artist.api.public.site.$get())).settings

/** A file that begins like a WOFF2 font. Only the beginning is looked at; browsers check the rest themselves. */
const font = (name = 'Cute_Letters-Regular.woff2') =>
  new File([new Uint8Array([...new TextEncoder().encode('wOF2'), ...Array.from({ length: 60 }, (_, i) => i)])], name)

describe('fonts of the artist', () => {
  it('takes font files only, and names them after the file', async () => {
    await refused(admin.fonts.$post({ form: { images: [image()] } }), 400)

    const { look } = await ok(admin.fonts.$post({ form: { images: [font()] } }))

    expect(look.fonts).toEqual([{ key: look.fonts[0].key, name: 'Cute Letters-Regular', format: 'woff2' }])

    const served = await site.browser().fetch(`/public/font/${look.fonts[0].key}`)

    expect([served.status, served.headers.get('content-type')]).toEqual([200, 'font/woff2'])
  })

  it('uses an uploaded font for headings or text, and falls back once it is removed', async () => {
    const current = await settings()
    const [{ key }] = current.look.fonts
    const look = { ...current.look, headings: `own:${key}`, text: 'no-such-font' }
    const saved = await ok(admin.settings.$put({ json: { ...current, look } }))

    expect([saved.look.headings, saved.look.text]).toEqual([`own:${key}`, 'sans'])

    const picked = await ok(admin.settings.$put({ json: { ...saved, look: { ...saved.look, text: 'caveat' } } }))

    expect(picked.look.text).toBe('caveat')

    const after = await ok(admin.fonts[':key'].$delete({ param: { key } }))

    expect([after.look.fonts, after.look.headings, after.look.text]).toEqual([[], 'serif', 'caveat'])
    await refused(site.browser().fetch(`/public/font/${key}`), 404)
    await refused(admin.fonts[':key'].$delete({ param: { key } }), 404)
  })

  it('keeps the fonts when a background picture is changed', async () => {
    const { look } = await ok(admin.fonts.$post({ form: { images: [font('Second.woff2')] } }))

    await ok(admin.background.$post({ query: {}, form: { images: [image()] } }))
    await ok(admin.background.$delete({ query: {} }))

    expect((await site.browser().fetch(`/public/font/${look.fonts[0].key}`)).status).toBe(200)
  })
})

describe('a turned background picture', () => {
  it('is kept in whole degrees, at most half a turn either way', async () => {
    const current = await settings()
    const turn = async (backgroundRotate: unknown) =>
      (await ok(admin.settings.$put({ json: { ...current, look: { ...current.look, backgroundRotate } } }))).look
        .backgroundRotate

    expect([await turn(90.4), await turn(-400), await turn('sideways')]).toEqual([90, -180, -180])
  })
})
