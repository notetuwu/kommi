import { t } from '../../i18n'
import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router'
import { workUrl } from '../../api'
import { useSite } from '../../site'
import { StatusBadge, Stepper } from '../../ui'

/** The top of the home page: who this is, whether commissions are open, and a few pieces. */
export function Hero() {
  const { settings, works } = useSite().site
  const featured = works.slice(0, 3)
  return (
    <section className="hero">
      <div className="container hero-grid">
        <div>
          <span className="availability">
            <span className={`pulse ${settings.open ? '' : 'closed'}`} />
            {t(settings.open ? 'home.hero.open' : 'home.hero.closed')}
          </span>
          <h1>
            {settings.heroTitle || (
                <>
                  {t('home.hero.titlePrefix')} <em>{settings.artistName}</em>
                </>
              )}
          </h1>
          <p className="lede">{settings.tagline}</p>
          <div className="hero-actions">
            {settings.open ? (
              <Link to="/request" className="btn lg">
                {t('home.hero.request')}
              <ArrowRight />
              </Link>
            ) : (
              <span className="btn lg secondary" aria-disabled="true" style={{ cursor: 'default' }}>
                {t('home.hero.closedButton')}
              </span>
            )}
            <a href="#track" className="btn lg secondary">
              {t('home.hero.track')}
            </a>
          </div>
        </div>

        {featured.length > 0 ? (
          <div className={`hero-collage n${featured.length}`} aria-hidden="true">
            {featured.map((work) => (
              <img key={work.id} src={workUrl(work.id, 'thumb')} alt="" />
            ))}
          </div>
        ) : (
          <div className="hero-demo card" aria-hidden="true">
            <StatusBadge status="in_progress" />
            <div className="demo-title">{t('home.hero.demoTitle')}</div>
            <Stepper status="in_progress" compact />
            <p className="muted small" style={{ marginTop: 18 }}>
              {t('home.hero.demoText')}
            </p>
          </div>
        )}
      </div>
    </section>
  )
}
