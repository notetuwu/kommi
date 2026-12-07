// The stream view: layouts for OBS, and the live values shown in them.
import { randomBytes } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'
import {
  ACTIVE,
  ownStageName,
  pipelineOf,
  type StreamAdmin,
  type StreamData,
  type StreamLayout,
  type StreamLayoutEntry,
  WORK_STAGES,
} from '../shared/types'
import { takesRequests } from './away'
import { DATA_DIR, db } from './db'
import { fail } from './errors'
import type { Row } from './http'
import { checkQuota, decode } from './images'
import { processFor } from './processes'
import { newToken } from './security'
import { firstName, getSettings } from './settings'
import { availability } from './slots'
import { currentId, inOrder, streamQueue } from './stream-queue'

const DIR = path.join(DATA_DIR, 'uploads', 'stream')
fs.mkdirSync(DIR, { recursive: true })
export const streamImagePath = (name: string) => path.join(DIR, `${name}.webp`)
const MAX_IMAGES = 100

/** Stores a picture for a layout and returns its name. */
export async function storeStreamImage(file: File): Promise<string> {
  if (fs.readdirSync(DIR).length >= MAX_IMAGES) return fail(400, `There can be up to ${MAX_IMAGES} stream pictures.`)
  const { input } = await decode(file)
  const data = await sharp(input, { limitInputPixels: 60_000_000 })
    .rotate()
    .resize(1920, 1920, { fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 88 })
    .toBuffer()
  checkQuota(data.length)
  const name = randomBytes(16).toString('hex')
  fs.writeFileSync(streamImagePath(name), data)
  return name
}

const DAY = 86_400_000
/** Removes pictures no layout uses any more. New ones are left alone: their layout may not be saved yet. */
function sweepImages() {
  const all = (db.prepare('SELECT layout FROM stream_layouts').all() as Row[]).map((r) => r.layout as string).join()
  for (const file of fs.readdirSync(DIR)) {
    const full = path.join(DIR, file)
    if (!all.includes(file.replace('.webp', '')) && Date.now() - fs.statSync(full).mtimeMs > DAY) fs.rmSync(full)
  }
}

// ---- Layouts ---------------------------------------------------------------------------

/** What blocks saved by an earlier version do not have yet. */
const ADDED = {
  name: '',
  group: '',
  locked: false,
  source: 'all',
  left: '{place}. {client}',
  right: '{status}',
} as const

function storedLayout(json: string): StreamLayout {
  const layout = JSON.parse(json) as StreamLayout
  return {
    ...{ groups: [], words: {} },
    ...layout,
    blocks: layout.blocks.map((block) => ({ ...ADDED, ...block })),
  }
}

const entry = (r: Row): StreamLayoutEntry => ({
  // Layouts saved before there were other shapes are widescreen.
  ...{ width: 1920, height: 1080 },
  ...storedLayout(r.layout),
  id: r.id,
  name: r.name,
  token: r.token,
})

export const allLayouts = (): StreamLayoutEntry[] =>
  (db.prepare('SELECT * FROM stream_layouts ORDER BY id').all() as Row[]).map(entry)

export function layoutByToken(token: string): StreamLayoutEntry | null {
  if (!/^[A-Za-z0-9_-]{43}$/.test(token)) return null
  const row = db.prepare('SELECT * FROM stream_layouts WHERE token = ?').get(token) as Row | undefined
  return row ? entry(row) : null
}

export function addLayout(name: string, layout: StreamLayout): number {
  const result = db
    .prepare('INSERT INTO stream_layouts (name, token, layout) VALUES (?, ?, ?)')
    .run(name, newToken(), JSON.stringify(layout))
  return Number(result.lastInsertRowid)
}

export function saveLayout(id: number, name: string, layout: StreamLayout): boolean {
  const { changes } = db
    .prepare('UPDATE stream_layouts SET name = ?, layout = ? WHERE id = ?')
    .run(name, JSON.stringify(layout), id)
  sweepImages()
  return changes > 0
}

export function removeLayout(id: number) {
  db.prepare('DELETE FROM stream_layouts WHERE id = ?').run(id)
  sweepImages()
}

/** A new address; the old one stops working. */
export const renewLayout = (id: number) =>
  db.prepare('UPDATE stream_layouts SET token = ? WHERE id = ?').run(newToken(), id)

// ---- Live values -----------------------------------------------------------------------

/** The newest preview picture of a commission, if the artist allowed showing it. */
const previewOf = (id: number): number | null =>
  (
    db
      .prepare(
        `SELECT ui.id FROM update_images ui JOIN updates u ON u.id = ui.update_id JOIN commissions c ON c.id = u.commission_id
         WHERE c.id = ? AND c.stream_show = 1 AND u.author = 'artist' ORDER BY ui.id DESC LIMIT 1`,
      )
      .get(id) as Row | undefined
  )?.id ?? null

/** The picture shown right now, and no other: the address of a layout opens nothing else. */
export function shownPreview(imageId: number): string | null {
  const picked = pickCurrent()
  if (!picked || previewOf(picked.id) !== imageId) return null
  return (db.prepare('SELECT file_key FROM update_images WHERE id = ?').get(imageId) as Row).file_key
}

const running = (): Row[] =>
  db
    .prepare(
      `SELECT id, client_name, type_name, title, status, stream_show, COALESCE(worked_at, created_at) AS worked_at FROM commissions
       WHERE status IN (${ACTIVE.map(() => '?').join(',')}) ORDER BY id`,
    )
    .all(...ACTIVE) as Row[]

function pickCurrent(rows: Row[] = running()): Row | null {
  const picked = rows.find((r) => r.id === currentId())
  if (picked) return picked
  const started = rows.filter((r) => r.status !== 'queued')
  return started.sort((a, b) => String(b.worked_at).localeCompare(a.worked_at))[0] ?? null
}

export function streamData(site: string): StreamData {
  const settings = getSettings()
  const { slotsLeft, full } = availability(settings)
  const rows = running()
  const current = pickCurrent(rows)
  // The stages shown are those of the commission being worked on.
  const { steps } = processFor(current?.type_name ?? '', settings)
  /** Without permission, only the type is shown. */
  const named = (r: Row) => (r.stream_show ? (r.title as string) : r.type_name || 'Commission')
  return {
    artist: settings.artistName,
    stages: pipelineOf(steps, current?.status),
    names: Object.fromEntries(
      WORK_STAGES.map((stage) => [stage, ownStageName(stage, steps)]).filter(([, name]) => name),
    ),
    open: takesRequests(settings) && !full,
    slotsLeft,
    site,
    current: current && {
      title: named(current),
      client: current.stream_show ? firstName(current.client_name) : '',
      typeName: current.type_name,
      status: current.status,
      previewId: previewOf(current.id),
    },
    queue: inOrder(rows).map((r) => ({
      title: named(r),
      client: r.stream_show ? firstName(r.client_name) : r.type_name || 'Commission',
      typeName: r.type_name || 'Commission',
      status: r.status,
      current: r.id === current?.id,
    })),
  }
}

export function streamAdmin(site: string): StreamAdmin {
  const current = pickCurrent()
  return {
    layouts: allLayouts(),
    currentId: currentId(),
    preview: !current ? 'nothing' : !current.stream_show ? 'hidden' : previewOf(current.id) ? 'ok' : 'empty',
    showing: current && { id: current.id, title: current.title },
    queue: streamQueue(),
    data: streamData(site),
  }
}
