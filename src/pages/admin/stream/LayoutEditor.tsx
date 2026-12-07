import { Cast, Moon, Save, Sun, Undo2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { StreamLayoutInput } from '../../../../shared/schemas/stream'
import { BLOCK_KINDS, type StreamAdmin, type StreamLayoutEntry } from '../../../../shared/types'
import { api } from '../../../api'
import { queries } from '../../../api/queries'
import { useSave } from '../../../api/save'
import { useSite } from '../../../site'
import { withSample } from '../../../stream/values'
import { Button } from '../../../ui'
import { BackdropButton } from './BackdropButton'
import { Stage } from './canvas/Stage'
import { useKeys } from './canvas/useKeys'
import { Inspector } from './Inspector'
import { LayoutLink } from './LayoutLink'
import { LayoutSettings } from './LayoutSettings'
import { BoxContents } from './layers/BoxContents'
import { GroupPanel, InGroup } from './layers/GroupPanel'
import { LayerList } from './layers/LayerList'
import { SelectionTools } from './layers/SelectionTools'
import { blockName, groupName, KIND_ICON, KIND_LABEL, makeBlock } from './templates/presets'
import { useBackdrop } from './useBackdrop'
import { useEditor } from './useEditor'

interface Props {
  layout: StreamLayoutEntry
  stream: StreamAdmin
  onDeleted: () => void
  onDirty: (dirty: boolean) => void
}

/** Arranging one layout. What is saved shows up on stream within a few seconds. */
export function LayoutEditor({ layout, stream, onDeleted, onDirty }: Props) {
  const { accent } = useSite().site.settings
  const editor = useEditor(layout)
  const { draft, dirty, blocks } = editor
  const [dark, setDark] = useState(true)
  const { backdrop, choose, clear } = useBackdrop(layout.id)
  const [playing, setPlaying] = useState<{ id: string; round: number } | null>(null)
  const [linking, setLinking] = useState(false)

  useKeys(editor)

  // The movement is shown for a moment; after that the block stands still again.
  useEffect(() => {
    const stop = playing && setTimeout(() => setPlaying(null), 4500)
    return () => {
      if (stop) clearTimeout(stop)
    }
  }, [playing])

  useEffect(() => onDirty(dirty), [dirty, onDirty])

  const save = useSave({
    save: (input: StreamLayoutInput) => api.saveStream(layout.id, input),
    stores: queries.streamAdmin(),
    done: 'Layout saved',
    onSaved: ({ layouts }, sent) => editor.saved(sent, layouts),
  })

  const group = blocks.length > 1 && blocks[0].group
  const oneGroup = group && blocks.every((b) => b.group === group) ? groupName(draft, group) : null
  const title = blocks.length === 1 ? blockName(blocks[0]) : (oneGroup ?? `${blocks.length} selected`)

  return (
    <div className="stream-editor">
      <div className="stack">
        <div className="card pad stack">
          <div className="row wrap between">
            <div className="row" style={{ gap: 4 }}>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Undo"
                title="Undo (Ctrl+Z)"
                disabled={!editor.canUndo}
                onClick={editor.undo}
              >
                <Undo2 />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Change the backdrop"
                title="Light or dark squares (only here, not on stream)"
                onClick={() => setDark(!dark)}
              >
                {dark ? <Sun /> : <Moon />}
              </Button>
              <BackdropButton on={!!backdrop} onChoose={(file) => void choose(file)} onClear={clear} />
              {blocks.length > 0 && <SelectionTools editor={editor} />}
            </div>
            <div className="row">
              <Button variant="secondary" size="sm" onClick={() => setLinking(true)}>
                <Cast />
                Put it on stream
              </Button>
              <Button size="sm" loading={save.isPending} disabled={!dirty} onClick={() => save.mutate(draft)}>
                {!save.isPending && <Save />}
                {dirty ? 'Save' : 'Saved'}
              </Button>
            </div>
          </div>
          <Stage
            editor={editor}
            data={withSample({ ...stream.data, words: draft.words })}
            dark={dark}
            backdrop={backdrop}
            playing={playing}
          />
          <p className="muted small">
            Drag to move, and the sides or corners to resize. Shift-click, or draw a frame on an empty spot, to select
            several. Ctrl+C, Ctrl+V and Delete work too. The squares are see-through on stream.
          </p>
        </div>
        <div className="card pad">
          <h3>On this layout</h3>
          <p className="muted small" style={{ margin: '2px 0 8px' }}>
            Drag to change the order, or into and out of folders. Double-click a name to change it.
          </p>
          <LayerList editor={editor} />
        </div>
      </div>

      <div className="card pad stack">
        {blocks.length > 0 ? (
          <div className="row between">
            <h3 className="clamp1">{title}</h3>
            <Button variant="ghost" size="sm" onClick={() => editor.pick([])}>
              Done
            </Button>
          </div>
        ) : (
          <div>
            <h3>Add</h3>
            <div className="stage-add">
              {BLOCK_KINDS.map((kind) => {
                const Icon = KIND_ICON[kind]
                return (
                  <button key={kind} type="button" onClick={() => editor.add([makeBlock(kind, accent, draft)])}>
                    <Icon />
                    {KIND_LABEL[kind]}
                  </button>
                )
              })}
            </div>
          </div>
        )}
        {blocks.length === 1 && (
          <>
            <InGroup editor={editor} block={blocks[0]} />
            <BoxContents editor={editor} box={blocks[0]} />
            <Inspector
              key={blocks[0].id}
              block={blocks[0]}
              stream={stream}
              onChange={(part) => editor.edit(() => part)}
              onPlay={() => setPlaying((was) => ({ id: blocks[0].id, round: (was?.round ?? 0) + 1 }))}
            />
          </>
        )}
        {blocks.length > 1 && <GroupPanel editor={editor} />}
        {blocks.length === 0 && <LayoutSettings editor={editor} layout={layout} onDeleted={onDeleted} />}
      </div>
      {linking && <LayoutLink layout={layout} dirty={dirty} onClose={() => setLinking(false)} />}
    </div>
  )
}
