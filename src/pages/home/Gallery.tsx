import { useState } from 'react'
import { t } from '../../i18n'
import { Lightbox } from '../../images'
import { pieceKey, piecesOf, pieceTitle, toLightbox } from '../../pieces'
import { useSite } from '../../site'
import { Button } from '../../ui'
import { PieceTile } from './PieceTile'

const GALLERY_PREVIEW = 9

/** Past work: pictures, recordings and videos in one grid, opening in the viewer. */
export function Gallery() {
  const { works, media } = useSite().site
  const [viewing, setViewing] = useState<number | null>(null)
  const [showAll, setShowAll] = useState(false)
  const pieces = piecesOf(works, media)
  const shown = showAll ? pieces : pieces.slice(0, GALLERY_PREVIEW)
  if (!pieces.length) return null
  return (
    <>
      <section className="section" id="work">
        <div className="container">
          <div className="section-head">
            <div>
              <span className="eyebrow">{t('home.gallery.eyebrow')}</span>
              <h2>{t('home.gallery.title')}</h2>
            </div>
            {pieces.length > GALLERY_PREVIEW && (
              <Button variant="secondary" size="sm" onClick={() => setShowAll(!showAll)}>
                {showAll ? t('home.gallery.showFewer') : t('home.gallery.showAll', { count: pieces.length })}
              </Button>
            )}
          </div>
          <div className="gallery">
            {shown.map((piece, i) => {
              const title = pieceTitle(piece)
              return (
                <button
                  key={pieceKey(piece)}
                  type="button"
                  className={`gallery-item ${piece.kind}`}
                  onClick={() => setViewing(i)}
                  aria-label={t('home.gallery.view', { title: title || t('home.gallery.artwork') })}
                >
                  <PieceTile piece={piece} />
                  {title && <span className="caption">{title}</span>}
                </button>
              )
            })}
          </div>
        </div>
      </section>
      {viewing !== null && (
        <Lightbox items={shown.map(toLightbox)} index={viewing} onIndex={setViewing} onClose={() => setViewing(null)} />
      )}
    </>
  )
}
