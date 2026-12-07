import { useEffect, useRef } from 'react'
import type { Editor } from '../useEditor'

const STEPS: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
}

/** Someone is typing, choosing from a list or has a window open: the keys belong to that. */
const isBusy = (target: EventTarget | null) =>
  (target instanceof Element &&
    !!target.closest('input, textarea, select, [contenteditable="true"], [role="slider"], [role="menu"]')) ||
  !!document.querySelector('dialog[open]')

/** Keyboard shortcuts for the canvas, wherever the pointer is on the page. */
export function useKeys(editor: Editor) {
  const latest = useRef(editor)
  latest.current = editor

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const { draft, blocks, ...run } = latest.current
      if (isBusy(e.target)) return
      const key = e.key.toLowerCase()
      const step = STEPS[e.key]
      const by = e.shiftKey ? 10 : 1
      if (e.ctrlKey || e.metaKey) {
        // Text that is marked somewhere on the page is copied as usual.
        if (key === 'c' && (!blocks.length || window.getSelection()?.toString())) return

        if (key === 'c') run.copy()
        else if (key === 'v') run.paste()
        else if (key === 'x' && blocks.length) {
          run.copy()
          run.remove()
        } else if (key === 'd' && blocks.length) run.duplicate()
        else if (key === 'z') run.undo()
        else if (key === 'a') run.pick(draft.blocks.filter((b) => !b.locked).map((b) => b.id))
        else return
      } else if (!blocks.length) return
      else if (key === 'delete' || key === 'backspace') run.remove()
      else if (key === 'escape') run.pick([])
      else if (step) run.edit((b) => ({ x: b.x + step[0] * by, y: b.y + step[1] * by }))
      else return

      e.preventDefault()
    }

    window.addEventListener('keydown', onKey)

    return () => window.removeEventListener('keydown', onKey)
  }, [])
}
