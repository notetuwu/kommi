import { describe, expect, it } from 'vitest'
import { brandOf, cleanLinks } from '../shared/links'
import { image, ok, refused, startSite } from './helpers'

const site = await startSite()
const artist = site.browser()

await artist.login()
const { admin } = artist.api
const visitor = site.browser()
const settings = async () => (await ok(artist.api.public.site.$get())).settings
const saveLinks = async (links: unknown) =>
  (await ok(admin.settings.$put({ json: { ...(await settings()), links } }))).links

describe('link buttons', () => {
  it('keeps only addresses a link can use, tidied', async () => {
    const saved = await saveLinks([
      { label: 'Shop', url: 'https://shop.example.com/me', icon: 'shop' },
      { label: 'Site', url: 'example.com/me', icon: 'globe' },
      { label: 'Mail', url: 'me@example.com', icon: 'mail' },
      { label: 'Write', url: 'mailto:hi@example.com', icon: 'no-such-icon' },
      { label: 'Bad', url: 'javascript:alert(1)', icon: 'link' },
      { label: 'Odd', url: 'ftp://example.com', icon: 'link' },
      { label: 'Nothing', url: '', icon: 'link' },
      { label: '', url: 'http://plain.example.org/', icon: 'own:zzz' },
    ])

    expect(saved).toEqual([
      { label: 'Shop', url: 'https://shop.example.com/me', icon: 'shop' },
      { label: 'Site', url: 'https://example.com/me', icon: 'globe' },
      { label: 'Mail', url: 'mailto:me@example.com', icon: 'mail' },
      { label: 'Write', url: 'mailto:hi@example.com', icon: '' },
      { label: 'plain.example.org', url: 'http://plain.example.org/', icon: '' },
    ])
  })

  it('keeps at most twelve, with short words', async () => {
    const many = Array.from({ length: 20 }, (_, at) => ({
      label: `Link ${at} ${'x'.repeat(60)}`,
      url: `site${at}.example`,
    }))
    const saved = await saveLinks(many)

    expect(saved).toHaveLength(12)
    expect(saved[0].label).toHaveLength(40)
    expect(saved[11].url).toBe('https://site11.example')
  })

  it('keeps the links when they are not sent', async () => {
    await saveLinks([{ label: 'Shop', url: 'shop.example.com', icon: 'shop' }])
    const { links: _links, ...rest } = await settings()

    expect((await ok(admin.settings.$put({ json: rest }))).links).toHaveLength(1)
  })

  it('reach visitors with the rest of the page', async () => {
    const { settings: shown } = await ok(visitor.api.public.site.$get())

    expect(shown.links).toEqual([{ label: 'Shop', url: 'https://shop.example.com', icon: 'shop' }])
  })
})

describe('an icon of your own', () => {
  it('is uploaded, and served to everyone as a small picture', async () => {
    const { key } = await ok(admin['link-icon'].$post({ form: { images: [image()] } }))
    const picture = await visitor.fetch(`/public/link-icon/${key}`)

    expect(picture.status).toBe(200)
    expect(picture.headers.get('content-type')).toBe('image/webp')
    expect(picture.headers.get('cache-control')).toContain('immutable')
    expect((await saveLinks([{ label: 'Mine', url: 'example.com', icon: `own:${key}` }]))[0].icon).toBe(`own:${key}`)
  })

  it('is kept when the background picture changes', async () => {
    const { key } = await ok(admin['link-icon'].$post({ form: { images: [image()] } }))
    await saveLinks([{ label: 'Mine', url: 'example.com', icon: `own:${key}` }])

    await ok(admin.background.$post({ query: {}, form: { images: [image()] } }))
    await ok(admin.background.$delete({ query: {} }))

    expect((await visitor.fetch(`/public/link-icon/${key}`)).status).toBe(200)
  })

  it('is only uploaded by the artist, and only served when it exists', async () => {
    await refused(visitor.api.admin['link-icon'].$post({ form: { images: [image()] } }), 401)
    await refused(visitor.fetch('/public/link-icon/0123456789abcdef'), 404)
    await refused(visitor.fetch('/public/link-icon/..%2Fsecret'), 404)
  })
})

describe('logos of well-known sites', () => {
  it('knows a site by its address, and keeps its logo as an icon', async () => {
    expect([
      brandOf('instagram.com/mika'),
      brandOf('https://www.twitter.com/mika'),
      brandOf('mika.bsky.app'),
      brandOf('https://linktr.ee/mika'),
      brandOf('notinstagram.com/mika'),
      brandOf('mika@example.com'),
    ]).toEqual(['instagram', 'x', 'bluesky', 'linktree', '', ''])

    const links = [
      { label: 'Bluesky', url: 'bsky.app/profile/mika', icon: 'bluesky' },
      { label: 'Odd', url: 'example.com', icon: 'no-such-site' },
    ]

    expect(cleanLinks(links).map((link) => link.icon)).toEqual(['bluesky', ''])
  })
})
