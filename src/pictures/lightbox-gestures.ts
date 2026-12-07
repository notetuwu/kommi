// Mouse, finger and keyboard handling for the image viewer.

/** Where the picture sits: how far it is zoomed and moved. */
export interface View {
  scale: number
  x: number
  y: number
  dragged: boolean
}

/** The viewer's newest props, read by handlers that are attached only once. */
export interface Live {
  index: number
  count: number
  onIndex: (index: number) => void
  onClose: () => void
}

/** Wires the viewer up, and returns the function that undoes it. */
export function attachGestures(
  box: HTMLDivElement,
  img: HTMLImageElement,
  v: View,
  live: { current: Live },
  apply: () => void,
  setShown: (shown: boolean) => void,
): () => void {
  // The picture's frame; the box itself stands in if the markup ever changes.
  const stage = box.querySelector<HTMLElement>('.lightbox-stage') ?? box
  const go = (i: number) => {
    const { count, onIndex: move } = live.current
    move(((i % count) + count) % count)
  }
  let closing = false
  const close = () => {
    if (closing) return
    closing = true
    setShown(false)
    window.setTimeout(() => live.current.onClose(), 180)
  }

  // Zoom and pan: the picture is scaled around the pointer and moved by dragging.
  const zoomAt = (cx: number, cy: number, next: number) => {
    next = Math.min(8, Math.max(1, next))
    const r = img.getBoundingClientRect()
    // Keep the point under the pointer where it is.
    const px = cx - (r.left + r.width / 2)
    const py = cy - (r.top + r.height / 2)
    v.x -= px * (next / v.scale - 1)
    v.y -= py * (next / v.scale - 1)
    v.scale = next
    if (v.scale === 1) {
      v.x = 0
      v.y = 0
    }
    apply()
  }
  const onWheel = (e: WheelEvent) => {
    e.preventDefault()
    // Over the strip along the bottom, the wheel goes through it sideways.
    // A recording or a video is not zoomed.
    if ((e.target as Element).closest?.('.lightbox-media') || img.hidden) return
    const row = (e.target as Element).closest?.('.lightbox-strip')
    if (row) {
      row.scrollLeft += Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY
      return
    }
    zoomAt(e.clientX, e.clientY, v.scale * (e.deltaY < 0 ? 1.2 : 1 / 1.2))
  }
  const onDouble = (e: MouseEvent) => {
    e.stopPropagation()
    zoomAt(e.clientX, e.clientY, v.scale > 1 ? 1 : 2.5)
  }
  const onMouseDrag = (e: PointerEvent) => {
    if (v.scale === 1 || e.pointerType === 'touch') return // fingers: below
    e.preventDefault()
    v.dragged = false
    const sx = e.clientX - v.x
    const sy = e.clientY - v.y
    img.setPointerCapture(e.pointerId)
    const move = (m: PointerEvent) => {
      v.dragged = true
      v.x = m.clientX - sx
      v.y = m.clientY - sy
      apply()
    }
    img.addEventListener('pointermove', move)
    img.addEventListener('pointerup', () => img.removeEventListener('pointermove', move), { once: true })
  }

  // Fingers: two pinch to zoom, one moves a zoomed picture, and a swipe sideways goes to the next or the one before.
  const fingers = new Map<number, PointerEvent>()
  let swipe: { x: number; y: number } | null = null
  /** The fingers' middle, and how far apart two of them are. */
  const hold = () => {
    const [a, b = a] = [...fingers.values()]
    return {
      x: (a.clientX + b.clientX) / 2,
      y: (a.clientY + b.clientY) / 2,
      gap: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY),
    }
  }
  const onTouchDown = (e: PointerEvent) => {
    if (e.pointerType !== 'touch') return
    fingers.set(e.pointerId, e)
    stage.setPointerCapture(e.pointerId)
    swipe = fingers.size === 1 && v.scale === 1 && live.current.count > 1 ? { x: e.clientX, y: e.clientY } : null
    if (fingers.size === 1) v.dragged = false
  }
  const onTouchMove = (e: PointerEvent) => {
    if (!fingers.has(e.pointerId)) return
    const was = hold()
    fingers.set(e.pointerId, e)
    const now = hold()
    if (swipe) {
      const dx = e.clientX - swipe.x
      if (Math.abs(dx) > 8) {
        v.dragged = true
        img.style.transform = `translate(${dx}px, 0)`
      }
      return
    }
    if (fingers.size > 1 && was.gap) zoomAt(now.x, now.y, v.scale * (now.gap / was.gap))
    if (v.scale > 1) {
      v.dragged = true
      v.x += now.x - was.x
      v.y += now.y - was.y
      apply()
    }
  }
  const onLift = (e: PointerEvent) => {
    if (!fingers.delete(e.pointerId) || !swipe) return
    const dx = e.clientX - swipe.x
    const dy = e.clientY - swipe.y
    swipe = null
    apply()
    if (e.type === 'pointerup' && Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) {
      v.dragged = true
      go(live.current.index + (dx < 0 ? 1 : -1))
    }
  }
  // A tap on the picture doesn't close it with fingers (the cross does, or a tap beside it): swipes and double taps start there.
  let touched = false
  const onAnyDown = (e: PointerEvent) => {
    touched = e.pointerType === 'touch'
    v.dragged = false
  }

  const onKey = (e: KeyboardEvent) => {
    // (Escape closes the viewer only, not the window it's open over.)
    if (e.key === 'Escape') {
      e.preventDefault()
      e.stopPropagation()
      close()
    } else if (live.current.count > 1 && e.key === 'ArrowLeft') go(live.current.index - 1)
    else if (live.current.count > 1 && e.key === 'ArrowRight') go(live.current.index + 1)
  }
  const onClick = (e: MouseEvent) => {
    const t = e.target as HTMLElement
    if (t.closest('.lightbox-x')) return close()
    if (t.closest('.lightbox-bar, .lightbox-strip, .lightbox-nav, .lightbox-media')) return
    // (With the finger captured by the stage, a tap on the picture arrives as one on the stage: told apart by place.)
    if (touched) {
      const r = img.getBoundingClientRect()
      const on = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom
      if (!on && !v.dragged && v.scale === 1) close()
      v.dragged = false
      return
    }
    if (t === img) {
      // A click on the picture closes it unless zoomed.
      if (!v.dragged && v.scale === 1) close()
      v.dragged = false
      return
    }
    close()
  }

  box.addEventListener('wheel', onWheel, { passive: false })
  box.addEventListener('pointerdown', onAnyDown, true)
  box.addEventListener('click', onClick)
  img.addEventListener('dblclick', onDouble)
  img.addEventListener('pointerdown', onMouseDrag)
  stage.addEventListener('pointerdown', onTouchDown)
  stage.addEventListener('pointermove', onTouchMove)
  stage.addEventListener('pointerup', onLift)
  stage.addEventListener('pointercancel', onLift)
  document.addEventListener('keydown', onKey, true)
  const scroll = document.documentElement.style.overflow
  document.documentElement.style.overflow = 'hidden'
  const frame = requestAnimationFrame(() => setShown(true))
  return () => {
    cancelAnimationFrame(frame)
    box.removeEventListener('wheel', onWheel)
    box.removeEventListener('pointerdown', onAnyDown, true)
    box.removeEventListener('click', onClick)
    document.removeEventListener('keydown', onKey, true)
    document.documentElement.style.overflow = scroll
  }
}
