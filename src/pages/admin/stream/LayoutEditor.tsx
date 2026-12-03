import { Moon, Plus, Save, Sun, Trash2, Undo2 } from 'lucide-react'
import { useState } from 'react'
import type { StreamLayoutInput } from '../../../../shared/schemas/stream'
import { BLOCK_KINDS, type StreamData, type StreamLayoutEntry } from '../../../../shared/types'
import { api } from '../../../api'
import { queries } from '../../../api/queries'
import { useSave } from '../../../api/save'
import { useSite } from '../../../site'
import { withSample } from '../../../stream/values'
import { Button, Field } from '../../../ui'
import { Inspector } from './Inspector'
import { LayoutLink } from './LayoutLink'
import { KIND_LABEL, makeBlock } from './presets'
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
  const { draft, block, dirty } = editor
  const [dark, setDark] = useState(true)
  onDirty(dirty)
  const save = useSave({
    save: (input: StreamLayoutInput) => api.saveStream(layout.id, input),
    stores: queries.streamAdmin(),
    done: 'Layout saved',
    onSaved: ({ layouts }, sent) => editor.saved(sent, layouts),
  })
  const remove = useSave({
    save: () => api.deleteStream(layout.id),
    stores: queries.streamAdmin(),
    done: 'Layout deleted',
    onSaved: onDeleted,
  })

  return (
    <div className="stream-editor">
      <div className="stack">
        <div className="card pad stack">
          <div className="row wrap between">
            <div className="row wrap" style={{ gap: 4 }}>
              {BLOCK_KINDS.map((kind) => (
                <Button key={kind} variant="ghost" size="sm" onClick={() => editor.add(makeBlock(kind, accent))}>
                  <Plus />
                  {KIND_LABEL[kind]}
                </Button>
              ))}
            </div>
            <div className="row">
              <Button
                variant="ghost"
                size="icon"
                aria-label="Undo"
                title="Undo"
                disabled={!editor.canUndo}
                onClick={editor.undo}
              >
                <Undo2 />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Change the backdrop"
                title="Change the backdrop (only here, not on stream)"
                onClick={() => setDark(!dark)}
              >
                {dark ? <Sun /> : <Moon />}
              </Button>
              <Button size="sm" loading={save.isPending} disabled={!dirty} onClick={() => save.mutate(draft)}>
                {!save.isPending && <Save />}
                {dirty ? 'Save' : 'Saved'}
              </Button>
            </div>
          </div>
          <Stage
            blocks={draft.blocks}
            css={draft.css}
            data={withSample(data)}
            selected={editor.selected}
            onSelect={editor.setSelected}
            onChange={editor.change}
            onStart={editor.keep}
            onRemove={editor.remove}
            dark={dark}
          />
          <p className="muted small">
            Drag a block to move it, and its corner to resize it. Hold Alt to place it freely. The squares in the
            background are see-through on stream.
          </p>
        </div>
        <LayoutLink layout={layout} />
      </div>

      <div className="stack">
        {block ? (
          <Inspector
            key={block.id}
            block={block}
            onChange={(part) => editor.change(block.id, part)}
            onCopy={() => editor.copy(block)}
            onRemove={() => editor.remove(block.id)}
            onLayer={(front) => editor.layer(block, front)}
          />
        ) : (
          <div className="card pad muted small">Press a block to change how it looks.</div>
        )}
        <div className="card pad stack">
          <Field label="Name of this layout">
            <input
              className="input"
              maxLength={60}
              value={draft.name}
              onChange={(e) => editor.set({ name: e.target.value })}
            />
          </Field>
          <Field label="Custom CSS" optional hint="For anything the settings do not cover.">
            <textarea
              className="input stage-css"
              rows={5}
              maxLength={8000}
              spellCheck={false}
              value={draft.css}
              onChange={(e) => editor.set({ css: e.target.value })}
              placeholder=".stream-block { letter-spacing: 2px }"
            />
          </Field>
          <div>
            <Button
              variant="danger"
              size="sm"
              loading={remove.isPending}
              onClick={() => {
                if (window.confirm(`Delete the layout "${layout.name}"? Its link stops working.`)) remove.mutate()
              }}
            >
              <Trash2 />
              Delete layout
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
