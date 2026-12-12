import { Images, Pencil, Plus } from 'lucide-react'
import { useState } from 'react'
import type { GalleryTab } from '../../../../shared/types'
import { api } from '../../../api'
import { useSaveShowcase } from '../../../api/save'
import { UploadButton } from '../../../pictures/images'
import { inTab, type Piece, pieceKey, pieceTab } from '../../../pictures/pieces'
import { TabChips } from '../../../pictures/tab-chips'
import { Empty } from '../../../ui'
import { MediaUploadButton } from './MediaCard'
import { PieceGrid } from './PieceGrid'
import { TabsEditor } from './TabsEditor'

interface Props {
  /** Every piece of past work, in order. */
  pieces: Piece[]
  tabs: GalleryTab[]
  onOpen: (piece: Piece) => void
}

/** The gallery of the home page, with its tabs: pick one to see its pieces, and new pieces go into it. */
export function PastWork({ pieces, tabs, onOpen }: Props) {
  const [picked, setPicked] = useState<number | null>(null)
  const [editing, setEditing] = useState(false)
  // A tab deleted meanwhile falls back to everything.
  const tab = tabs.some((each) => each.id === picked) ? picked : null
  const shown = inTab(pieces, tab)
  const tabName = tabs.find((each) => each.id === tab)?.name
  const counts = new Map(tabs.map((each) => [each.id, pieces.filter((piece) => pieceTab(piece) === each.id).length]))

  const upload = useSaveShowcase({
    save: (files: File[]) => api.addWorks(files, tab),
    done: (_data, files) => (files.length === 1 ? 'Image added' : `${files.length} images added`),
  })

  return (
    <div className="card pad">
      <div className="card-head">
        <h3>
          <Images /> Past work
        </h3>
        <div className="row">
          <MediaUploadButton tab={tab} />
          <UploadButton onFiles={(files) => upload.mutate(files)} busy={upload.isPending} label="Add images" />
        </div>
      </div>
      <TabChips tabs={tabs} value={tab} onPick={setPicked} allLabel="All" label="Gallery tabs">
        <button type="button" className="tab-chips-edit" onClick={() => setEditing(true)}>
          {tabs.length > 0 ? <Pencil /> : <Plus />}
          {tabs.length > 0 ? 'Edit tabs' : 'Add a tab'}
        </button>
      </TabChips>

      {pieces.length === 0 && (
        <Empty icon={Images} title="No artwork yet">
          Add finished pieces: pictures, or recordings and videos. They make up the gallery on your home page. You can
          sort them into tabs, such as Fanart, Personal work and Commissions.
        </Empty>
      )}
      {pieces.length > 0 && shown.length === 0 && (
        <Empty icon={Images} title={`Nothing in ${tabName} yet`}>
          Pieces you add while this tab is picked go into it. You can also move a piece here from All, under its title.
        </Empty>
      )}
      {shown.length > 0 && (
        <>
          <p className="muted small" style={{ marginBottom: 12 }}>
            The gallery on your home page. Drag a piece to move it.
            {tabs.length > 0 && ' Pick its tab under its title.'}
          </p>
          <PieceGrid pieces={shown} onOpen={onOpen} whole={pieces.map(pieceKey)} tabs={tabs} />
        </>
      )}
      {editing && <TabsEditor tabs={tabs} counts={counts} onClose={() => setEditing(false)} />}
    </div>
  )
}
