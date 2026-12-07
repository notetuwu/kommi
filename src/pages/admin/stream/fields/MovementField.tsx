import { Play } from 'lucide-react'
import type { StreamBlock } from '../../../../../shared/types'
import { Button } from '../../../../ui'

type Movement = StreamBlock['animation']

const MOVEMENTS: [Movement, string][] = [
  ['none', 'Still'],
  ['fade', 'Fade in'],
  ['slide', 'Slide in'],
  ['pulse', 'Pulse'],
  ['float', 'Float'],
]

interface Props {
  value: Movement
  onPick: (value: Movement) => void
  onPlay: () => void
}

/** How a block moves. Every button moves the same way while it is pointed at, and the canvas shows it on picking. */
export function MovementField({ value, onPick, onPlay }: Props) {
  return (
    <>
      <div className="stage-moves">
        {MOVEMENTS.map(([key, name]) => (
          <button key={key} type="button" aria-pressed={value === key} onClick={() => onPick(key)}>
            <span className={`demo anim-${key}`} />
            {name}
          </button>
        ))}
      </div>
      {value !== 'none' && (
        <div>
          <Button variant="secondary" size="sm" onClick={onPlay}>
            <Play />
            Play again
          </Button>
        </div>
      )}
    </>
  )
}
