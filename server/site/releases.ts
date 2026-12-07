// The published versions of Kommi, read from GitHub for the changelog in the dashboard.
import { z } from 'zod'
import { version } from '../../package.json'
import type { Changelog, Release } from '../../shared/releases'
import { MIN } from '../core/config'

const ADDRESS = 'https://api.github.com/repos/notetuwu/kommi/releases?per_page=30'
/** GitHub allows 60 questions an hour, so an answer is kept for a while. After a problem it is asked again sooner. */
const KEEP = 6 * 60 * MIN
const RETRY = 10 * MIN

const answer = z.array(
  z.object({
    tag_name: z.string(),
    published_at: z.string().nullable(),
    body: z.string().nullable(),
    html_url: z.string().startsWith('https://github.com/'),
    draft: z.boolean(),
    prerelease: z.boolean(),
  }),
)

const parts = (v: string) => v.split('.').map(Number)

/** Whether version a came after version b: 1.10.0 is newer than 1.9.0. */
export function isNewer(a: string, b: string): boolean {
  const [left, right] = [parts(a), parts(b)]
  const at = left.findIndex((part, i) => part !== (right[i] ?? 0))

  return at >= 0 && left[at] > (right[at] ?? 0)
}

async function load(): Promise<Release[]> {
  const res = await fetch(ADDRESS, {
    headers: { Accept: 'application/vnd.github+json' },
    signal: AbortSignal.timeout(8000),
  })

  if (!res.ok) throw new Error(`GitHub answered with error ${res.status}.`)

  return answer
    .parse(await res.json())
    .filter((r) => !r.draft && !r.prerelease && /^v\d+\.\d+\.\d+$/.test(r.tag_name))
    .map((r) => ({
      version: r.tag_name.slice(1),
      date: r.published_at,
      notes: (r.body ?? '').replace(/\r\n/g, '\n').slice(0, 20_000),
      url: r.html_url,
    }))
    .sort((a, b) => (isNewer(a.version, b.version) ? -1 : 1))
}

let known: Release[] | null = null
let askAgain = 0
let asking: Promise<void> | null = null

async function refresh(): Promise<void> {
  try {
    known = await load()
    askAgain = Date.now() + KEEP
  } catch (error) {
    console.error('The changelog could not be loaded:', error instanceof Error ? error.message : error)
    askAgain = Date.now() + RETRY
  }
}

export async function changelog(): Promise<Changelog> {
  if (Date.now() >= askAgain) {
    asking ??= refresh().finally(() => {
      asking = null
    })
    await asking
  }

  const newest = known?.[0]

  return {
    current: version,
    update: newest && isNewer(newest.version, version) ? newest.version : null,
    releases: known,
  }
}
