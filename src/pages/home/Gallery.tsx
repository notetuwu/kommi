import { ArrowRight } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { t } from '../../i18n'
import { Lightbox } from '../../pictures/images'
import { isPastWork, piecesOf, toLightbox } from '../../pictures/pieces'
import { useSite } from '../../site'
import { Button } from '../../ui'
import { JustifiedGrid } from './JustifiedGrid'

const GALLERY_PREVIEW = 9

/**
 * Past work: pictures, recordings and videos in one grid, opening in the viewer. The highlights are
 * left out: they are at the top of the page already, and nobody needs to see them twice. Pieces the
 * artist put into tabs are on the gallery page instead, which a button under the grid leads to.
 */
export function Gallery() {
  const { works, media, gallery } = useSite().site
  const [viewing, setViewing] = useState<number | null>(null)
  const [showAll, setShowAll] = useState(false)

  const pieces = piecesOf(works, media).filter(isPastWork)
  const shown = showAll ? pieces : pieces.slice(0, GALLERY_PREVIEW)
  if (!pieces.length && !gallery) return null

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
          <JustifiedGrid pieces={shown} onOpen={setViewing} />
          {gallery && (
            <div className="gallery-more">
              <Link to="/gallery" className="btn secondary">
                {t('home.gallery.more')}
                <ArrowRight />
              </Link>
            </div>
          )}
        </div>
      </section>
      {viewing !== null && (
        <Lightbox items={shown.map(toLightbox)} index={viewing} onIndex={setViewing} onClose={() => setViewing(null)} />
      )}
    </>
  )
}
