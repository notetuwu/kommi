import { useState } from 'react'
import type { GalleryTab } from '../../../shared/types'
import { t } from '../../i18n'
import { Lightbox } from '../../pictures/images'
import { inTab, isFeatured, type Piece, piecesOf, pieceTab, toLightbox } from '../../pictures/pieces'
import { TabChips } from '../../pictures/tab-chips'
import { useSite } from '../../site'
import { Button } from '../../ui'
import { JustifiedGrid } from './JustifiedGrid'

const GALLERY_PREVIEW = 9

/** The artist's tabs that have something in them, in their order. */
const usedTabs = (tabs: GalleryTab[], pieces: Piece[]) =>
  tabs.filter((tab) => pieces.some((piece) => pieceTab(piece) === tab.id))

/**
 * Past work: pictures, recordings and videos in one grid, opening in the viewer. The highlights are
 * left out: they are at the top of the page already, and nobody needs to see them twice. When the
 * artist sorted the pieces into tabs, a row of them above the grid picks which ones are shown.
 */
export function Gallery() {
  const { works, media, tabs } = useSite().site
  const [viewing, setViewing] = useState<number | null>(null)
  const [showAll, setShowAll] = useState(false)
  const [picked, setPicked] = useState<number | null>(null)

  const all = piecesOf(works, media).filter((piece) => !isFeatured(piece))
  const choices = usedTabs(tabs, all)
  // A tab that has been emptied meanwhile falls back to everything.
  const tab = choices.some((choice) => choice.id === picked) ? picked : null
  const pieces = inTab(all, tab)
  const shown = showAll ? pieces : pieces.slice(0, GALLERY_PREVIEW)
  if (!all.length) return null

  const pick = (next: number | null) => {
    setPicked(next)
    setShowAll(false)
  }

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
          {choices.length > 0 && (
            <TabChips
              tabs={choices}
              value={tab}
              onPick={pick}
              allLabel={t('home.gallery.all')}
              label={t('home.gallery.tabs')}
            />
          )}
          <JustifiedGrid pieces={shown} onOpen={setViewing} />
        </div>
      </section>
      {viewing !== null && (
        <Lightbox items={shown.map(toLightbox)} index={viewing} onIndex={setViewing} onClose={() => setViewing(null)} />
      )}
    </>
  )
}
