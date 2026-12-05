import { describe, expect, it } from 'vitest'
import { image, ok, startSite } from './helpers'

const site = await startSite()
const { withPreview } = await import('../server/embed')
const page = '<html><head><title>Commissions</title></head><body></body></html>'
const preview = () => withPreview(page, 'https://art.example')

describe('the link preview', () => {
  it('stays out of the way until the site is set up', () => {
    expect(preview()).toBe(page)
  })

  it('shows the name, the tagline, the state and the newest picture', async () => {
    const artist = site.browser()
    await artist.login()
    const { admin } = artist.api
    const { settings } = await ok(artist.api.public.site.$get())
    await ok(admin.settings.$put({ json: { ...settings, artistName: 'A "$&" <b>', tagline: 'Cats & dogs' } }))

    const before = preview()
    expect(before).toContain('<title>A &#34;$&#38;&#34; &#60;b&#62; · Commissions</title>')
    expect(before).toContain('<meta property="og:description" content="Cats &#38; dogs Commissions: open." />')
    expect(before).toContain('<meta name="theme-color" content="#3f8f6b" />')
    expect(before).not.toContain('og:image')

    const { works } = await ok(admin.works.$post({ form: { title: 'Sample', images: [image()] } }))
    const after = preview()
    expect(after).toContain(`content="https://art.example/api/public/works/${works[0].id}/image"`)
    expect(after).toContain('<meta name="twitter:card" content="summary_large_image" />')
  })

  it("sends the site's own icon with the page, so the built-in one never shows first", async () => {
    const tab = '<html><head><link rel="icon" type="image/svg+xml" href="/favicon.svg" /><title>x</title></head></html>'
    const artist = site.browser()
    await artist.login()
    const { look } = await ok(artist.api.admin.icon.$post({ form: { images: [image()] } }))
    const sent = withPreview(tab, 'https://art.example')
    expect(sent).toContain(`<link rel="icon" type="image/png" href="/api/public/icon/${look.icon}" />`)
    expect(sent).not.toContain('favicon.svg')
  })
})
