import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router'
import type { Addon } from '../../../shared/types'
import { workUrl } from '../../api'
import { Emotes } from '../../chat/emotes'
import { t } from '../../i18n'
import { addonLabel, money } from '../../lib'
import { useSite } from '../../site'
import { TypeWaitlist } from './TypeWaitlist'

/** The commission types on offer, with their starting prices and free slots, and the extras below them. */
export function Offers() {
  const { settings, types, addons, full, taking: open } = useSite().site
  /** The names of the types an extra is for, of those on offer. */
  const typeNames = (addon: Addon) =>
    types
      .filter((type) => addon.types.includes(type.id))
      .map((type) => type.name)
      .join(', ')

  const extras = addons.filter((addon) => !addon.types.length || typeNames(addon))
  if (!types.length) return null
  const taking = open && !full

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
            const free = taking && type.slotsLeft !== 0
            const [cover, ...more] = type.examples
            const content = (
              <>
                {cover && (
                  <span className="offer-cover">
                    <img src={workUrl(cover.id, 'thumb')} alt="" loading="lazy" />
                    {more.length > 0 && <span className="offer-more">+{more.length}</span>}
                  </span>
                )}
                <h3>
                  {type.name}
                  {/* Free slots of a type only mean something while the site as a whole still has room. */}
                  {type.slotsLeft !== null && (taking || (open && type.slotsLeft === 0)) && (
                    <span className={`slots ${type.slotsLeft === 0 ? 'none' : ''}`}>
                      {type.slotsLeft === 0 ? t('home.offers.full') : t('home.hero.slots', { count: type.slotsLeft })}
                    </span>
                  )}
                </h3>
                <p className="muted prewrap">
                  <Emotes>{type.description}</Emotes>
                </p>
                <div className="price">
                  {type.onRequest ? (
                    <strong>{t('home.offers.onRequest')}</strong>
                  ) : (
                    <span>
                      <span className="muted small">{t('home.offers.from')} </span>
                      <strong>{money(type.price, settings.currency)}</strong>
                    </span>
                  )}
                  {free && (
                    <span className="go">
                      {t('home.offers.request')} <ArrowRight />
                    </span>
                  )}
                  {open && type.slotsLeft === 0 && <TypeWaitlist type={type} />}
                </div>
              </>
            )

            return free ? (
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
        {extras.length > 0 && (
          <div className="extras card">
            <div className="extras-head">
              <h3>{t('home.offers.extras')}</h3>
              <span className="muted small">{t('home.offers.extrasHint')}</span>
            </div>
            {extras.map((addon) => (
              <div key={addon.id} className="extras-row">
                <span className="grow">
                  <strong>{addon.name}</strong>
                  {addon.description && (
                    <span className="muted small">
                      {' '}
                      · <Emotes>{addon.description}</Emotes>
                    </span>
                  )}
                  {addon.types.length > 0 && (
                    <span className="muted small"> · {t('home.offers.onlyFor', { types: typeNames(addon) })}</span>
                  )}
                </span>
                <span className="tnum">{addonLabel(addon, settings.currency)}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
