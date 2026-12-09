import { useState } from 'react'
import { type CardLook, type Stamp, stampSpots } from '../../shared/types'
import { t } from '../i18n'
import { cardPictureStyle } from './picture'
import { type PointReward, pointState } from './rewards'
import { StampPoint } from './StampPoint'
import { useTilt } from './useTilt'

interface Props {
  look: CardLook
  /** Points on this card, and how many the running commission adds. */
  filled: number
  coming: number
  /** The rewards on this card, as they stand for this client. Without a client: the plain rewards. */
  rewards: PointReward[]
  /** What each collected point was for, in order. */
  stamps: Stamp[]
  round: number
  artist: string
  /** The site's icon key, for stamps that show it. */
  icon: string
  currency: string
}

/**
 * The card a client collects stamps on, lying a little in space: it leans towards the pointer and the
 * light moves over it. Stamps and writing lie flat on it, so it leans as one piece.
 */
export function StampCard({ look, filled, coming, rewards, stamps, round, artist, icon, currency }: Props) {
  const { ref, handlers } = useTilt<HTMLDivElement>()
  /** The point whose note is open. */
  const [open, setOpen] = useState<number | null>(null)
  /** Opens one point's note, or closes it; closing another point leaves the open one alone. */
  const showNote = (point: number, show: boolean) =>
    setOpen((current) => {
      if (show) return point

      return current === point ? null : current
    })
  const spots = stampSpots(look.size, look.showName)
  const picture = cardPictureStyle(look)

  return (
    <div ref={ref} className="stamp-scene" {...handlers}>
      <div className={`stamp-card ${look.picture ? 'pictured' : ''}`} style={picture}>
        {look.showName && (
          <div className="stamp-card-name">
            <strong>{look.name}</strong>
            <span>{t('loyalty.by', { artist })}</span>
          </div>
        )}
        {round > 1 && <span className="stamp-card-round">{t('loyalty.card', { round })}</span>}

        {spots.map((spot, at) => {
          const point = at + 1

          return (
            <StampPoint
              key={point}
              spot={spot}
              state={pointState(point, filled, coming)}
              stamp={stamps[at]}
              reward={rewards.find((one) => one.at === point)}
              look={look.stamp}
              icon={icon}
              own={look.stampImage}
              currency={currency}
              open={open === point}
              onOpen={(show) => showNote(point, show)}
            />
          )
        })}
        <span className="stamp-card-light" />
      </div>
    </div>
  )
}
