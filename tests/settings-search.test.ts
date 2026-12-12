import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { searchPlaces } from '../src/pages/admin/settings/search/match'
import { PLACES } from '../src/pages/admin/settings/search/places'

const admin = path.join(import.meta.dirname, '../src/pages/admin')
const settings = path.join(admin, 'settings')

/** Where the cards of each tab are written. */
const SOURCES: Record<string, string[]> = {
  general: ['settings/general', 'settings/Cards.tsx'],
  offers: ['settings/offers', 'settings/stages'],
  page: ['settings/page'],
  appearance: ['settings/look'],
  loyalty: ['settings/loyalty'],
  connections: ['settings/connections'],
  emails: ['settings/Cards.tsx', 'Emails.tsx'],
  spam: ['settings/spam', 'Spam.tsx'],
  accounts: ['Accounts.tsx', 'TwoFactor.tsx', 'settings/Cards.tsx'],
  data: ['settings/data'],
  news: ['settings/news'],
}

const read = (place: string): string => {
  const full = path.join(admin, place)
  if (!fs.statSync(full).isDirectory()) return fs.readFileSync(full, 'utf8')

  const files = fs.readdirSync(full).filter((name) => name.endsWith('.tsx'))

  return files.map((name) => fs.readFileSync(path.join(full, name), 'utf8')).join('\n')
}

const tabKeys = [...fs.readFileSync(path.join(settings, 'tabs.ts'), 'utf8').matchAll(/key: '([a-z]+)'/g)].map(
  (found) => found[1],
)

/** A heading reads `<Icon /> Title`, or the title is passed in as text. */
const shown = (source: string, title: string) =>
  [`/> ${title}\n`, `"${title}"`, `'${title}'`, `{"${title}"}`].some((form) => source.includes(form))

/** Cards on the page of one commission type, which the search leads to through "Commission types". */
const ONE_TYPE = ['Details', 'Examples', 'Questions', 'Extras']

const label = (tab: string) => tab

describe('the settings search', () => {
  it('only points at tabs that exist', () => {
    expect(tabKeys.length).toBeGreaterThan(5)
    for (const place of PLACES) expect(tabKeys, place.card).toContain(place.tab)
  })

  it('knows where every tab is written', () => {
    for (const tab of tabKeys) expect(SOURCES[tab], tab).toBeDefined()
  })

  it('only points at card headings that exist on their tab', () => {
    const missing = PLACES.filter((place) => !shown(SOURCES[place.tab].map(read).join('\n'), place.card))

    expect(missing.map((place) => `${place.tab}: ${place.card}`)).toEqual([])
  })

  it('finds settings by other words, in any order and any case', () => {
    const first = (query: string) => searchPlaces(query, label)[0]

    expect(first('font')?.card).toBe('Fonts')
    expect(first('rotate')?.card).toBe('Background picture')
    expect(first('SMTP')?.card).toBe('Email')
    expect(first('stripe')?.tab).toBe('connections')
    expect(first('mode dark')?.name).toBe('Light or dark')
    expect(first('slots')?.card).toBe('Slots and waitlist')
    expect(first('captcha')?.card).toBeDefined()
    expect(first('backup')?.card).toBe('Download your data')
    expect(first('licence')?.card).toBe('Usage rights')
    expect(searchPlaces('nothing like this', label)).toEqual([])
  })

  it('has something for every card on every tab', () => {
    // Cards.tsx holds cards of three tabs, so a heading only needs to be indexed under one of them.
    const indexed = new Set(PLACES.map((place) => place.card))
    const source = Object.values(SOURCES).flat().map(read).join('\n')
    const headings = [...source.matchAll(/<h3[^>]*>\s*<[A-Z]\w*[^>]*\/> ([^\n{<]+)\n/g)].map((found) => found[1])
    const unindexed = headings.filter((title) => !indexed.has(title) && !ONE_TYPE.includes(title))

    expect(unindexed).toEqual([])
  })
})
