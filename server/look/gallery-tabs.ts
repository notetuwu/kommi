// The tabs of the gallery (fanart, personal work, commissions...) and which piece is in which.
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

/** Deletes every picture, recording and video in a tab, with their files. */
function deletePieces(tab: number) {
  const works = db.prepare('SELECT file_key FROM works WHERE tab_id = ?').all(tab) as Row[]
  const media = db.prepare('SELECT file_key FROM showcase_media WHERE tab_id = ?').all(tab) as Row[]

  db.transaction(() => {
    db.prepare('DELETE FROM works WHERE tab_id = ?').run(tab)
    db.prepare('DELETE FROM showcase_media WHERE tab_id = ?').run(tab)
  })()

  for (const work of works) removeImage('works', work.file_key)
  for (const piece of media) removeFile(piece.file_key)
}

/** Removes a tab. Its pieces stay in the gallery without a tab, or with `withPieces` are deleted with it. */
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

/** Puts a piece ("w12" or "m3") into a tab, or into none. */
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
