import { t } from '../../i18n'
import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router'
import { money } from '../../lib'
import { useSite } from '../../site'

/** The commission types on offer, with their starting prices. */
export function Offers() {
  const { settings, types } = useSite().site
  if (!types.length) return null
  return (
    <section className="section" id="prices">
      <div className="container">
        <div className="section-head">
          <div>
            <span className="eyebrow">{t('home.offers.eyebrow')}</span>
            <h2>{t('home.offers.title')}</h2>
          </div>
        </div>
        <div className="offer-grid">
          {types.map((type) => {
            const content = (
              <>
                <h3>{type.name}</h3>
                <p className="muted prewrap">{type.description}</p>
                <div className="price">
                  <span>
                    <span className="muted small">{t('home.offers.from')} </span>
                    <strong>{money(type.price, settings.currency)}</strong>
                  </span>
                  {settings.open && (
                    <span className="go">
                      {t('home.offers.request')} <ArrowRight />
                    </span>
                  )}
                </div>
              </>
            )
            return settings.open ? (
              <Link key={type.id} to={`/request?type=${type.id}`} className="offer card">
                {content}
              </Link>
            ) : (
              <div key={type.id} className="offer card">
                {content}
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
