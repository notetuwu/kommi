import { ChevronRight, Folder, Lock, LockOpen } from 'lucide-react'
import { useState } from 'react'
import type { StreamBlock } from '../../../../shared/types'
import { Button } from '../../../ui'
import { LayerName } from './LayerName'
import { blockName, groupName, KIND_ICON } from './presets'
import type { Editor } from './useEditor'

/** One block in the list. */
function Layer({ editor, block }: { editor: Editor; block: StreamBlock }) {
  const Icon = KIND_ICON[block.kind]
  const lock = block.locked ? 'Unlock' : 'Lock in place'
  return (
    <div className={`row-item ${editor.selected.includes(block.id) ? 'on' : ''}`}>
      <Icon />
      <LayerName
        name={blockName(block)}
        // Inside an open folder, a click means this block alone.
        onPick={(e) => (e.shiftKey ? editor.pick([block.id], true) : editor.pickOne(block.id))}
        onRename={(name) => editor.nameBlock(block.id, name)}
      />
      <Button
        variant="ghost"
        size="icon"
        title={lock}
        aria-label={lock}
        aria-pressed={block.locked}
        onClick={() => editor.lock(block.id, !block.locked)}
      >
        {block.locked ? <Lock /> : <LockOpen />}
      </Button>
    </div>
  )
}

/** Every block, the front one first. Groups are folders that can be opened. */
export function LayerList({ editor }: { editor: Editor }) {
  const { draft, selected } = editor
  const [open, setOpen] = useState<string[]>([])
  if (!draft.blocks.length) return <p className="muted small">Nothing here yet. Add something on the right.</p>
  const front = [...draft.blocks].reverse()
  return (
    <div className="stage-layers">
      {front.map((block, index) => {
        if (!block.group) return <Layer key={block.id} editor={editor} block={block} />
        // A folder stands where its front block is.
        if (front.findIndex((b) => b.group === block.group) !== index) return null
        const members = front.filter((b) => b.group === block.group)
        const unfolded = open.includes(block.group)
        const ids = members.map((b) => b.id)
        return (
          <div key={block.group}>
            <div className={`row-item ${ids.every((id) => selected.includes(id)) ? 'on' : ''}`}>
              <button
                type="button"
                className={`fold ${unfolded ? 'open' : ''}`}
                aria-expanded={unfolded}
                aria-label={unfolded ? 'Close the folder' : 'Open the folder'}
                onClick={() => setOpen(unfolded ? open.filter((id) => id !== block.group) : [...open, block.group])}
              >
                <ChevronRight />
              </button>
              <Folder />
              <LayerName
                name={groupName(draft, block.group)}
                onPick={(e) => editor.pick(ids, e.shiftKey)}
                onRename={(name) => editor.nameGroup(block.group, name)}
              />
              <span className="muted small">{members.length}</span>
            </div>
            {unfolded && (
              <div className="inside">
                {members.map((member) => (
                  <Layer key={member.id} editor={editor} block={member} />
                ))}
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}
