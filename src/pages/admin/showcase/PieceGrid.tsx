import { type DragEvent, useState } from 'react'
import type { GalleryTab } from '../../../../shared/types'
import { api } from '../../../api'
import { useSaveShowcase } from '../../../api/save'
import { type Piece, pieceKey } from '../../../pictures/pieces'
import { MediaCard } from './MediaCard'
import { PieceTab } from './PieceTab'
import { WorkCard } from './WorkCard'

interface Props {
  pieces: Piece[]
  onOpen: (piece: Piece) => void
  /** The gallery page's tabs, to move each piece between them and the front page. Left out (or empty), there is no picker. */
  tabs?: GalleryTab[]
}

/** A section of Showcase, highlights, past work or a tab of the gallery: drag a piece to move it within its section. */
export function PieceGrid({ pieces, onOpen, tabs = [] }: Props) {
  const [dragging, setDragging] = useState<string | null>(null)
  const [over, setOver] = useState<string | null>(null)
  /** The new order straight away, until the server has stored it. */
  const [moved, setMoved] = useState<string[] | null>(null)
  const reorder = useSaveShowcase({
    save: api.movePiece,
    done: 'Order saved',
    onSaved: () => setMoved(null),
    onFailed: () => setMoved(null),
  })

  const keys = moved ?? pieces.map(pieceKey)
  const byKey = new Map(pieces.map((piece) => [pieceKey(piece), piece]))
  const shown = keys.map((key) => byKey.get(key)).filter((piece): piece is Piece => !!piece)

  const drop = (e: DragEvent, target: string) => {
    e.preventDefault()
    setOver(null)
    if (!dragging || dragging === target) return
    const next = keys.filter((key) => key !== dragging)
    // Dropped on a later piece it goes after it, on an earlier one before it.
    const after = keys.indexOf(dragging) < keys.indexOf(target)

    next.splice(next.indexOf(target) + Number(after), 0, dragging)
    setMoved(next)
    // Only the move is sent, not the whole order, so it works however many pieces there are.
    reorder.mutate({ key: dragging, target, after })
  }

  return (
    <div className="work-grid">
      {shown.map((piece) => {
        const key = pieceKey(piece)

        return (
          // biome-ignore lint/a11y/noStaticElementInteractions: dragging is a shortcut for the mouse; everything on the tile works by keyboard
          <div
            key={key}
            className={`piece-slot ${dragging === key ? 'dragging' : ''} ${over === key ? 'over' : ''}`}
            draggable
            onDragStart={(e) => {
              e.dataTransfer.effectAllowed = 'move'
              setDragging(key)
            }}
            onDragEnd={() => {
              setDragging(null)
              setOver(null)
            }}
            onDragOver={(e) => {
              e.preventDefault()
              setOver(key)
            }}
            onDrop={(e) => drop(e, key)}
          >
            {piece.kind === 'image' ? (
              <WorkCard work={piece.work} onOpen={() => onOpen(piece)} />
            ) : (
              <MediaCard media={piece.media} onOpen={() => onOpen(piece)} />
            )}
            {tabs.length > 0 && <PieceTab piece={piece} tabs={tabs} />}
          </div>
        )
      })}
    </div>
  )
}
