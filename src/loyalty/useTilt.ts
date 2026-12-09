import { type PointerEvent, useRef } from 'react'

/** How far the card leans at most, in degrees. */
const LEAN = { x: 10, y: 14 }

/**
 * Leans a card towards the pointer or finger, with the light following it. It writes CSS variables
 * straight onto the element, so moving over it never re-renders the page. Without a pointer over it,
 * the card lies flat again (on phones it sways gently by itself, see loyalty.css).
 */
export function useTilt<Element extends HTMLElement>() {
  const ref = useRef<Element>(null)

  const lean = (x: number, y: number) => {
    const card = ref.current
    if (!card) return

    card.style.setProperty('--rx', `${(0.5 - y) * LEAN.x * 2}deg`)
    card.style.setProperty('--ry', `${(x - 0.5) * LEAN.y * 2}deg`)
    card.style.setProperty('--light-x', `${x * 100}%`)
    card.style.setProperty('--light-y', `${y * 100}%`)
  }

  const onPointerMove = (event: PointerEvent<Element>) => {
    const box = event.currentTarget.getBoundingClientRect()
    ref.current?.classList.add('tilting')
    lean((event.clientX - box.left) / box.width, (event.clientY - box.top) / box.height)
  }

  const onPointerLeave = () => {
    ref.current?.classList.remove('tilting')
    lean(0.5, 0.5)
  }

  return { ref, handlers: { onPointerMove, onPointerLeave, onPointerCancel: onPointerLeave } }
}
