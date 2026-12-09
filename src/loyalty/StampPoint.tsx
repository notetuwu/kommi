import { Check, Gift } from 'lucide-react'
import type { CSSProperties } from 'react'
import { CARD, type Spot, type Stamp } from '../../shared/types'
import { stampImageUrl } from '../api/loyalty'
import { iconUrl } from '../look/look'
import { type PointReward, pointNote, type pointState } from './rewards'

interface Props {
  spot: Spot
  state: ReturnType<typeof pointState>
  stamp: Stamp | undefined
  reward: PointReward | undefined
  /** What a stamp shows: a tick, the site's icon, or the artist's own stamp picture (its key in `own`). */
  look: 'tick' | 'icon' | 'own'
  icon: string
  own: string
  currency: string
  /** This point's note is open. */
  open: boolean
  onOpen: (open: boolean) => void
}

const percent = (value: number, of: number) => `${(value / of) * 100}%`

/** How far the note is moved to the left of the point: less near the left side, more near the right. */
function noteShift(spot: Spot): string {
  const across = spot.x / CARD.width
  if (across < 0.25) return '-15%'
  if (across > 0.75) return '-85%'

  return '-50%'
}

/** In the top half of the card the note opens under the point, so it stays on the card. */
const noteSide = (spot: Spot) => (spot.y / CARD.height < 0.45 ? 'below' : 'above')

/**
 * One point on the card. Pointing at it, focusing it or tapping it opens a small note: what the stamp
 * was for, or the reward that waits there.
 */
export function StampPoint({ spot, state, stamp, reward, look, icon, own, currency, open, onOpen }: Props) {
  const lines = pointNote(state, stamp, reward, currency)
  // An own stamp that has no picture yet shows the tick.
  const shows = look === 'own' && !own ? 'tick' : look
  const place: CSSProperties = {
    left: percent(spot.x, CARD.width),
    top: percent(spot.y, CARD.height),
    width: percent(spot.r * 2, CARD.width),
    height: percent(spot.r * 2, CARD.height),
  }

  return (
    <button
      type="button"
      className={`stamp ${state} shows-${shows} ${reward ? 'reward' : ''} ${open && lines.length ? 'noted' : ''}`}
      style={place}
      aria-label={lines.join('. ') || undefined}
      tabIndex={lines.length ? 0 : -1}
      onPointerEnter={(e) => e.pointerType === 'mouse' && onOpen(true)}
      onPointerLeave={(e) => e.pointerType === 'mouse' && onOpen(false)}
      onFocus={() => onOpen(true)}
      onBlur={() => onOpen(false)}
      // Only ever opens: a click also focuses, and the mouse is over it already, so a toggle would close
      // the note it just opened. It closes when the pointer leaves or the focus moves on.
      onClick={() => onOpen(true)}
    >
      {state === 'stamped' && shows === 'icon' && <img src={iconUrl(icon)} alt="" />}
      {state === 'stamped' && shows === 'own' && <img src={stampImageUrl(own)} alt="" />}
      {state === 'stamped' && shows === 'tick' && <Check />}
      {state !== 'stamped' && reward && <Gift />}
      {state === 'stamped' && reward && (
        <span className="stamp-badge">
          <Gift />
        </span>
      )}

      {open && lines.length > 0 && (
        <span
          className={`stamp-note ${noteSide(spot)}`}
          style={{ '--shift': noteShift(spot) } as CSSProperties}
          role="tooltip"
        >
          <strong>{lines[0]}</strong>
          {lines.slice(1).map((line) => (
            <span key={line}>{line}</span>
          ))}
        </span>
      )}
    </button>
  )
}
