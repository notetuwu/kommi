import { useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, CloudOff } from 'lucide-react'
import { createContext, type MouseEvent, type ReactNode, useContext, useEffect, useMemo } from 'react'
import { Link } from 'react-router'
import type { SiteData, SiteSettings } from '../shared/types'
import { queries } from './api/queries'
import { t } from './i18n'
import { useAddedLanguages } from './languages'
import { applyLook, showBackdrop } from './look/look'
import { PROJECT_NAME, PROJECT_URL } from './look/options'
import { usePreviewLook } from './look/preview'
import { TermsLink } from './pages/request/Terms'
import { Button, Empty, LanguagePicker, Loader, ThemeToggle } from './ui'

interface SiteContextValue {
  site: SiteData
  reload: () => Promise<void>
  setSettings: (settings: SiteSettings | ((current: SiteSettings) => SiteSettings)) => void
}

const SiteContext = createContext<SiteContextValue | null>(null)

export function useSite(): SiteContextValue {
  const value = useContext(SiteContext)
  if (!value) throw new Error('useSite must be used inside SiteProvider')

  return value
}

export function SiteProvider({ children }: { children: ReactNode }) {
  const cache = useQueryClient()
  const { data: site, isError } = useQuery(queries.site())
  const { queryKey } = queries.site()
  const reload = () => cache.invalidateQueries({ queryKey })

  const settings = site?.settings
  // Inside the preview in Settings, the look being edited there is drawn in place of the saved one.
  const preview = usePreviewLook()
  // Applied before the pages draw, so they never flash in the standard look first.
  useMemo(() => {
    if (preview) {
      applyLook(preview)
      document.documentElement.dataset.theme = preview.mode
    } else if (settings) applyLook(settings)
  }, [settings, preview])

  useEffect(() => {
    if (settings) document.title = `${settings.artistName} · Commissions`
  }, [settings])

  if (!site) {
    if (!isError) return <Loader />
    return (
      <Empty icon={CloudOff} title="Could not load the site">
        <span style={{ display: 'block', marginBottom: 12 }}>Check your connection and try again.</span>
        <Button variant="secondary" size="sm" onClick={() => void reload()}>
          Retry
        </Button>
      </Empty>
    )
  }

  const setSettings: SiteContextValue['setSettings'] = (next) => {
    cache.setQueryData(
      queryKey,
      (current) => current && { ...current, settings: typeof next === 'function' ? next(current.settings) : next },
    )
  }

  return <SiteContext.Provider value={{ site, reload, setSettings }}>{children}</SiteContext.Provider>
}

/** A link in the header to a section of the home page. It scrolls there itself and loads nothing. */
function SectionLink({ id, children }: { id: string; children: ReactNode }) {
  const go = (event: MouseEvent) => {
    const section = document.getElementById(id)
    if (!section) return

    event.preventDefault()
    section.scrollIntoView({ behavior: 'smooth', block: 'start' })
    history.replaceState(history.state, '', `#${id}`)
  }

  return (
    <a className="section-link" href={`#${id}`} onClick={go}>
      {children}
    </a>
  )
}

/** Header and footer shared by the pages clients see. */
export function PublicShell({ children, home }: { children: ReactNode; home?: boolean }) {
  const { site } = useSite()
  const { settings } = site

  useAddedLanguages(site.languages)
  const backdrop = !!(settings.look.backgroundImage || settings.look.backgroundImageDark)
  // Highlights are at the top of the home page; past work holds the rest, and leads to the gallery page.
  const hasPastWork = site.gallery || [...site.works, ...site.media].some((piece) => !piece.featured)

  useEffect(() => {
    showBackdrop(backdrop)
    return () => showBackdrop(false)
  }, [backdrop])

  return (
    <>
      <header className="site-header">
        <div className="container">
          <nav className="site-nav" aria-label="Main">
            {home ? (
              <>
                <span className="site-name">{settings.artistName}</span>
                {hasPastWork && <SectionLink id="work">{t('common.nav.work')}</SectionLink>}
                {site.gallery && (
                  <Link to="/gallery" className="page-link">
                    {t('common.nav.gallery')}
                  </Link>
                )}
                <SectionLink id="prices">{t('common.nav.prices')}</SectionLink>
                {settings.showQueue && <SectionLink id="queue">{t('common.nav.queue')}</SectionLink>}
                <SectionLink id="track">{t('common.nav.track')}</SectionLink>
              </>
            ) : (
              <Link to="/">
                <ArrowLeft />
                {t('common.nav.home')}
              </Link>
            )}
          </nav>
          <div className="row" style={{ gap: 6 }}>
            <LanguagePicker added={site.languages} />
            <ThemeToggle />
            {site.taking && !site.full && (
              <Link to="/request" className="btn sm">
                <span className="show-sm">{t('common.nav.request')}</span>
                <span className="hide-sm">{t('common.nav.requestFull')}</span>
              </Link>
            )}
          </div>
        </div>
      </header>
      <main className={home ? 'home' : undefined}>{children}</main>
      <footer className="site-footer">
        <div className="container">
          <div className="row between wrap">
            <span>
              © {new Date().getFullYear()} {settings.artistName}
              {settings.contact && <> · {settings.contact}</>}
              <TermsLink terms={settings.terms} />
            </span>
            {settings.showCredit && (
              <span className="credit">
                {t('common.madeWith')}{' '}
                <span className="heart" role="img" aria-label={t('common.love')}>
                  ♥
                </span>{' '}
                {t('common.madeUsing')}{' '}
                {PROJECT_URL ? (
                  <a href={PROJECT_URL} target="_blank" rel="noopener">
                    {PROJECT_NAME}
                  </a>
                ) : (
                  PROJECT_NAME
                )}
              </span>
            )}
          </div>
        </div>
      </footer>
    </>
  )
}
