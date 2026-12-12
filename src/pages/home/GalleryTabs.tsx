import { Clapperboard, Music } from 'lucide-react'
import { useEffect, useRef } from 'react'
import type { GalleryTab } from '../../../shared/types'
import { workUrl } from '../../api'
import { t } from '../../i18n'
import { inTab, type Piece } from '../../pictures/pieces'

interface Props {
  tabs: GalleryTab[]
  /** Every piece of the gallery, in order. */
  pieces: Piece[]
  value: number | null
  onPick: (tab: number) => void
}

/** What a tab shows of itself: its first picture, or a sign for a tab of only recordings or videos. */
function Cover({ pieces }: { pieces: Piece[] }) {
  const picture = pieces.find((piece) => piece.kind === 'image')
  if (picture?.kind === 'image') return <img src={workUrl(picture.work.id, 'thumb')} alt="" loading="lazy" />

  return pieces[0]?.kind === 'video' ? <Clapperboard /> : <Music />
}

/**
 * The tabs of the gallery page, each with a picture from it, its name and how much is in it. The row stays
 * in view while the page scrolls, and on a narrow screen it scrolls sideways.
 */
export function GalleryTabs({ tabs, pieces, value, onPick }: Props) {
  const picked = useRef<HTMLButtonElement>(null)

  // A tab opened from a link may sit beyond the edge of a phone's screen.
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs again whenever another tab is picked
  useEffect(() => {
    // Newer browsers answer the scroll with a promise, which must not be handed back as the effect's clean-up.
    void picked.current?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }, [value])

  return (
    <fieldset className="gallery-tabs" aria-label={t('home.galleryPage.tabs')}>
      {tabs.map((tab) => {
        const inside = inTab(pieces, tab.id)
        const on = value === tab.id

        return (
          <button
            key={tab.id}
            ref={on ? picked : undefined}
            type="button"
            className="gallery-tab"
            aria-pressed={on}
            onClick={() => onPick(tab.id)}
          >
            <span className="gallery-tab-cover">
              <Cover pieces={inside} />
            </span>
            <span className="gallery-tab-words">
              <strong>{tab.name}</strong>
              <span>{t('home.galleryPage.pieces', { count: inside.length })}</span>
            </span>
          </button>
        )
      })}
    </fieldset>
  )
}
