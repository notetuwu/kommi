import { type DragEvent, useState } from 'react'
import type { GalleryTab } from '../../../../shared/types'
import { api } from '../../../api'
import { useSaveShowcase } from '../../../api/save'
import { type Piece, pieceKey } from '../../../pictures/pieces'
import { MediaCard } from './MediaCard'
import { mergeOrder, PieceTab } from './PieceTab'
import { WorkCard } from './WorkCard'

interface Props {
  pieces: Piece[]
  onOpen: (piece: Piece) => void
  /** The whole section in order, when `pieces` is only one tab of it: a move is merged back into it. */
  whole?: string[]
  /** The gallery's tabs, to pick one for each piece. Left out (or empty), there is no picker. */
  tabs?: GalleryTab[]
}

/** A section of Showcase, highlights or past work: drag a piece to move it within its section. */
export function PieceGrid({ pieces, onOpen, whole, tabs = [] }: Props) {
  const [dragging, setDragging] = useState<string | null>(null)
  const [over, setOver] = useState<string | null>(null)
  /** The new order straight away, until the server has stored it. */
  const [moved, setMoved] = useState<string[] | null>(null)
  const reorder = useSaveShowcase({
    save: api.reorderShowcase,
    done: 'Order saved',
    onSaved: () => setMoved(null),
    onFailed: () => setMoved(null),
  })

  const before = pieces.map(pieceKey)
  const keys = moved ?? before
  const byKey = new Map(pieces.map((piece) => [pieceKey(piece), piece]))
  const shown = keys.map((key) => byKey.get(key)).filter((piece): piece is Piece => !!piece)

  const drop = (e: DragEvent, target: string) => {
    e.preventDefault()
    setOver(null)
    if (!dragging || dragging === target) return
    const next = keys.filter((key) => key !== dragging)
    // Dropped on a later piece it goes after it, on an earlier one before it.
    const at = next.indexOf(target) + (keys.indexOf(dragging) < keys.indexOf(target) ? 1 : 0)

    next.splice(at, 0, dragging)
    setMoved(next)
    reorder.mutate(whole ? mergeOrder(whole, before, next) : next)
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
