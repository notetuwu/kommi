import type { GalleryTab } from '../../../../shared/types'
import { api } from '../../../api'
import { useSaveShowcase } from '../../../api/save'
import { type Piece, pieceKey, pieceTab } from '../../../pictures/pieces'
import { Dropdown } from '../../../ui'

/** Stands for "no tab", which is past work on the front page, in the list (it only takes numbers and text). */
const FRONT_PAGE = 0

/** Where a piece is shown: on the front page as past work, or under a tab of the gallery page. */
export function PieceTab({ piece, tabs }: { piece: Piece; tabs: GalleryTab[] }) {
  const move = useSaveShowcase({
    save: api.setPieceTab,
    done: (_data, { tab }) => (tab === null ? 'Moved to your front page' : 'Moved to your gallery'),
  })
  const options = [
    { value: FRONT_PAGE, name: 'Front page' },
    ...tabs.map((tab) => ({ value: tab.id, name: `Gallery: ${tab.name}` })),
  ]

  return (
    <Dropdown
      label="Shown on"
      variant="field"
      value={pieceTab(piece) ?? FRONT_PAGE}
      options={options}
      onPick={(tab) => move.mutate({ key: pieceKey(piece), tab: tab === FRONT_PAGE ? null : tab })}
    />
  )
}
