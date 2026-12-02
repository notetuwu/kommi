import { t } from './i18n'
import { ArrowLeft, CloudOff } from 'lucide-react'
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import type { SiteData, SiteSettings } from '../shared/types'
import { api } from './api'
import { applyLook, showBackdrop } from './look'
import { PROJECT_NAME, PROJECT_URL } from './options'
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
  const [site, setSite] = useState<SiteData | null>(null)
  const [failed, setFailed] = useState(false)

  const reload = useCallback(async () => {
    try {
      setSite(await api.site())
      setFailed(false)
    } catch {
      setFailed(true)
    }
  }, [])

  useEffect(() => {
    void reload()
  }, [reload])

  const settings = site?.settings
  // Applied before the pages draw, so they never flash in the standard look first.
  useMemo(() => settings && applyLook(settings), [settings])
  useEffect(() => {
    if (settings) document.title = `${settings.artistName} · Commissions`
  }, [settings])

  if (!site) {
    if (!failed) return <Loader />
    return (
      <Empty icon={CloudOff} title="Could not load the site">
        <span style={{ display: 'block', marginBottom: 12 }}>Check your connection and try again.</span>
        <Button variant="secondary" size="sm" onClick={() => void reload()}>
          Retry
        </Button>
      </Empty>
    )
  }

  const setSettings: SiteContextValue['setSettings'] = (next) => setSite((current) => current && { ...current, settings: typeof next === 'function' ? next(current.settings) : next })
  return <SiteContext.Provider value={{ site, reload, setSettings }}>{children}</SiteContext.Provider>
}

/** Header and footer shared by the pages clients see. */
export function PublicShell({ children, home }: { children: ReactNode; home?: boolean }) {
  const { site } = useSite()
  const { settings } = site
  const backdrop = !!(settings.look.backgroundImage || settings.look.backgroundImageDark)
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
                {site.works.length > 0 && <a href="#work">{t('common.nav.work')}</a>}
                <a href="#prices">{t('common.nav.prices')}</a>
                {settings.showQueue && <a href="#queue">{t('common.nav.queue')}</a>}
                <a href="#track">{t('common.nav.track')}</a>
              </>
            ) : (
              <Link to="/">
                <ArrowLeft />
                {t('common.nav.home')}
              </Link>
            )}
          </nav>
          <div className="row" style={{ gap: 6 }}>
          <LanguagePicker />
          <ThemeToggle />
          {settings.open && !site.full && (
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
