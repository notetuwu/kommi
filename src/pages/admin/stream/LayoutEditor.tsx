import { Cast, Moon, Save, Sun, Undo2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { StreamLayoutInput } from '../../../../shared/schemas/stream'
import { BLOCK_KINDS, type StreamData, type StreamLayoutEntry } from '../../../../shared/types'
import { api } from '../../../api'
import { queries } from '../../../api/queries'
import { useSave } from '../../../api/save'
import { useSite } from '../../../site'
import { withSample } from '../../../stream/values'
import { Button } from '../../../ui'
import { Inspector } from './Inspector'
import { LayerList } from './LayerList'
import { LayoutLink } from './LayoutLink'
import { LayoutSettings } from './LayoutSettings'
import { KIND_ICON, KIND_LABEL, makeBlock } from './presets'
import { SelectionTools } from './SelectionTools'
import { Stage } from './Stage'
import { useEditor } from './useEditor'

interface Props {
  layout: StreamLayoutEntry
  data: StreamData
  onDeleted: () => void
  onDirty: (dirty: boolean) => void
}

/** Arranging one layout. What is saved shows up on stream within a few seconds. */
export function LayoutEditor({ layout, data, onDeleted, onDirty }: Props) {
  const { accent } = useSite().site.settings
  const editor = useEditor(layout)
  const { draft, dirty, blocks } = editor
  const [dark, setDark] = useState(true)
  const [linking, setLinking] = useState(false)
  useEffect(() => onDirty(dirty), [dirty, onDirty])
  const save = useSave({
    save: (input: StreamLayoutInput) => api.saveStream(layout.id, input),
    stores: queries.streamAdmin(),
    done: 'Layout saved',
    onSaved: ({ layouts }, sent) => editor.saved(sent, layouts),
  })
  const title = blocks.length === 1 ? KIND_LABEL[blocks[0].kind] : `${blocks.length} selected`

  return (
    <div className="stream-editor">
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
        <Stage editor={editor} data={withSample(data)} dark={dark} />
        <p className="muted small">
          Drag to move. Shift-click, or draw a frame on an empty spot, to select several. The squares are see-through on
          stream.
        </p>
      </div>

      <div className="card pad stack">
        {blocks.length > 0 ? (
          <div className="row between">
            <h3>{title}</h3>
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
        {blocks.length === 1 ? (
          <Inspector key={blocks[0].id} block={blocks[0]} onChange={(part) => editor.edit(() => part)} />
        ) : blocks.length > 1 ? (
          <p className="muted small">
            They move together now. Press the group button above the canvas to keep them together; double-click to pick
            a single one.
          </p>
        ) : (
          <>
            <div>
              <h3 style={{ marginBottom: 8 }}>On this layout</h3>
              <LayerList editor={editor} />
            </div>
            <LayoutSettings editor={editor} layout={layout} onDeleted={onDeleted} />
          </>
        )}
      </div>
      {linking && <LayoutLink layout={layout} dirty={dirty} onClose={() => setLinking(false)} />}
    </div>
  )
}
