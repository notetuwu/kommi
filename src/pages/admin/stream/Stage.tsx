import { type KeyboardEvent, type PointerEvent, useEffect, useRef, useState } from 'react'
import { STREAM_HEIGHT, STREAM_WIDTH, type StreamBlock, type StreamData } from '../../../../shared/types'
import { adminUpdateImageUrl } from '../../../api'
import { BlockView } from '../../../stream/BlockView'
import { snap } from './snap'

interface Props {
  blocks: StreamBlock[]
  css: string
  data: StreamData
  selected: string | null
  onSelect: (id: string | null) => void
  onChange: (id: string, change: Partial<StreamBlock>) => void
  /** A drag begins: where undo goes back to. */
  onStart: () => void
  onRemove: (id: string) => void
  dark: boolean
}

const MIN = 10
const STEPS: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
}

/** The canvas of the editor: blocks are dragged to move them, and by the corner to resize them. */
export function Stage({ blocks, css, data, selected, onSelect, onChange, onStart, onRemove, dark }: Props) {
  const frame = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(0.4)
  const grip = useRef<{ block: StreamBlock; x: number; y: number; size: boolean; moved: boolean } | null>(null)

  useEffect(() => {
    if (!frame.current) return
    const watch = new ResizeObserver(([entry]) => setScale(entry.contentRect.width / STREAM_WIDTH))
    watch.observe(frame.current)
    return () => watch.disconnect()
  }, [])

  const down = (block: StreamBlock, size: boolean) => (e: PointerEvent<HTMLElement>) => {
    if (e.button !== 0) return
    e.stopPropagation()
    e.currentTarget.setPointerCapture(e.pointerId)
    onSelect(block.id)
    grip.current = { block, x: e.clientX, y: e.clientY, size, moved: false }
  }
  const move = (e: PointerEvent<HTMLElement>) => {
    const from = grip.current
    if (!from) return
    const right = (e.clientX - from.x) / scale
    const below = (e.clientY - from.y) / scale
    if (!from.moved && Math.hypot(right, below) * scale < 4) return
    if (!from.moved) onStart()
    from.moved = true
    const { block } = from
    // Holding Alt places freely.
    if (from.size) {
      const w = Math.max(MIN, Math.round(block.w + right))
      const h = Math.max(MIN, Math.round(block.h + below))
      onChange(block.id, e.altKey ? { w, h } : snap.size(block, w, h))
    } else {
      const x = Math.round(block.x + right)
      const y = Math.round(block.y + below)
      onChange(block.id, e.altKey ? { x, y } : snap.place(block, x, y))
    }
  }
  const up = () => {
    grip.current = null
  }
  const key = (block: StreamBlock) => (e: KeyboardEvent) => {
    const step = STEPS[e.key]
    if (e.key === 'Delete' || e.key === 'Backspace') {
      e.preventDefault()
      onRemove(block.id)
    } else if (step) {
      e.preventDefault()
      if (!e.repeat) onStart()
      const by = e.shiftKey ? 10 : 1
      onChange(block.id, { x: block.x + step[0] * by, y: block.y + step[1] * by })
    }
  }
  const handlers = { onPointerMove: move, onPointerUp: up, onPointerCancel: up }

  return (
    <div
      ref={frame}
      className={`stage ${dark ? 'dark' : ''}`}
      style={{ aspectRatio: `${STREAM_WIDTH} / ${STREAM_HEIGHT}` }}
      onPointerDown={() => onSelect(null)}
    >
      <div className="stream-canvas" style={{ width: STREAM_WIDTH, height: STREAM_HEIGHT, scale: String(scale) }}>
        {/* Kept to the canvas, so the artist's own rules cannot change the dashboard. */}
        <style>{css && `@scope (.stage .stream-canvas) { ${css} }`}</style>
        {blocks.map((block) => (
          <BlockView
            key={block.id}
            block={block}
            data={data}
            previewUrl={(id) => adminUpdateImageUrl(id, 'full')}
            still
          />
        ))}
      </div>
      {blocks.map((block) => (
        <button
          key={block.id}
          type="button"
          className={`stage-grip ${block.id === selected ? 'on' : ''}`}
          style={{ left: block.x * scale, top: block.y * scale, width: block.w * scale, height: block.h * scale }}
          aria-label={`Move block: ${block.text || block.kind}`}
          onPointerDown={down(block, false)}
          onFocus={() => onSelect(block.id)}
          onKeyDown={key(block)}
          {...handlers}
        >
          {block.id === selected && <span className="stage-corner" onPointerDown={down(block, true)} {...handlers} />}
        </button>
      ))}
    </div>
  )
}
