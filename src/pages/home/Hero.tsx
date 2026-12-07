import { ArrowRight } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { Emotes } from '../../chat/emotes'
import { t } from '../../i18n'
import { Lightbox } from '../../pictures/images'
import { isFeatured, pieceKey, piecesOf, pieceTitle, toLightbox } from '../../pictures/pieces'
import { useSite } from '../../site'
import { StatusBadge, Stepper } from '../../ui'
import { About } from './About'
import { AwayNotice } from './AwayNotice'
import { PieceTile } from './PieceTile'
import { WaitlistBox } from './Waitlist'

/** The top of the home page: who this is, whether commissions are open, and a few pieces. */
export function Hero() {
  const { settings, works, media, full, slotsLeft, taking: open } = useSite().site
  // The highlights starred in Showcase; without any, the example card is shown instead.
  const featured = piecesOf(works, media).filter(isFeatured).slice(0, 3)
  const [viewing, setViewing] = useState<number | null>(null)
  /** Open, and there is a slot to take. */
  const taking = open && !full
  const notTaking = open ? 'home.hero.full' : 'home.hero.closed'

  return (
    <section className="hero">
      <div className="container hero-grid">
        <div>
          <span className="availability">
            <span className={`pulse ${taking ? '' : 'closed'}`} />
            {t(taking ? 'home.hero.open' : notTaking)}
            {taking && slotsLeft !== null && (
              <span className="muted">· {t('home.hero.slots', { count: slotsLeft })}</span>
            )}
          </span>
          <h1>
            {settings.heroTitle ? (
              // {name} in the artist's own heading is their name, set off like in the standard one.
              settings.heroTitle
                .split('{name}')
                .flatMap((part, i) =>
                  i === 0 ? [part] : [<em key={part + String(i)}>{settings.artistName}</em>, part],
                )
            ) : (
              <>
                {t('home.hero.titlePrefix')} <em>{settings.artistName}</em>
              </>
            )}
          </h1>
          <p className="lede">
            <Emotes>{settings.tagline}</Emotes>
          </p>
          <About at="hero" />
          <div className="hero-actions">
            {taking ? (
              <Link to="/request" className="btn lg">
                {t('home.hero.request')}
                <ArrowRight />
              </Link>
            ) : (
              <span className="btn lg secondary" aria-disabled="true" style={{ cursor: 'default' }}>
                {t(open ? 'home.hero.fullButton' : 'home.hero.closedButton')}
              </span>
            )}
            <a href="#track" className="btn lg secondary">
              {t('home.hero.track')}
            </a>
          </div>
          <AwayNotice />
          <WaitlistBox />
        </div>

        {featured.length > 0 ? (
          <div className={`hero-collage n${featured.length}`}>
            {featured.map((piece, index) => (
              <button
                key={pieceKey(piece)}
                type="button"
                className={`collage-piece ${piece.kind}`}
                aria-label={pieceTitle(piece) || t('home.gallery.title')}
                onClick={() => setViewing(index)}
              >
                <PieceTile piece={piece} />
              </button>
            ))}
          </div>
        ) : (
          <div className="hero-demo card" aria-hidden="true">
            <StatusBadge status={settings.demo.status} label={settings.demo.tag} />
            <div className="demo-title">{settings.demo.title || t('home.hero.demoTitle')}</div>
            <Stepper status={settings.demo.status} compact />
            <p className="muted small" style={{ marginTop: 18 }}>
              {settings.demo.text || t('home.hero.demoText')}
            </p>
          </div>
        )}
      </div>
      {viewing !== null && (
        <Lightbox
          items={featured.map(toLightbox)}
          index={viewing}
          onIndex={setViewing}
          onClose={() => setViewing(null)}
        />
      )}
    </section>
  )
}
