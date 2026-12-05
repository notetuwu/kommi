import { useState } from 'react'
import { workUrl } from '../../api'
import { t } from '../../i18n'
import { Lightbox } from '../../images'
import { useSite } from '../../site'
import { Button } from '../../ui'
import { MediaPieces } from './MediaPieces'

const GALLERY_PREVIEW = 9

/** Past work, opening in the image viewer. */
export function Gallery() {
  const { works, media } = useSite().site
  const [viewing, setViewing] = useState<number | null>(null)
  const [showAll, setShowAll] = useState(false)
  const shown = showAll ? works : works.slice(0, GALLERY_PREVIEW)
  if (!works.length && !media.length) return null
  return (
    <>
      <section className="section" id="work">
        <div className="container">
          <div className="section-head">
            <div>
              <span className="eyebrow">{t('home.gallery.eyebrow')}</span>
              <h2>{t('home.gallery.title')}</h2>
            </div>
            {works.length > GALLERY_PREVIEW && (
              <Button variant="secondary" size="sm" onClick={() => setShowAll(!showAll)}>
                {showAll ? t('home.gallery.showFewer') : t('home.gallery.showAll', { count: works.length })}
              </Button>
            )}
          </div>
          {media.length > 0 && <MediaPieces media={media} />}
          <div className="gallery">
            {shown.map((work, i) => (
              <button
                key={work.id}
                type="button"
                className="gallery-item"
                onClick={() => setViewing(i)}
                aria-label={t('home.gallery.view', { title: work.title || t('home.gallery.artwork') })}
              >
                <img
                  src={workUrl(work.id, 'thumb')}
                  alt={work.title}
                  width={work.width}
                  height={work.height}
                  loading="lazy"
                />
                {work.title && <span className="caption">{work.title}</span>}
              </button>
            ))}
          </div>
        </div>
      </section>
      {viewing !== null && (
        <Lightbox
          items={shown.map((work) => ({
            src: workUrl(work.id, 'thumb'),
            full: workUrl(work.id),
            thumb: workUrl(work.id, 'thumb'),
            title: work.title,
          }))}
          index={viewing}
          onIndex={setViewing}
          onClose={() => setViewing(null)}
        />
      )}
    </>
  )
}
