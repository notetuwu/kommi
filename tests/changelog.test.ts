import { afterEach, describe, expect, it, vi } from 'vitest'
import { version } from '../package.json'
import { isNewer } from '../server/site/releases'
import { ok, refused, startSite } from './helpers'

const site = await startSite()
const artist = site.browser()

await artist.login()

const release = (tag: string, more = {}) => ({
  tag_name: tag,
  published_at: '2026-12-03T10:00:00Z',
  body: 'Notes',
  html_url: `https://github.com/notetuwu/kommi/releases/tag/${tag}`,
  draft: false,
  prerelease: false,
  ...more,
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

describe('the changelog', () => {
  it('compares versions by number', () => {
    expect(isNewer('1.10.0', '1.9.0')).toBe(true)
    expect(isNewer('1.1.0', '1.1.0')).toBe(false)
    expect(isNewer('1.9.9', '2.0.0')).toBe(false)
  })

  it('is only for accounts', async () => {
    await refused(site.browser().fetch('/admin/changelog'), 401)
  })

  it('works without GitHub, then lists versions newest first and asks only once', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')))
    const get = async () => ok(artist.api.admin.changelog.$get())

    expect(await get()).toEqual({ current: version, update: null, releases: null })

    vi.setSystemTime(Date.now() + 11 * 60_000)
    const list = [release('v1.0.0'), release('v99.0.0'), release('v100.0.0', { draft: true }), release('odd')]
    const github = vi.fn().mockImplementation(async () => Response.json(list))

    vi.stubGlobal('fetch', github)
    const { update, releases } = await get()

    expect(update).toBe('99.0.0')
    expect(releases?.map((r) => r.version)).toEqual(['99.0.0', '1.0.0'])
    await get()
    expect(github).toHaveBeenCalledTimes(1)
  })
})
