import { Lock, LockOpen } from 'lucide-react'
import { Button } from '../../../ui'
import { KIND_ICON, KIND_LABEL } from './presets'
import type { Editor } from './useEditor'

/** Every block, the front one first. A locked one cannot be moved by accident. */
export function LayerList({ editor }: { editor: Editor }) {
  const { draft, selected } = editor
  if (!draft.blocks.length) return <p className="muted small">Nothing here yet. Add something above.</p>
  return (
    <div className="stage-layers">
      {[...draft.blocks].reverse().map((block) => {
        const Icon = KIND_ICON[block.kind]
        return (
          <div key={block.id} className={selected.includes(block.id) ? 'on' : ''}>
            <button type="button" onClick={(e) => editor.pick([block.id], e.shiftKey)}>
              <Icon />
              <span className="clamp1">
                {block.kind === 'text' && block.text ? block.text : KIND_LABEL[block.kind]}
              </span>
            </button>
            <Button
              variant="ghost"
              size="icon"
              title={block.locked ? 'Unlock' : 'Lock in place'}
              aria-label={block.locked ? 'Unlock' : 'Lock in place'}
              aria-pressed={block.locked}
              onClick={() => editor.lock(block.id, !block.locked)}
            >
              {block.locked ? <Lock /> : <LockOpen />}
            </Button>
          </div>
        )
      })}
    </div>
  )
}
