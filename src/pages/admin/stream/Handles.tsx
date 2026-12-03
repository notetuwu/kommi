import type { PointerEvent } from 'react'
import { EDGES, type Edge } from './resize'
import type { Rect } from './snap'

interface Props {
  /** Around what is selected, on the canvas. */
  box: Rect
  scale: number
  onGrab: (edge: Edge) => (e: PointerEvent<HTMLElement>) => void
  handlers: object
}

/** The sides and corners of what is selected, to drag them. */
export function Handles({ box, scale, onGrab, handlers }: Props) {
  return (
    <span
      className="stage-handles"
      style={{ left: box.x * scale, top: box.y * scale, width: box.w * scale, height: box.h * scale }}
    >
      {EDGES.map((edge) => (
        <span
          key={edge}
          className={`${edge} ${edge.length === 2 ? 'corner' : 'side'}`}
          onPointerDown={onGrab(edge)}
          {...handlers}
        />
      ))}
    </span>
  )
}
