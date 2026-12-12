import { ExternalLink, LayoutGrid, Pencil, Plus } from 'lucide-react'
import { useState } from 'react'
import type { GalleryTab } from '../../../../shared/types'
import { addWorksInBatches } from '../../../api'
import { useSaveShowcase } from '../../../api/save'
import { ANY_NUMBER, UploadButton } from '../../../pictures/images'
import { inTab, type Piece, pieceTab } from '../../../pictures/pieces'
import { TabChips } from '../../../pictures/tab-chips'
import { Empty } from '../../../ui'
import { MediaUploadButton } from './MediaCard'
import { PieceGrid } from './PieceGrid'
import { TabsEditor } from './TabsEditor'

interface Props {
  /** The pieces of the gallery page, in order: in a tab, and not highlights. */
  pieces: Piece[]
  tabs: GalleryTab[]
  onOpen: (piece: Piece) => void
}

/** What to say when the picked tab, or the whole gallery, has nothing in it yet. */
function Nothing({ tabs, tabName }: { tabs: GalleryTab[]; tabName?: string }) {
  if (tabs.length === 0)
    return (
      <Empty icon={LayoutGrid} title="Your gallery is empty">
        The gallery is a page of its own, at /gallery, for everything that should not crowd your front page: fanart,
        sketches, older pieces, as many as you like. Add a tab, such as Fanart or Sketches, then add pieces to it. The
        page and its link show up once a tab has something in it.
      </Empty>
    )

  return (
    <Empty icon={LayoutGrid} title={`Nothing in ${tabName} yet`}>
      Pieces you add while this tab is picked go into it. You can also move a piece here from Past work, under its
      title.
    </Empty>
  )
}

/** The gallery page, sorted into tabs: pick one to see its pieces, and new pieces go into it. */
export function GalleryCard({ pieces, tabs, onOpen }: Props) {
  const [picked, setPicked] = useState<number | null>(null)
  const [editing, setEditing] = useState(false)
  // A tab deleted meanwhile, or none picked yet, falls back to the first.
  const tab = tabs.find((each) => each.id === picked) ?? tabs[0]
  const shown = tab ? inTab(pieces, tab.id) : []
  const counts = new Map(tabs.map((each) => [each.id, pieces.filter((piece) => pieceTab(piece) === each.id).length]))

  const upload = useSaveShowcase({
    save: (files: File[]) => addWorksInBatches(files, tab?.id ?? null),
    done: (_data, files) => (files.length === 1 ? 'Image added' : `${files.length} images added`),
  })

  return (
    <div className="card pad">
      <div className="card-head">
        <h3>
          <LayoutGrid /> Gallery
        </h3>
        {tab && (
          <div className="row">
            <MediaUploadButton tab={tab.id} />
            <UploadButton
              onFiles={(files) => upload.mutate(files)}
              busy={upload.isPending}
              label="Add images"
              room={ANY_NUMBER}
            />
          </div>
        )}
      </div>
      <p className="muted small" style={{ marginBottom: 12 }}>
        A page of its own, sorted into tabs, for all the work that does not fit on your front page.{' '}
        {pieces.length > 0 && (
          <a href="/gallery" target="_blank" rel="noopener">
            Open the gallery page <ExternalLink size={12} />
          </a>
        )}
      </p>
      <TabChips tabs={tabs} value={tab?.id ?? null} onPick={setPicked} label="Gallery tabs">
        <button type="button" className="tab-chips-edit" onClick={() => setEditing(true)}>
          {tabs.length > 0 ? <Pencil /> : <Plus />}
          {tabs.length > 0 ? 'Edit tabs' : 'Add a tab'}
        </button>
      </TabChips>

      {shown.length === 0 && <Nothing tabs={tabs} tabName={tab?.name} />}
      {shown.length > 0 && (
        <>
          <p className="muted small" style={{ marginBottom: 12 }}>
            Drag a piece to move it within this tab. Pick another tab, or Front page, under its title to move it there.
          </p>
          <PieceGrid pieces={shown} onOpen={onOpen} tabs={tabs} />
        </>
      )}
      {editing && <TabsEditor tabs={tabs} counts={counts} onClose={() => setEditing(false)} />}
    </div>
  )
}
