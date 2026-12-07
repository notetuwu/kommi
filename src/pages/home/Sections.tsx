import { MessageSquareText, PackageCheck, Send } from 'lucide-react'
import { Emotes } from '../../chat/emotes'
import { t } from '../../i18n'
import { Stars } from '../../pictures/images'
import { useSite } from '../../site'
import { StatusBadge } from '../../ui'

export function Steps() {
  return (
    <section className="section">
      <div className="container">
        <div className="section-head">
          <div>
            <span className="eyebrow">{t('home.steps.eyebrow')}</span>
            <h2>{t('home.steps.title')}</h2>
          </div>
        </div>
        <div className="steps">
          <div className="step card">
            <div className="step-num">
              <Send />
            </div>
            <h3>{t('home.steps.sendTitle')}</h3>
            <p>{t('home.steps.sendText')}</p>
          </div>
          <div className="step card">
            <div className="step-num">
              <MessageSquareText />
            </div>
            <h3>{t('home.steps.agreeTitle')}</h3>
            <p>{t('home.steps.agreeText')}</p>
          </div>
          <div className="step card">
            <div className="step-num">
              <PackageCheck />
            </div>
            <h3>{t('home.steps.followTitle')}</h3>
            <p>{t('home.steps.followText')}</p>
          </div>
        </div>
      </div>
    </section>
  )
}

export function Reviews() {
  const { reviews } = useSite().site
  if (!reviews.length) return null

  return (
    <section className="section" id="reviews">
      <div className="container">
        <div className="section-head">
          <div>
            <span className="eyebrow">{t('home.reviews.eyebrow')}</span>
            <h2>{t('home.reviews.title')}</h2>
          </div>
        </div>
        <div className="review-grid">
          {reviews.map((review) => (
            <figure key={review.id} className="review card" style={{ margin: 0 }}>
              <Stars rating={review.rating} />
              <blockquote className="prewrap">
                <Emotes>{review.body}</Emotes>
              </blockquote>
              <cite>{review.author}</cite>
            </figure>
          ))}
        </div>
      </div>
    </section>
  )
}

/** What is being worked on right now. Only an initial of each client is shown. */
export function Queue() {
  const { queue } = useSite().site
  return (
    <section className="section" id="queue">
      <div className="container narrow">
        <div className="section-head">
          <div>
            <span className="eyebrow">{t('home.queue.eyebrow')}</span>
            <h2>{t('home.queue.title')}</h2>
          </div>
          <span className="muted small">{t('home.queue.count', { count: queue.length })}</span>
        </div>
        <div className="queue card">
          {queue.length === 0 && <div className="queue-row muted">{t('home.queue.empty')}</div>}
          {queue.map((item, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: the public queue has no ids, on purpose
            <div key={i} className="queue-row">
              <span className="queue-pos">{i + 1}</span>
              <span className="avatar">{item.label[0]}</span>
              <span className="grow clamp1">
                <strong style={{ fontWeight: 600 }}>{item.typeName || t('home.queue.commission')}</strong>
                <span className="muted"> {t('home.queue.for', { name: item.label })}</span>
              </span>
              <StatusBadge status={item.status} process={item.process} />
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
