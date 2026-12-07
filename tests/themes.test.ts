import { describe, expect, it } from 'vitest'
import { STANDARD_DARK, STANDARD_LIGHT } from '../shared/look'
import { contrast, linkColour, READABLE } from '../src/look/contrast'
import { readableText } from '../src/look/suggest'
import { ok, refused, startSite } from './helpers'

const site = await startSite()
const artist = site.browser()

await artist.login()
const { admin } = artist.api
const look = { colours: 'custom', light: STANDARD_LIGHT, dark: STANDARD_DARK, accentDark: '' }

describe('saved themes', () => {
  it('are only for accounts', async () => {
    await refused(site.browser().fetch('/admin/themes'), 401)
  })

  it('keeps the usable ones, once per name', async () => {
    expect(await ok(admin.themes.$get())).toEqual([])

    const themes = [
      { name: '  Spring  ', accent: '#AABBCC', look: { ...look, light: { ...STANDARD_LIGHT, link: 'red' } } },
      { name: 'spring', accent: '#000000', look },
      { name: 'No colour', accent: 'blue', look },
      { name: '', accent: '#000000', look },
      'nonsense',
    ]

    const saved = await ok(admin.themes.$put({ json: { themes } }))

    expect(saved).toEqual([{ name: 'Spring', accent: '#aabbcc', look }])
    expect(await ok(admin.themes.$get())).toEqual(saved)
  })
})

describe('colours that are worked out', () => {
  it('keeps links readable when the accent is not', () => {
    const pale = { ...STANDARD_LIGHT, background: '#e8c5f3', surface: '#a37ec4', ink: '#000000' }
    const link = linkColour('#ffffff', pale, 'light')
    expect(contrast(link, pale.surface)).toBeGreaterThanOrEqual(READABLE)
    // An accent that already reads well is only mixed with a little of the text colour, as before.
    expect(linkColour('#b8456b', STANDARD_LIGHT, 'light')).toBe('#963c5b')
  })

  it('suggests a text colour that can be read', () => {
    const page = { ...STANDARD_LIGHT, background: '#e8c5f3', surface: '#a37ec4', ink: '#b090c0' }
    expect(contrast(readableText(page), page.surface)).toBeGreaterThanOrEqual(READABLE)
  })
})
