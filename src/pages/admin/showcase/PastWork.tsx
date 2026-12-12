import { Images } from 'lucide-react'
import type { GalleryTab } from '../../../../shared/types'
import { addWorksInBatches } from '../../../api'
import { useSaveShowcase } from '../../../api/save'
import { ANY_NUMBER, UploadButton } from '../../../pictures/images'
import type { Piece } from '../../../pictures/pieces'
import { Empty } from '../../../ui'
import { MediaUploadButton } from './MediaCard'
import { PieceGrid } from './PieceGrid'

interface Props {
  /** The pieces of past work, in order: neither highlights nor in a tab of the gallery page. */
  pieces: Piece[]
  tabs: GalleryTab[]
  onOpen: (piece: Piece) => void
}

/** The gallery on the front page. Pieces added here go there; each can be moved into a tab of the gallery page. */
export function PastWork({ pieces, tabs, onOpen }: Props) {
  const upload = useSaveShowcase({
    save: (files: File[]) => addWorksInBatches(files, null),
    done: (_data, files) => (files.length === 1 ? 'Image added' : `${files.length} images added`),
  })

  return (
    <div className="card pad">
      <div className="card-head">
        <h3>
          <Images /> Past work
        </h3>
        <div className="row">
          <MediaUploadButton tab={null} />
          <UploadButton
            onFiles={(files) => upload.mutate(files)}
            busy={upload.isPending}
            label="Add images"
            room={ANY_NUMBER}
          />
        </div>
      </div>

      {pieces.length === 0 && (
        <Empty icon={Images} title="No artwork yet">
          Add finished pieces: pictures, or recordings and videos. They are shown on your front page, under your
          highlights.
        </Empty>
      )}
      {pieces.length > 0 && (
        <>
          <p className="muted small" style={{ marginBottom: 12 }}>
            These are shown on your front page. Drag a piece to move it.
            {tabs.length > 0 && ' To move one to your gallery page instead, pick its tab under its title.'}
          </p>
          <PieceGrid pieces={pieces} onOpen={onOpen} tabs={tabs} />
        </>
      )}
    </div>
  )
}
