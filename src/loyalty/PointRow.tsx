import { Check, Gift } from 'lucide-react'
import type { CardLook, Stamp } from '../../shared/types'
import { t } from '../i18n'
import { type PointReward, pointNote, pointState } from './rewards'

interface Props {
  look: CardLook
  filled: number
  coming: number
  rewards: PointReward[]
  stamps: Stamp[]
  round: number
  currency: string
}

/** The plain way to show a card: a row of points, the rewards marked on it. Each point tells what it was for. */
export function PointRow({ look, filled, coming, rewards, stamps, round, currency }: Props) {
  return (
    <div className="point-row-wrap">
      <div className="row between">
        <strong>{look.name}</strong>
        <span className="muted small">
          {round > 1 && `${t('loyalty.card', { round })} · `}
          {t('loyalty.points', { filled, size: look.size })}
        </span>
      </div>
      <div className="point-row">
        {Array.from({ length: look.size }, (_, at) => {
          const point = at + 1
          const reward = rewards.find((one) => one.at === point)
          const state = pointState(point, filled, coming)
          const note = pointNote(state, stamps[at], reward, currency).join('\n')

          return (
            <span
              key={point}
              className={`point ${state} ${reward ? 'reward' : ''}`}
              title={note || undefined}
              role="img"
              aria-label={note || t('loyalty.points', { filled: point, size: look.size })}
            >
              {state === 'stamped' && !reward && <Check />}
              {reward && <Gift />}
            </span>
          )
        })}
      </div>
    </div>
  )
}
