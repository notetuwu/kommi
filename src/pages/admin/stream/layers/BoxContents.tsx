import { FolderInput } from 'lucide-react'
import type { StreamBlock } from '../../../../../shared/types'
import { Button } from '../../../../ui'
import type { Editor } from '../useEditor'

/** Whether a block lies on a box, as a whole. */
const on = (box: StreamBlock, b: StreamBlock) =>
  b.x >= box.x && b.y >= box.y && b.x + b.w <= box.x + box.w && b.y + b.h <= box.y + box.h

/** For a box with loose blocks on it: makes one folder of them all. */
export function BoxContents({ editor, box }: { editor: Editor; box: StreamBlock }) {
  const inside = editor.draft.blocks.filter((b) => b.id !== box.id && !b.group && on(box, b))
  if (box.kind !== 'box' || box.group || !inside.length) return null

  return (
    <div>
      <Button variant="secondary" size="sm" onClick={() => editor.group([box.id, ...inside.map((b) => b.id)])}>
        <FolderInput />
        Make a folder with the {inside.length} on it
      </Button>
    </div>
  )
}
