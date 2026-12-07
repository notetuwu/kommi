import { type PointerEvent, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'

export const MAX_ZOOM = 6
const SLACK = 4

const distance = (a: Touch, b: Touch) => Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)

/**
 * Zooms a picture inside a frame that scrolls: with the mouse wheel, two fingers or buttons, always
 * towards the pointer. Zoomed in, the picture is moved by dragging it, or with one finger.
 */
export function useZoom() {
  const frame = useRef<HTMLDivElement>(null)
  const picture = useRef<HTMLDivElement>(null)
  const [zoom, setZoom] = useState(1)
  /** The sizes at which the whole picture fits; zooming starts from these and the frame keeps its height. */
  const [fit, setFit] = useState({ width: 0, height: 0 })
  /** The spot on the picture that has to stay under the pointer after the next change. */
  const anchor = useRef<{ x: number; y: number; clientX: number; clientY: number } | null>(null)
  const live = useRef(zoom)

  live.current = zoom

  const zoomTo = useCallback((wanted: number, clientX?: number, clientY?: number) => {
    const box = picture.current?.getBoundingClientRect()
    const view = frame.current?.getBoundingClientRect()
    if (!box?.width || !view) return
    const next = Math.min(MAX_ZOOM, Math.max(1, wanted))
    const atX = clientX ?? view.left + view.width / 2
    const atY = clientY ?? view.top + view.height / 2

    anchor.current = { x: (atX - box.left) / box.width, y: (atY - box.top) / box.height, clientX: atX, clientY: atY }
    if (live.current === 1) setFit({ width: box.width, height: view.height })
    setZoom(next)
  }, [])

  // biome-ignore lint/correctness/useExhaustiveDependencies: runs when the zoom has changed on screen
  useLayoutEffect(() => {
    const box = picture.current?.getBoundingClientRect()
    const at = anchor.current

    anchor.current = null
    if (!box || !at || !frame.current) return
    frame.current.scrollLeft += box.left + at.x * box.width - at.clientX
    frame.current.scrollTop += box.top + at.y * box.height - at.clientY
  }, [zoom])

  // React listens to these passively, which would not let them stop the window from scrolling or zooming too.
  useEffect(() => {
    const element = frame.current
    if (!element) return
    let pinch: { distance: number; zoom: number } | null = null
    const wheel = (e: WheelEvent) => {
      // Nothing left to zoom out of: let the window scroll.
      if (live.current === 1 && e.deltaY > 0) return
      e.preventDefault()
      zoomTo(live.current * Math.exp(-e.deltaY * 0.0015), e.clientX, e.clientY)
    }

    const start = (e: TouchEvent) => {
      if (e.touches.length !== 2) return
      e.preventDefault()
      pinch = { distance: distance(e.touches[0], e.touches[1]), zoom: live.current }
    }

    const move = (e: TouchEvent) => {
      if (!pinch || e.touches.length !== 2) return
      e.preventDefault()
      const [a, b] = e.touches
      const wanted = (pinch.zoom * distance(a, b)) / pinch.distance

      zoomTo(wanted, (a.clientX + b.clientX) / 2, (a.clientY + b.clientY) / 2)
    }

    const end = (e: TouchEvent) => {
      if (e.touches.length < 2) pinch = null
    }

    element.addEventListener('wheel', wheel, { passive: false })
    element.addEventListener('touchstart', start, { passive: false })
    element.addEventListener('touchmove', move, { passive: false })
    element.addEventListener('touchend', end)
    element.addEventListener('touchcancel', end)

    return () => {
      element.removeEventListener('wheel', wheel)
      element.removeEventListener('touchstart', start)
      element.removeEventListener('touchmove', move)
      element.removeEventListener('touchend', end)
      element.removeEventListener('touchcancel', end)
    }
  }, [zoomTo])

  // Moving the zoomed picture with the mouse. Fingers scroll the frame by themselves.
  const grip = useRef<{ x: number; y: number; left: number; top: number } | null>(null)
  const panned = useRef(false)
  const drop = () => {
    grip.current = null
  }
  const pan = {
    onPointerDown: (e: PointerEvent<HTMLElement>) => {
      panned.current = false
      if (zoom === 1 || e.pointerType !== 'mouse' || e.button !== 0 || !frame.current) return
      e.currentTarget.setPointerCapture(e.pointerId)
      grip.current = { x: e.clientX, y: e.clientY, left: frame.current.scrollLeft, top: frame.current.scrollTop }
    },
    onPointerMove: (e: PointerEvent<HTMLElement>) => {
      const from = grip.current
      if (!from || !frame.current) return
      const right = e.clientX - from.x
      const down = e.clientY - from.y
      if (!panned.current && Math.hypot(right, down) < SLACK) return
      panned.current = true
      frame.current.scrollLeft = from.left - right
      frame.current.scrollTop = from.top - down
    },
    onPointerUp: drop,
    onPointerCancel: drop,
  }

  const zoomed = zoom > 1

  return {
    frame,
    picture,
    zoom,
    zoomTo,
    pan,
    /** The last click was the end of moving the picture. */
    wasPanned: () => panned.current,
    frameStyle: zoomed ? { height: fit.height } : undefined,
    pictureStyle: zoomed ? { width: fit.width * zoom } : undefined,
  }
}
