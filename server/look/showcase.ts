// The portfolio and the reviews, as the pages are sent them.
import type { Review, Showcase, ShowcaseMedia, TypeExample, Work } from '../../shared/types'
import { db } from '../core/db'
import type { Row } from '../core/http'
import { allGalleryTabs } from './gallery-tabs'

export const mapWork = (r: Row): Work => ({
  id: r.id,
  title: r.title,
  width: r.width,
  height: r.height,
  createdAt: r.created_at,
  sort: r.sort ?? 0,
  featured: !!r.featured,
  tab: r.tab_id ?? null,
})

export const mapMedia = (r: Row): ShowcaseMedia => ({
  id: r.id,
  title: r.title,
  kind: r.kind === 'video' ? 'video' : 'audio',
  createdAt: r.created_at,
  sort: r.sort ?? 0,
  featured: !!r.featured,
  tab: r.tab_id ?? null,
})

export const mapReview = (r: Row): Review => ({
  id: r.id,
  author: r.author,
  body: r.body,
  rating: r.rating,
  approved: !!r.approved,
  fromClient: r.commission_id !== null,
  createdAt: r.created_at,
})

/**
 * Which pieces of the portfolio: all of them; those on the front page (past work without a tab, and the
 * highlights); or those of the gallery page (in a tab, and not starred: a highlight is only a highlight).
 */
export type PieceSet = 'all' | 'front' | 'gallery'

const PIECES_IN: Record<PieceSet, string> = {
  all: '1 = 1',
  front: '(tab_id IS NULL OR featured = 1)',
  gallery: '(tab_id IS NOT NULL AND featured = 0)',
}

export function allWorks(set: PieceSet = 'all'): Work[] {
  const rows = db
    .prepare(`SELECT * FROM works WHERE example_of IS NULL AND ${PIECES_IN[set]} ORDER BY sort, id DESC`)
    .all() as Row[]

  return rows.map(mapWork)
}

export function allShowcaseMedia(set: PieceSet = 'all'): ShowcaseMedia[] {
  const rows = db.prepare(`SELECT * FROM showcase_media WHERE ${PIECES_IN[set]} ORDER BY sort, id DESC`).all() as Row[]

  return rows.map(mapMedia)
}

/** The example pictures of every commission type, by the type's id, oldest first. */
export function examplesByType(): Map<number, TypeExample[]> {
  const rows = db.prepare('SELECT * FROM works WHERE example_of IS NOT NULL ORDER BY sort, id').all() as Row[]
  const byType = new Map<number, TypeExample[]>()
  for (const r of rows)
    byType.set(r.example_of, [...(byType.get(r.example_of) ?? []), { id: r.id, width: r.width, height: r.height }])

  return byType
}

/** The place for a new piece: before everything else. */
export const firstPlace = () =>
  ((
    db
      .prepare(
        'SELECT MIN(s) AS s FROM (SELECT MIN(sort) AS s FROM works UNION ALL SELECT MIN(sort) FROM showcase_media)',
      )
      .get() as Row
  ).s ?? 0) - 1

export const showcase = (): Showcase => ({
  works: allWorks(),
  media: allShowcaseMedia(),
  tabs: allGalleryTabs(),
  reviews: db
    .prepare('SELECT * FROM reviews ORDER BY approved, id DESC')
    .all()
    .map((r) => mapReview(r as Row)),
})

/**
 * Moves one piece ("w12" or "m3") to just before another, or just behind it. Every piece is then numbered
 * anew in its order, so the move holds however many pieces there are and whatever places they had.
 */
export function movePiece(key: string, target: string, after: boolean): boolean {
  const pictures = db.prepare("SELECT 'w' || id AS key, sort, created_at FROM works WHERE example_of IS NULL").all()
  const media = db.prepare("SELECT 'm' || id AS key, sort, created_at FROM showcase_media").all()
  const inOrder = [...(pictures as Row[]), ...(media as Row[])]
    .sort((a, b) => a.sort - b.sort || String(b.created_at).localeCompare(String(a.created_at)))
    .map((row) => row.key as string)

  if (key === target || !inOrder.includes(key) || !inOrder.includes(target)) return false

  const next = inOrder.filter((each) => each !== key)

  next.splice(next.indexOf(target) + Number(after), 0, key)

  const setWork = db.prepare('UPDATE works SET sort = ? WHERE id = ?')
  const setMedia = db.prepare('UPDATE showcase_media SET sort = ? WHERE id = ?')

  db.transaction(() => {
    next.forEach((each, place) => {
      const update = each[0] === 'w' ? setWork : setMedia
      update.run(place, Number(each.slice(1)))
    })
  })()

  return true
}
