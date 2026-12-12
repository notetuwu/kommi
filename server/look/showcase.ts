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

export const mapReview = (r: Row): Review => ({
  id: r.id,
  author: r.author,
  body: r.body,
  rating: r.rating,
  approved: !!r.approved,
  fromClient: r.commission_id !== null,
  createdAt: r.created_at,
})

export const allWorks = () =>
  db
    .prepare('SELECT * FROM works WHERE example_of IS NULL ORDER BY sort, id DESC')
    .all()
    .map((r) => mapWork(r as Row))

export const allShowcaseMedia = (): ShowcaseMedia[] =>
  (db.prepare('SELECT * FROM showcase_media ORDER BY sort, id DESC').all() as Row[]).map((r) => ({
    id: r.id,
    title: r.title,
    kind: r.kind === 'video' ? 'video' : 'audio',
    createdAt: r.created_at,
    sort: r.sort ?? 0,
    featured: !!r.featured,
    tab: r.tab_id ?? null,
  }))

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
