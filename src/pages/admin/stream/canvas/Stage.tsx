import { useEffect, useRef, useState } from 'react'
import type { StreamData } from '../../../../../shared/types'
import { adminUpdateImageUrl } from '../../../../api'
import { BlockView } from '../../../../stream/BlockView'
import type { Editor } from '../useEditor'
import { Handles } from './Handles'
import { around, type Rect } from './snap'
import { useDrag } from './useDrag'

interface Props {
  editor: Editor
  data: StreamData
  dark: boolean
  /** A screenshot behind the canvas, only to line things up with. */
  backdrop: string
  /** The block whose movement is being shown. `round` starts it again. */
  playing: { id: string; round: number } | null
}

/** The canvas of the editor. */
export function Stage({ editor, data, dark, backdrop, playing }: Props) {
  const { draft, selected, blocks: on } = editor
  const frameRef = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(0.4)
  const { frame, onBlock, onEdge, onEmpty, handlers } = useDrag(editor, scale)

  useEffect(() => {
    if (!frameRef.current) return
    const watch = new ResizeObserver(([entry]) => setScale(entry.contentRect.width / draft.width))
    watch.observe(frameRef.current)

    return () => watch.disconnect()
  }, [draft.width])

  const at = ({ x, y, w, h }: Rect) => ({ left: x * scale, top: y * scale, width: w * scale, height: h * scale })

  return (
    <div className="stage-room">
      <div
        ref={frameRef}
        className={`stage ${dark ? 'dark' : ''}`}
        style={{
          aspectRatio: `${draft.width} / ${draft.height}`,
          maxWidth: `calc(68vh * ${draft.width / draft.height})`,
        }}
        onPointerDown={onEmpty}
        {...handlers}
      >
        {backdrop && <img className="stage-backdrop" src={backdrop} alt="" draggable={false} />}
        <div className="stream-canvas" style={{ width: draft.width, height: draft.height, scale: String(scale) }}>
          {/* Kept to the canvas, so the artist's own rules cannot change the dashboard. */}
          <style>{draft.css && `@scope (.stage .stream-canvas) { ${draft.css} }`}</style>
          {draft.blocks.map((block) => (
            <BlockView
              key={playing?.id === block.id ? `${block.id}-${playing.round}` : block.id}
              block={block}
              play={playing?.id === block.id}
              data={data}
              previewUrl={(id) => adminUpdateImageUrl(id, 'full')}
              still
            />
          ))}
        </div>
        {draft.blocks
          .filter((block) => !block.locked)
          .map((block) => (
            <button
              key={block.id}
              type="button"
              className={`stage-grip ${selected.includes(block.id) ? 'on' : ''}`}
              style={at(block)}
              aria-label={`Block: ${block.text || block.kind}`}
              aria-pressed={selected.includes(block.id)}
              onPointerDown={onBlock(block)}
              onDoubleClick={() => editor.pickOne(block.id)}
              // With the keyboard; a click has selected it by now.
              onFocus={(e) => e.currentTarget.matches(':focus-visible') && editor.pick([block.id])}
              {...handlers}
            />
          ))}
        {on.length > 1 && <span className="stage-group" style={at(around(on))} />}
        {on.some((block) => !block.locked) && (
          <Handles box={around(on)} scale={scale} onGrab={onEdge} handlers={handlers} />
        )}
        {frame && <span className="stage-frame" style={at(frame)} />}
      </div>
    </div>
  )
}
