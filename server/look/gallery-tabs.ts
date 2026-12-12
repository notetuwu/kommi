// The tabs of the gallery page (fanart, personal work, commissions...) and which piece is in which.
// A piece without a tab is past work on the front page instead.
import { MAX_GALLERY_TABS } from '../../shared/schemas/showcase'
import type { GalleryTab } from '../../shared/types'
import { db } from '../core/db'
import { fail } from '../core/errors'
import type { Row } from '../core/http'
import { removeFile } from '../files/files'
import { removeImage } from '../files/images'

export const allGalleryTabs = (): GalleryTab[] => {
  const rows = db.prepare('SELECT id, name FROM gallery_tabs ORDER BY sort, id').all() as Row[]

  return rows.map((r) => ({ id: r.id, name: r.name }))
}

/** The tabs visitors see on the gallery page: those with a piece in them, in the artist's order. */
export function usedGalleryTabs(): GalleryTab[] {
  const rows = db
    .prepare(
      `SELECT id, name FROM gallery_tabs AS tab
       WHERE EXISTS (SELECT 1 FROM works WHERE tab_id = tab.id AND featured = 0 AND example_of IS NULL)
          OR EXISTS (SELECT 1 FROM showcase_media WHERE tab_id = tab.id AND featured = 0)
       ORDER BY sort, id`,
    )
    .all() as Row[]

  return rows.map((r) => ({ id: r.id, name: r.name }))
}

/** The tab with this id, or a 404 when there is none. Empty text or null means no tab. */
export function tabOrNone(value: string | number | null | undefined): number | null {
  if (value === null || value === undefined || value === '') return null

  const id = Number(value)
  const found = Number.isInteger(id) && db.prepare('SELECT 1 FROM gallery_tabs WHERE id = ?').get(id)
  if (!found) return fail(404, 'That tab is gone. Reload the page and try again.')

  return id
}

/** A new tab, after the others. */
export function addTab(name: string) {
  const counted = db.prepare('SELECT COUNT(*) AS n, MAX(sort) AS last FROM gallery_tabs').get() as Row
  if (counted.n >= MAX_GALLERY_TABS) fail(400, `The gallery can have up to ${MAX_GALLERY_TABS} tabs.`)

  db.prepare('INSERT INTO gallery_tabs (name, sort) VALUES (?, ?)').run(name, (counted.last ?? -1) + 1)
}

export function renameTab(id: number, name: string) {
  const result = db.prepare('UPDATE gallery_tabs SET name = ? WHERE id = ?').run(name, id)
  if (!result.changes) fail(404, 'Not found.')
}

/**
 * Deletes every picture, recording and video in a tab, with their files. A starred piece is a highlight
 * and not part of the gallery, so it stays.
 */
function deletePieces(tab: number) {
  const works = db.prepare('SELECT file_key FROM works WHERE tab_id = ? AND featured = 0').all(tab) as Row[]
  const media = db.prepare('SELECT file_key FROM showcase_media WHERE tab_id = ? AND featured = 0').all(tab) as Row[]

  db.transaction(() => {
    db.prepare('DELETE FROM works WHERE tab_id = ? AND featured = 0').run(tab)
    db.prepare('DELETE FROM showcase_media WHERE tab_id = ? AND featured = 0').run(tab)
  })()

  for (const work of works) removeImage('works', work.file_key)
  for (const piece of media) removeFile(piece.file_key)
}

/** Removes a tab. Its pieces move to past work on the front page, or with `withPieces` are deleted with it. */
export function deleteTab(id: number, withPieces: boolean) {
  if (!db.prepare('SELECT 1 FROM gallery_tabs WHERE id = ?').get(id)) fail(404, 'Not found.')

  if (withPieces) deletePieces(id)
  db.prepare('DELETE FROM gallery_tabs WHERE id = ?').run(id)
}

/** Puts the tabs in this order, by id. */
export function orderTabs(order: number[]) {
  const setSort = db.prepare('UPDATE gallery_tabs SET sort = ? WHERE id = ?')

  db.transaction(() => {
    order.forEach((id, place) => {
      setSort.run(place, id)
    })
  })()
}

/** Puts a piece ("w12" or "m3") into a tab of the gallery, or with none onto the front page. */
export function setPieceTab(key: string, tab: number | null) {
  const id = Number(key.slice(1))
  const tabId = tabOrNone(tab)

  const update =
    key[0] === 'm'
      ? db.prepare('UPDATE showcase_media SET tab_id = ? WHERE id = ?')
      : db.prepare('UPDATE works SET tab_id = ? WHERE id = ? AND example_of IS NULL')
  const result = update.run(tabId, id)
  if (!result.changes) fail(404, 'Not found.')
}
