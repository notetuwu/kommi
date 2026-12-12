import { useQuery } from '@tanstack/react-query'
import { CloudOff } from 'lucide-react'
import { useState } from 'react'
import { Navigate, useSearchParams } from 'react-router'
import type { GalleryTab } from '../../shared/types'
import { queries } from '../api/queries'
import { t } from '../i18n'
import { Lightbox } from '../pictures/images'
import { inTab, piecesOf, toLightbox } from '../pictures/pieces'
import { PublicShell, useSite } from '../site'
import { Button, Empty, Loader } from '../ui'
import { GalleryTabs } from './home/GalleryTabs'
import { JustifiedGrid } from './home/JustifiedGrid'

/** The tab named in the address, or the first one when it names none (or one that has gone). */
function pickedTab(tabs: GalleryTab[], asked: string | null) {
  const found = tabs.find((tab) => String(tab.id) === asked)

  return found?.id ?? tabs[0]?.id ?? null
}

/** The tabs and the tiled pieces of the picked one. The tab is kept in the address, so it can be linked to. */
function TabbedGallery() {
  const { data, isError, refetch } = useQuery(queries.gallery())
  const [params, setParams] = useSearchParams()
  const [viewing, setViewing] = useState<number | null>(null)

  if (isError)
    return (
      <Empty icon={CloudOff} title={t('home.galleryPage.failed')}>
        <Button variant="secondary" size="sm" onClick={() => void refetch()}>
          {t('home.galleryPage.retry')}
        </Button>
      </Empty>
    )
  if (!data) return <Loader />
  if (!data.tabs.length) return <Navigate to="/" replace />

  const tab = pickedTab(data.tabs, params.get('tab'))
  const all = piecesOf(data.works, data.media)
  const pieces = inTab(all, tab)
  const pick = (next: number) => {
    setViewing(null)
    setParams({ tab: String(next) })
  }

  return (
    <>
      <GalleryTabs tabs={data.tabs} pieces={all} value={tab} onPick={pick} />
      <JustifiedGrid pieces={pieces} onOpen={setViewing} />
      {viewing !== null && (
        <Lightbox
          items={pieces.map(toLightbox)}
          index={viewing}
          onIndex={setViewing}
          onClose={() => setViewing(null)}
        />
      )}
    </>
  )
}

/** The gallery page: everything the artist sorted into tabs, apart from the past work on the front page. */
export default function Gallery() {
  const { gallery } = useSite().site
  if (!gallery) return <Navigate to="/" replace />

  return (
    <PublicShell>
      <section className="section gallery-page">
        <div className="container">
          <div className="section-head">
            <div>
              <span className="eyebrow">{t('home.galleryPage.eyebrow')}</span>
              <h1>{t('home.galleryPage.title')}</h1>
            </div>
          </div>
          <TabbedGallery />
        </div>
      </section>
    </PublicShell>
  )
}
