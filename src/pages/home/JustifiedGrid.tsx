import { type CSSProperties, useEffect, useRef, useState } from 'react'
import { t } from '../../i18n'
import { type Piece, pieceKey, pieceTitle } from '../../pictures/pieces'
import { justifyRows } from './justify'
import { PieceTile } from './PieceTile'

const GAP = 14

/** How wide a piece is for its height: a picture's own shape, a video 16:9, a recording 4:3. */
function aspectOf(piece: Piece): number {
  if (piece.kind === 'image') return piece.work.width / Math.max(1, piece.work.height)

  return piece.kind === 'video' ? 16 / 9 : 4 / 3
}

/** The portfolio as rows that fill the width with no gaps (see justify.ts). */
export function JustifiedGrid({ pieces, onOpen }: { pieces: Piece[]; onOpen: (index: number) => void }) {
  const box = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(1000)
  useEffect(() => {
    const el = box.current
    if (!el) return
    const watch = new ResizeObserver(() => setWidth(el.clientWidth))

    watch.observe(el)

    return () => watch.disconnect()
  }, [])

  const aspects = pieces.map(aspectOf)
  // Rows are a little lower on a phone, so more than one piece fits in a row.
  const target = width < 600 ? 170 : 280
  const { rows, lastStretched } = justifyRows(aspects, width, target, GAP)

  return (
    <div ref={box} className="gallery-rows" style={{ '--gap': `${GAP}px` } as CSSProperties}>
      {rows.map((row, r) => {
        const stretched = r < rows.length - 1 || lastStretched
        return (
          <div key={row.map((i) => pieceKey(pieces[i])).join()} className="gallery-row">
            {row.map((i) => {
              const piece = pieces[i]
              const title = pieceTitle(piece)
              // Widths share out the row by shape, so every piece in it comes out equally tall.
              const size: CSSProperties = stretched
                ? { flex: `${aspects[i]} 1 0`, aspectRatio: String(aspects[i]) }
                : { width: aspects[i] * target, height: target, flex: 'none' }

              return (
                <button
                  key={pieceKey(piece)}
                  type="button"
                  className={`gallery-item ${piece.kind}`}
                  style={size}
                  onClick={() => onOpen(i)}
                  aria-label={t('home.gallery.view', { title: title || t('home.gallery.artwork') })}
                >
                  <PieceTile piece={piece} />
                  {title && <span className="caption">{title}</span>}
                </button>
              )
            })}
          </div>
        )
      })}
    </div>
  )
}
