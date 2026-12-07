import { describe, expect, it } from 'vitest'
import { image, ok, refused, startSite } from './helpers'

const site = await startSite()
const artist = site.browser()

await artist.login()
const { admin } = artist.api
const settings = async () => (await ok(artist.api.public.site.$get())).settings
const upload = () => ({ images: [image()] })

describe('settings', () => {
  it('tidies up what is typed in', async () => {
    const saved = await ok(
      admin.settings.$put({
        json: { ...(await settings()), artistName: 'Smoke Test', paypalMe: 'https://paypal.me/smoke' },
      }),
    )

    expect([saved.artistName, saved.paypalMe]).toEqual(['Smoke Test', 'smoke'])
  })

  it('keeps the look when only other settings are sent', async () => {
    const before = await settings()
    const { look: _look, ...rest } = before
    expect((await ok(admin.settings.$put({ json: rest }))).look).toEqual(before.look)
  })

  it('never shows technical wording for a value of the wrong kind', async () => {
    const res = await artist.fetch('/admin/settings', {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ bio: null }),
    })

    expect([res.status, await res.json()]).toEqual([400, { error: 'Invalid request.' }])
  })

  it('adds, changes and removes a commission type', async () => {
    const type = (await ok(admin.types.$post({ json: { name: 'Bust', description: '', price: 3000 } }))).find(
      (entry) => entry.name === 'Bust',
    )
    const id = String(type?.id)
    const edited = (
      await ok(
        admin.types[':id'].$patch({
          param: { id },
          json: { name: 'Bust', description: 'Head and shoulders', price: 3500 },
        }),
      )
    ).find((entry) => entry.name === 'Bust')

    expect([edited?.description, edited?.price]).toEqual(['Head and shoulders', 3500])
    expect((await ok(admin.types[':id'].$delete({ param: { id } }))).map((entry) => entry.name)).not.toContain('Bust')
  })

  it('shows gallery pictures to everyone', async () => {
    const showcase = await ok(admin.works.$post({ form: { title: 'Sample', ...upload() } }))
    const id = String(showcase.works[0].id)
    expect((await artist.api.public.works[':id'].image.$get({ param: { id }, query: {} })).status).toBe(200)
    await ok(admin.works[':id'].$delete({ param: { id } }))
  })

  it('shows a review the artist added', async () => {
    await ok(admin.reviews.$post({ json: { author: 'Sam', body: 'Great to work with.', rating: 5 } }))
    expect((await ok(artist.api.public.site.$get())).reviews).toHaveLength(1)
  })
})

describe('appearance', () => {
  it('keeps sensible values and drops the rest', async () => {
    const current = await settings()
    const look = {
      ...current.look,
      scheme: 'nonsense',
      colours: 'custom',
      dark: { background: '#101010', surface: 'nonsense' },
      accentDark: '#ABCDEF',
      buttons: 'match',
      veil: 500,
    }

    const saved = await ok(admin.settings.$put({ json: { ...current, heroTitle: 'Hello', look } }))
    expect([
      saved.look.scheme,
      saved.look.colours,
      saved.look.light.surface,
      saved.look.accentDark,
      saved.look.buttons,
      saved.look.veil,
      saved.heroTitle,
    ]).toEqual(['auto', 'custom', '#ffffff', '#abcdef', 'match', 95, 'Hello'])

    expect(saved.look.dark).toEqual({
      background: '#101010',
      surface: '#1e1a23',
      ink: '#f2edf5',
      link: '',
      muted: '',
      line: '',
      glow: '',
    })
  })

  it('keeps one background picture per mode', async () => {
    const light = (await ok(admin.background.$post({ query: {}, form: upload() }))).look.backgroundImage
    const both = (await ok(admin.background.$post({ query: { mode: 'dark' }, form: upload() }))).look

    expect(light).toMatch(/^[a-f0-9]{16}$/)
    expect(both.backgroundImageDark).toMatch(/^[a-f0-9]{16}$/)
    expect(both.backgroundImage).toBe(light)
    const picture = (key: string) => artist.api.public.background[':key'].$get({ param: { key } })

    expect((await picture(light)).status).toBe(200)

    // Removing one leaves the other alone.
    const withoutLight = (await ok(admin.background.$delete({ query: {} }))).look

    expect([withoutLight.backgroundImage, withoutLight.backgroundImageDark]).toEqual(['', both.backgroundImageDark])
    await refused(picture(light), 404)
    expect((await picture(both.backgroundImageDark)).status).toBe(200)
    expect((await ok(admin.background.$delete({ query: { mode: 'dark' } }))).look.backgroundImageDark).toBe('')
  })

  it('keeps the app icon through other changes', async () => {
    const withIcon = await ok(admin.icon.$post({ form: upload() }))
    const key = withIcon.look.icon

    expect(key).toMatch(/^[a-f0-9]{16}$/)
    // Saving the settings cannot change it: only uploading and removing can.
    const saved = await ok(admin.settings.$put({ json: { ...withIcon, look: { ...withIcon.look, icon: '' } } }))

    expect(saved.look.icon).toBe(key)
    const icon = () => artist.api.public.icon[':key'].$get({ param: { key } })

    expect((await icon()).status).toBe(200)
    expect((await ok(admin.icon.$delete())).look.icon).toBe('')
    await refused(icon(), 404)
  })

  it('offers everything as one download', async () => {
    const zip = new Uint8Array(await (await admin.export.$get()).arrayBuffer())
    expect(String.fromCharCode(zip[0], zip[1])).toBe('PK')
  })
})
