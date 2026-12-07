import { ChevronRight, Folder, Lock, LockOpen } from 'lucide-react'
import { useState } from 'react'
import type { StreamBlock } from '../../../../../shared/types'
import { Button } from '../../../../ui'
import { blockName, groupName, KIND_ICON } from '../templates/presets'
import type { Editor } from '../useEditor'
import { LayerName } from './LayerName'
import { frontFirst, groupKey } from './layers'
import { type LayerDrag, useLayerDrag } from './useLayerDrag'

interface LayerProps {
  editor: Editor
  block: StreamBlock
  drag: LayerDrag
}

/** One block in the list. */
function Layer({ editor, block, drag }: LayerProps) {
  const Icon = KIND_ICON[block.kind]
  const lock = block.locked ? 'Unlock' : 'Lock in place'
  const pick = (more: boolean) => (more ? editor.pick([block.id], true) : editor.pickOne(block.id))

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: the name inside is the button; the row only makes it easier to hit
    // biome-ignore lint/a11y/useKeyWithClickEvents: see above
    <div
      {...drag.row(block.id, false)}
      className={`row-item ${editor.selected.includes(block.id) ? 'on' : ''} ${drag.mark(block.id)}`}
      onClick={(e) => pick(e.shiftKey)}
    >
      <Icon />
      <LayerName name={blockName(block)} onRename={(name) => editor.nameBlock(block.id, name)} />
      <Button
        variant="ghost"
        size="icon"
        title={lock}
        aria-label={lock}
        aria-pressed={block.locked}
        onClick={(e) => {
          e.stopPropagation()
          editor.lock(block.id, !block.locked)
        }}
      >
        {block.locked ? <Lock /> : <LockOpen />}
      </Button>
    </div>
  )
}

/** Every block, the front one first. Groups are folders; everything can be dragged elsewhere. */
export function LayerList({ editor }: { editor: Editor }) {
  const { draft, selected } = editor
  const [open, setOpen] = useState<string[]>([])
  const drag = useLayerDrag(editor.dropLayer)
  if (!draft.blocks.length) return <p className="muted small">Nothing here yet. Add something on the right.</p>
  const front = frontFirst(draft.blocks)

  return (
    <div className="stage-layers">
      {front.map((block, index) => {
        if (!block.group) return <Layer key={block.id} editor={editor} block={block} drag={drag} />
        if (front[index - 1]?.group === block.group) return null
        const members = front.filter((b) => b.group === block.group)
        const unfolded = open.includes(block.group)
        const ids = members.map((b) => b.id)
        const key = groupKey(block.group)

        return (
          <div key={block.group}>
            {/* biome-ignore lint/a11y/noStaticElementInteractions: the name inside is the button; the row only makes it easier to hit */}
            {/* biome-ignore lint/a11y/useKeyWithClickEvents: see above */}
            <div
              {...drag.row(key, true)}
              className={`row-item ${ids.every((id) => selected.includes(id)) ? 'on' : ''} ${drag.mark(key)}`}
              onClick={(e) => {
                editor.pick(ids, e.shiftKey)
                if (!e.shiftKey) setOpen(unfolded ? open.filter((id) => id !== block.group) : [...open, block.group])
              }}
            >
              <ChevronRight className={unfolded ? 'fold open' : 'fold'} />
              <Folder />
              <LayerName
                name={groupName(draft, block.group)}
                unfolded={unfolded}
                onRename={(name) => editor.nameGroup(block.group, name)}
              />
              <span className="muted small">{members.length}</span>
            </div>
            {unfolded && (
              <div className="inside">
                {members.map((member) => (
                  <Layer key={member.id} editor={editor} block={member} drag={drag} />
                ))}
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}
