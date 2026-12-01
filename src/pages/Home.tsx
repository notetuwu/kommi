import { t } from '../i18n'
import { PublicShell, useSite } from '../site'
import { Gallery } from './home/Gallery'
import { Hero } from './home/Hero'
import { Offers } from './home/Offers'
import { Queue, Reviews, Steps } from './home/Sections'
import { TrackBox } from './home/TrackBox'

export default function Home() {
  const { settings } = useSite().site
  return (
    <PublicShell home>
      <Hero />
      {settings.bio && (
        <section className="section" style={{ paddingTop: 0 }}>
          <div className="container narrow">
            <p className="prewrap" style={{ fontSize: '1.08rem' }}>
              {settings.bio}
            </p>
          </div>
        </section>
      )}

      <Gallery />
      <Offers />
      {settings.showSteps && <Steps />}
      <Reviews />
      {settings.showQueue && <Queue />}
      <TrackBox />
      {settings.terms && (
        <section className="section">
          <div className="container narrow">
            <div className="section-head">
              <div>
                <span className="eyebrow">{t('home.terms.eyebrow')}</span>
                <h2>{t('home.terms.title')}</h2>
              </div>
            </div>
            <div className="card pad">
              <p className="prewrap muted">{settings.terms}</p>
            </div>
          </div>
        </section>
      )}
    </PublicShell>
  )
}
