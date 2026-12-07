import { Star } from 'lucide-react'
import { type DragEvent, useState } from 'react'
import { api } from '../../../api'
import { useSaveShowcase } from '../../../api/save'
import { isFeatured, type Piece, pieceKey } from '../../../pictures/pieces'
import { MediaCard } from './MediaCard'
import { WorkCard } from './WorkCard'

interface Props {
  pieces: Piece[]
  onOpen: (index: number) => void
  onTitle: (workId: number, title: string) => void
  onDelete: (workId: number) => void
}

/** The portfolio in Showcase: drag a piece to move it, and star up to three for the top of the home page. */
export function PieceGrid({ pieces, onOpen, onTitle, onDelete }: Props) {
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

  const star = useSaveShowcase({ save: api.featurePiece })

  const keys = moved ?? pieces.map(pieceKey)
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
    reorder.mutate(next)
  }

  return (
    <div className="work-grid">
      {shown.map((piece) => {
        const key = pieceKey(piece)
        const featured = isFeatured(piece)
        const index = pieces.findIndex((p) => pieceKey(p) === key)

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
              <WorkCard
                work={piece.work}
                onOpen={() => onOpen(index)}
                onTitle={(title) => onTitle(piece.work.id, title)}
                onDelete={() => onDelete(piece.work.id)}
              />
            ) : (
              <MediaCard media={piece.media} onOpen={() => onOpen(index)} />
            )}
            <button
              type="button"
              className={`piece-star ${featured ? 'on' : ''}`}
              aria-pressed={featured}
              aria-label={featured ? 'Take it off the top of your home page' : 'Show it at the top of your home page'}
              title={
                featured
                  ? 'At the top of your home page. Click to take it off.'
                  : 'Show it at the top of your home page'
              }
              onClick={() => star.mutate({ key, featured: !featured })}
            >
              <Star fill={featured ? 'currentColor' : 'none'} />
            </button>
          </div>
        )
      })}
    </div>
  )
}
