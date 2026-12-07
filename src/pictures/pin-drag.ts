import { type KeyboardEvent, type PointerEvent, type TouchEvent, useRef } from 'react'

const share = (value: number) => Math.min(1, Math.max(0, value))
/** A hand is never perfectly still: less movement than this many pixels is a click, not a drag. */
const SLACK = 4
const STEP = 0.01
const ARROWS: Record<string, [number, number]> = {
  ArrowLeft: [-STEP, 0],
  ArrowRight: [STEP, 0],
  ArrowUp: [0, -STEP],
  ArrowDown: [0, STEP],
}

/** Lets a pin be moved over its picture by dragging, with a mouse or a finger, or with the arrow keys. */
export function usePinDrag(spot: { x: number; y: number }, onMove?: (x: number, y: number) => void) {
  const grip = useRef<{ startX: number; startY: number; offX: number; offY: number } | null>(null)
  const dragged = useRef(false)
  if (!onMove) return { handlers: {}, wasDragged: () => false }

  const drop = () => {
    grip.current = null
  }
  const handlers = {
    onPointerDown: (e: PointerEvent<HTMLElement>) => {
      dragged.current = false
      const picture = e.currentTarget.parentElement
      if (e.button !== 0 || !e.isPrimary || !picture) return
      e.currentTarget.setPointerCapture(e.pointerId)
      const box = picture.getBoundingClientRect()
      // Where it was taken hold of, so the pin does not jump to be centred under the pointer.
      const offX = e.clientX - box.left - spot.x * box.width
      const offY = e.clientY - box.top - spot.y * box.height

      grip.current = { startX: e.clientX, startY: e.clientY, offX, offY }
    },
    onPointerMove: (e: PointerEvent<HTMLElement>) => {
      const from = grip.current
      const box = e.currentTarget.parentElement?.getBoundingClientRect()
      if (!from || !box) return
      if (!dragged.current && Math.hypot(e.clientX - from.startX, e.clientY - from.startY) < SLACK) return
      dragged.current = true
      onMove(
        share((e.clientX - from.offX - box.left) / box.width),
        share((e.clientY - from.offY - box.top) / box.height),
      )
    },
    // A second finger means zooming, not moving this pin.
    onTouchMove: (e: TouchEvent<HTMLElement>) => {
      if (e.touches.length > 1) drop()
    },
    onPointerUp: drop,
    onPointerCancel: drop,
    onKeyDown: (e: KeyboardEvent<HTMLElement>) => {
      dragged.current = false
      const step = ARROWS[e.key]
      if (!step) return
      e.preventDefault()
      onMove(share(spot.x + step[0]), share(spot.y + step[1]))
    },
  }

  return { handlers, wasDragged: () => dragged.current }
}
