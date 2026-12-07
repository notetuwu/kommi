import { BringToFront, Copy, Group, SendToBack, Trash2, Ungroup } from 'lucide-react'
import { Button } from '../../../../ui'
import type { Editor } from '../useEditor'

/** What can be done with everything that is selected. */
export function SelectionTools({ editor }: { editor: Editor }) {
  const { blocks } = editor
  const together = blocks.length > 1 && blocks.every((b) => b.group && b.group === blocks[0].group)
  const tool = (label: string, Icon: typeof Copy, run: () => void) => (
    <Button variant="ghost" size="icon" title={label} aria-label={label} onClick={run}>
      <Icon />
    </Button>
  )

  return (
    <span className="row" style={{ gap: 2 }}>
      {blocks.length > 1 &&
        (together ? tool('Ungroup', Ungroup, editor.ungroup) : tool('Group: move as one', Group, () => editor.group()))}
      {tool('To the front', BringToFront, () => editor.layer(true))}
      {tool('To the back', SendToBack, () => editor.layer(false))}
      {tool('Duplicate', Copy, editor.duplicate)}
      {tool('Delete', Trash2, editor.remove)}
    </span>
  )
}
