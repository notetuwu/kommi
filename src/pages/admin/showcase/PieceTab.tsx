import type { GalleryTab } from '../../../../shared/types'
import { api } from '../../../api'
import { useSaveShowcase } from '../../../api/save'
import { type Piece, pieceKey, pieceTab } from '../../../pictures/pieces'
import { Dropdown } from '../../../ui'

/** Stands for "no tab" in the list, which only takes numbers and text. */
const NONE = 0

/** Which tab of the gallery a piece is shown under. */
export function PieceTab({ piece, tabs }: { piece: Piece; tabs: GalleryTab[] }) {
  const move = useSaveShowcase({ save: api.setPieceTab, done: 'Tab saved' })
  const options = [{ value: NONE, name: 'No tab' }, ...tabs.map((tab) => ({ value: tab.id, name: tab.name }))]

  return (
    <Dropdown
      label="Tab"
      variant="field"
      value={pieceTab(piece) ?? NONE}
      options={options}
      onPick={(tab) => move.mutate({ key: pieceKey(piece), tab: tab === NONE ? null : tab })}
    />
  )
}

/**
 * Puts the new order of the pieces on show back into the whole list. Each shown piece takes one of
 * the places the shown pieces had, so pieces of other tabs stay where they were.
 */
export function mergeOrder(whole: string[], before: string[], after: string[]) {
  const shown = new Set(before)
  const next = [...after]

  return whole.map((key) => (shown.has(key) ? (next.shift() ?? key) : key))
}
