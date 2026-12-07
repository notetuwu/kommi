import { Group, Unlink } from 'lucide-react'
import { useRef } from 'react'
import type { StreamBlock } from '../../../../../shared/types'
import { Button } from '../../../../ui'
import { around, fitted, type Rect } from '../canvas/snap'
import { NumberField } from '../fields/fields'
import { Section } from '../fields/Section'
import { blockName, groupName, KIND_ICON } from '../templates/presets'
import type { Editor } from '../useEditor'
import { frontFirst } from './layers'

/** Several selected blocks: each can be opened from here, or taken out of its group. */
export function GroupPanel({ editor }: { editor: Editor }) {
  const { blocks } = editor
  const group = blocks[0].group
  const together = !!group && blocks.every((b) => b.group === group)
  const box = around(blocks)
  // How the blocks were when a box was entered. Every number typed starts from there, so that the "8" of "800"
  // does not squash the group for good.
  const before = useRef<StreamBlock[] | null>(null)
  const reshape = (part: Partial<Rect>) => {
    const start = before.current ?? blocks
    const places = fitted(start, { ...around(start), ...part })
    editor.edit((b) => places.get(b.id) ?? {})
  }

  const entering = {
    onFocus: () => {
      before.current = blocks
    },
    onBlur: () => {
      before.current = null
    },
  }

  return (
    <div className="stack">
      <p className="muted small">
        {together ? 'Press one to change it.' : 'These move together while they are selected. Press one to change it.'}
      </p>
      <div className="stage-layers">
        {frontFirst(blocks).map((block) => {
          const Icon = KIND_ICON[block.kind]
          return (
            <div key={block.id} className="row-item">
              <Icon />
              <button type="button" className="name" onClick={() => editor.pickOne(block.id)}>
                <span className="clamp1">{blockName(block)}</span>
              </button>
              {together && (
                <Button
                  variant="ghost"
                  size="icon"
                  title="Take out of the group"
                  aria-label={`Take ${blockName(block)} out of the group`}
                  onClick={() => editor.release(block.id)}
                >
                  <Unlink />
                </Button>
              )}
            </div>
          )
        })}
      </div>
      <div>
        {together ? (
          <Button variant="secondary" size="sm" onClick={editor.ungroup}>
            <Unlink />
            Break up the group
          </Button>
        ) : (
          <Button variant="secondary" size="sm" onClick={() => editor.group()}>
            <Group />
            Make it a group
          </Button>
        )}
      </div>
      <Section title="Position and size" open>
        <div className="stage-fields">
          <NumberField
            label="From the left"
            min={-3840}
            max={3840}
            value={box.x}
            onChange={(x) => reshape({ x })}
            {...entering}
          />
          <NumberField
            label="From the top"
            min={-3840}
            max={3840}
            value={box.y}
            onChange={(y) => reshape({ y })}
            {...entering}
          />
          <NumberField label="Width" min={20} max={3840} value={box.w} onChange={(w) => reshape({ w })} {...entering} />
          <NumberField
            label="Height"
            min={20}
            max={3840}
            value={box.h}
            onChange={(h) => reshape({ h })}
            {...entering}
          />
        </div>
        <p className="muted small">Width and height stretch the blocks. The text size stays the same.</p>
      </Section>
    </div>
  )
}

/** For a single block that is in a group: the way back to the group, and out of it. */
export function InGroup({ editor, block }: { editor: Editor; block: StreamBlock }) {
  if (!block.group) return null
  return (
    <div className="row wrap" style={{ gap: 4 }}>
      <Button variant="secondary" size="sm" onClick={() => editor.pick([block.id])}>
        <Group />
        {groupName(editor.draft, block.group)}
      </Button>
      <Button variant="ghost" size="sm" onClick={() => editor.release(block.id)}>
        <Unlink />
        Take out
      </Button>
    </div>
  )
}
