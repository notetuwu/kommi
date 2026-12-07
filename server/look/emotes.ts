// 7TV emotes: an artist connects one emote set, and the names of its emotes turn into small pictures
// wherever text is shown. The list and the pictures are fetched by the server and handed out from here,
// so a visitor's browser never talks to 7TV.
import fs from 'node:fs'
import path from 'node:path'
import { type EmoteMap, type EmoteSet, inSeason, MAX_EMOTE_SETS, MAX_EMOTES } from '../../shared/types'
import { DATA_DIR, db } from '../core/db'
import { fail } from '../core/errors'
import type { Row } from '../core/http'

const DIR = path.join(DATA_DIR, 'uploads', 'emotes')
const ID = /^[0-9A-Za-z]{20,40}$/
const API = 'https://7tv.io/v3'
const CDN = 'https://cdn.7tv.app/emote'

type Stored = Omit<EmoteSet, 'active'>

function stored(): Stored[] {
  const row = db.prepare("SELECT value FROM settings WHERE key = 'emotes'").get() as Row | undefined
  try {
    const value = row ? JSON.parse(row.value) : []
    return Array.isArray(value) ? (value as Stored[]) : []
  } catch {
    return []
  }
}

function keep(sets: Stored[]) {
  db.prepare(
    "INSERT INTO settings (key, value) VALUES ('emotes', ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value",
  ).run(JSON.stringify(sets))
}

const today = () => {
  const now = new Date()
  return `${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
}

/** Every connected set, for the settings. */
export const emoteSets = (): EmoteSet[] =>
  stored().map((set) => ({ ...set, active: inSeason(set.from, set.to, today()) }))

/**
 * The emotes in use today, from every set that is in season. Where two sets have an emote of the same
 * name, the one set for part of the year wins over the one used all year.
 */
export function emoteMap(): EmoteMap {
  const active = emoteSets().filter((set) => set.active)
  const allYear = (set: EmoteSet) => !set.from && !set.to

  return Object.assign(
    {},
    ...active.filter(allYear).map((s) => s.emotes),
    ...active.filter((s) => !allYear(s)).map((s) => s.emotes),
  )
}

async function ask(address: string): Promise<Row> {
  const res = await fetch(address, {
    signal: AbortSignal.timeout(10_000),
    headers: { accept: 'application/json' },
  }).catch(() => fail(503, '7TV could not be reached. Try again in a moment.'))

  if (!res.ok) return fail(400, 'No emote set was found there. Check the link.')

  return (await res.json()) as Row
}

/**
 * Fetches an emote set and adds it, or fetches it again when it is already connected. Takes the link to
 * an emote set or to a 7TV profile (whose active set is used), or the bare id of a set.
 */
export async function connectEmotes(link: string): Promise<EmoteSet[]> {
  const text = link.trim()
  const user = /\/users\/([0-9A-Za-z]+)/.exec(text)?.[1]
  let id = /\/emote-sets\/([0-9A-Za-z]+)/.exec(text)?.[1] ?? (user ? '' : text)
  if (user) {
    if (!ID.test(user)) return fail(400, 'That does not look like a 7TV link.')
    const profile = await ask(`${API}/users/${user}`)
    const connections = Array.isArray(profile.connections) ? (profile.connections as Row[]) : []
    id = String(connections.find((c) => typeof c.emote_set_id === 'string')?.emote_set_id ?? '')
  }

  if (!ID.test(id)) return fail(400, 'That does not look like a 7TV link. Paste the address of an emote set.')
  const sets = stored()
  const known = sets.find((set) => set.id === id)
  if (!known && sets.length >= MAX_EMOTE_SETS) return fail(400, `There can be up to ${MAX_EMOTE_SETS} emote sets.`)

  const set = await ask(`${API}/emote-sets/${id}`)
  const emotes: EmoteMap = {}
  for (const emote of (Array.isArray(set.emotes) ? (set.emotes as Row[]) : []).slice(0, MAX_EMOTES)) {
    // Names are single words; the id is the name of the picture on 7TV's servers.
    if (typeof emote.name === 'string' && /^\S{1,60}$/.test(emote.name) && ID.test(String(emote.id)))
      emotes[emote.name] = String(emote.id)
  }

  const next: Stored = {
    id,
    name: String(set.name ?? 'Emote set').slice(0, 80),
    count: Object.keys(emotes).length,
    fetchedAt: new Date().toISOString(),
    from: known?.from ?? '',
    to: known?.to ?? '',
    emotes,
  }

  keep(known ? sets.map((other) => (other.id === id ? next : other)) : [...sets, next])

  return emoteSets()
}

/** Sets the part of the year a set is used in. Both empty means all year. */
export function setEmoteSeason(id: string, from: string, to: string): EmoteSet[] {
  const sets = stored()
  if (!sets.some((set) => set.id === id)) return fail(404, 'Emote set not found.')
  keep(sets.map((set) => (set.id === id ? { ...set, from, to } : set)))

  return emoteSets()
}

export function removeEmotes(id: string): EmoteSet[] {
  const sets = stored().filter((set) => set.id !== id)
  keep(sets)
  // The pictures are fetched again when they are next needed.
  if (!sets.length) fs.rmSync(DIR, { recursive: true, force: true })

  return emoteSets()
}

/** In flight, so two visitors asking for the same new emote fetch it once. */
const fetching = new Map<string, Promise<Buffer>>()

/** One emote's picture, kept on disk after the first time. Only emotes of the connected sets are handed out. */
export async function emotePicture(id: string): Promise<Buffer> {
  if (!ID.test(id) || !stored().some((set) => Object.values(set.emotes).includes(id))) return fail(404, 'Not found.')
  const file = path.join(DIR, `${id}.webp`)
  if (fs.existsSync(file)) return fs.promises.readFile(file)
  let job = fetching.get(id)
  if (!job) {
    job = (async () => {
      const res = await fetch(`${CDN}/${id}/2x.webp`, { signal: AbortSignal.timeout(10_000) })
      const data = Buffer.from(await res.arrayBuffer())
      if (!res.ok || !res.headers.get('content-type')?.startsWith('image/') || data.length > 2_000_000)
        throw new Error('no picture')

      fs.mkdirSync(DIR, { recursive: true })
      fs.writeFileSync(file, data)

      return data
    })().finally(() => fetching.delete(id))

    fetching.set(id, job)
  }

  return job.catch(() => fail(404, 'Not found.'))
}
