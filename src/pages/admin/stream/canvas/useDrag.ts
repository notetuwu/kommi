import { type PointerEvent, useRef, useState } from 'react'
import type { StreamBlock } from '../../../../../shared/types'
import type { Editor } from '../useEditor'
import { type Edge, resizedBlocks } from './resize'
import { moved, type Rect, touches } from './snap'

interface Grip {
  kind: 'move' | 'size' | 'frame'
  x: number
  y: number
  blocks: StreamBlock[]
  started: boolean
  /** For resizing: which side or corner is held. */
  edge?: Edge
}

/** Less movement than this many pixels is a click. */
const SLACK = 4

/** Dragging on the canvas: moving the selected blocks, resizing one, or drawing a frame around several. */
export function useDrag(editor: Editor, scale: number) {
  const { draft, selected } = editor
  const grip = useRef<Grip | null>(null)
  const [frame, setFrame] = useState<Rect | null>(null)

  const begin = (e: PointerEvent<HTMLElement>, kind: Grip['kind'], blocks: StreamBlock[], edge?: Edge) => {
    e.stopPropagation()
    // Text marked elsewhere on the page would be what Ctrl+C copies.
    window.getSelection()?.removeAllRanges()
    e.currentTarget.setPointerCapture(e.pointerId)
    grip.current = { kind, x: e.clientX, y: e.clientY, blocks, started: false, edge }
  }

  const onBlock = (block: StreamBlock) => (e: PointerEvent<HTMLElement>) => {
    if (e.button !== 0) return

    if (e.shiftKey) {
      e.stopPropagation()
      editor.pick([block.id], true)

      return
    }

    // A block that is selected already brings along the others; a new one brings its group.
    const ids = selected.includes(block.id)
      ? selected
      : draft.blocks.filter((b) => b.id === block.id || (block.group && b.group === block.group)).map((b) => b.id)
    if (ids !== selected) editor.pick([block.id])

    begin(
      e,
      'move',
      draft.blocks.filter((b) => ids.includes(b.id)),
    )
  }

  const onEdge = (edge: Edge) => (e: PointerEvent<HTMLElement>) => {
    if (e.button === 0) begin(e, 'size', editor.blocks, edge)
  }
  const onEmpty = (e: PointerEvent<HTMLElement>) => {
    if (e.button !== 0) return
    if (!e.shiftKey) editor.pick([])
    begin(e, 'frame', [])
  }

  const onPointerMove = (e: PointerEvent<HTMLElement>) => {
    const from = grip.current
    if (!from) return
    e.stopPropagation()
    const [right, down] = [e.clientX - from.x, e.clientY - from.y]
    if (!from.started && Math.hypot(right, down) < SLACK) return
    if (!from.started && from.kind !== 'frame') editor.keep()
    from.started = true

    if (from.kind === 'frame') {
      const box = e.currentTarget.getBoundingClientRect()
      setFrame({
        x: (Math.min(from.x, e.clientX) - box.left) / scale,
        y: (Math.min(from.y, e.clientY) - box.top) / scale,
        w: Math.abs(right) / scale,
        h: Math.abs(down) / scale,
      })
    } else if (from.edge) {
      const options = { canvas: draft, free: e.altKey, even: e.shiftKey }
      editor.drag(resizedBlocks(from.blocks, from.edge, right / scale, down / scale, options))
    } else editor.drag(moved(from.blocks, right / scale, down / scale, draft, e.altKey))
  }

  const end = (e: PointerEvent<HTMLElement>) => {
    if (!grip.current) return
    e.stopPropagation()

    if (frame) {
      const inside = draft.blocks.filter((b) => !b.locked && touches(b, frame)).map((b) => b.id)
      editor.pick(e.shiftKey ? [...selected, ...inside] : inside)
    }

    grip.current = null
    setFrame(null)
  }

  return { frame, onBlock, onEdge, onEmpty, handlers: { onPointerMove, onPointerUp: end, onPointerCancel: end } }
}
