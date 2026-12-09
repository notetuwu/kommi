import { ChevronLeft, ChevronRight, Gift } from 'lucide-react'
import { useState } from 'react'
import type { LoyaltyProgress } from '../../shared/types'
import { t } from '../i18n'
import { useSite } from '../site'
import { Button } from '../ui'
import { PointRow } from './PointRow'
import { nextReward, rewardLabel } from './rewards'
import { StampCard } from './StampCard'

/**
 * A client's loyalty card the way the artist chose to show it, with what comes next and the rewards
 * that are ready. Earlier, full cards can be looked at again. The tracking page, the commission page and
 * the settings preview all use it. Where there is room, the notes sit beside the card; in a narrow
 * column, under it.
 */
export function LoyaltyView({
  progress,
  showReady = true,
  compact = false,
}: {
  progress: LoyaltyProgress
  showReady?: boolean
  /** Always the plain row of points, for where the card would take too much room. */
  compact?: boolean
}) {
  const { settings } = useSite().site
  const { cards, ready } = progress
  const look = compact ? { ...progress.look, style: 'tracker' as const } : progress.look
  /** The card being looked at, by its number. Null: the one being filled, even after a new one starts. */
  const [viewing, setViewing] = useState<number | null>(null)
  const shown = cards.find((one) => one.round === viewing) ?? cards[cards.length - 1]
  const current = shown.round === progress.round

  const { filled, rewards, stamps, round } = shown
  const coming = current ? progress.coming : 0
  const next = current ? nextReward(progress) : null
  const shared = { look, filled, coming, rewards, stamps, round, currency: settings.currency }

  const points = t('loyalty.points', { filled, size: look.size })
  // When the card has its name written on it, the line beside it leads with the points instead.
  const title = look.showName ? points : look.name
  // The card's number is on the card itself and on the arrows under it.
  const under = look.showName ? '' : points
  const flip = (by: number) => setViewing(Math.min(progress.round, Math.max(1, round + by)))

  return (
    <div className="loyalty-view">
      <div className="loyalty-layout">
        <div className="stack tight">
          <div key={round} className="card-flip">
            {look.style === 'card' && <StampCard {...shared} artist={settings.artistName} icon={settings.look.icon} />}
            {look.style === 'tracker' && <PointRow {...shared} />}
          </div>

          {cards.length > 1 && (
            <div className="card-pager">
              <Button
                variant="ghost"
                size="icon"
                aria-label={t('loyalty.previous')}
                disabled={round === 1}
                onClick={() => flip(-1)}
              >
                <ChevronLeft />
              </Button>
              <span className="muted small">{t('loyalty.of', { round, count: cards.length })}</span>
              <Button
                variant="ghost"
                size="icon"
                aria-label={t('loyalty.nextCard')}
                disabled={current}
                onClick={() => flip(1)}
              >
                <ChevronRight />
              </Button>
            </div>
          )}
        </div>

        <div className="stack tight">
          {look.style === 'card' && (
            <span>
              <strong className="loyalty-title">{title}</strong>
              {under && (
                <span className="muted small" style={{ display: 'block' }}>
                  {under}
                </span>
              )}
            </span>
          )}

          {coming > 0 && <span className="small">{t('loyalty.coming', { count: coming })}</span>}
          {next && (
            <span className="muted small">
              {t('loyalty.next', { count: next.away, reward: rewardLabel(next.reward, settings.currency) })}
            </span>
          )}
          {filled === look.size && <span className="muted small">{t('loyalty.full')}</span>}

          {showReady && ready.length > 0 && (
            <div className="loyalty-ready">
              <strong className="small">{t('loyalty.ready')}</strong>
              {ready.map((reward) => (
                <span key={`${reward.round}:${reward.at}`} className="row small" style={{ gap: 8 }}>
                  <Gift />
                  {rewardLabel(reward, settings.currency)}
                </span>
              ))}
              <span className="muted small">{t('loyalty.readyHint')}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
