import { Trash2 } from 'lucide-react'
import { STREAM_FORMATS, type StreamLayoutEntry } from '../../../../shared/types'
import { api } from '../../../api'
import { queries } from '../../../api/queries'
import { useSave } from '../../../api/save'
import { useStages } from '../../../stages/stages'
import { ask, Button, Field } from '../../../ui'
import { NumberField } from './fields/fields'
import { Section } from './fields/Section'
import type { Editor } from './useEditor'

interface Props {
  editor: Editor
  layout: StreamLayoutEntry
  onDeleted: () => void
}

/** The layout as a whole: its name, its size and the artist's own style rules. */
export function LayoutSettings({ editor, layout, onDeleted }: Props) {
  const { draft, set } = editor
  const stages = useStages()
  const remove = useSave({
    save: () => api.deleteStream(layout.id),
    stores: queries.streamAdmin(),
    done: 'Layout deleted',
    onSaved: onDeleted,
  })

  return (
    <>
      <Section title="Name and size">
        <Field label="Name">
          <input className="input" maxLength={60} value={draft.name} onChange={(e) => set({ name: e.target.value })} />
        </Field>
        <div className="stage-fields">
          <NumberField label="Width" min={200} max={3840} value={draft.width} onChange={(width) => set({ width })} />
          <NumberField
            label="Height"
            min={200}
            max={3840}
            value={draft.height}
            onChange={(height) => set({ height })}
          />
        </div>
        <div className="row wrap" style={{ gap: 4 }}>
          {STREAM_FORMATS.map(({ name, width, height }) => (
            <Button key={name} variant="secondary" size="sm" onClick={() => set({ width, height })}>
              {name}
            </Button>
          ))}
        </div>
      </Section>
      <Section title="Words for the stages">
        <p className="muted small">What viewers read for each stage. Empty uses your name for it.</p>
        {stages
          .pipeline()
          .slice(1, -1)
          .map((status) => (
            <Field key={status} label={stages.label(status)}>
              <input
                className="input"
                maxLength={40}
                value={draft.words[status] ?? ''}
                placeholder={stages.label(status)}
                onChange={(e) => set({ words: { ...draft.words, [status]: e.target.value } })}
              />
            </Field>
          ))}
      </Section>
      <Section title="Advanced">
        <Field label="Custom CSS" hint="For anything the settings do not cover. Each block is #block- and its id.">
          <textarea
            className="input stage-css"
            rows={5}
            maxLength={8000}
            spellCheck={false}
            value={draft.css}
            onChange={(e) => set({ css: e.target.value })}
            placeholder=".stream-text { letter-spacing: 2px }"
          />
        </Field>
        {editor.blocks.length === 1 && (
          <p className="muted small">
            Selected: <code>#block-{editor.blocks[0].id}</code>
          </p>
        )}
        <div>
          <Button
            variant="danger"
            size="sm"
            loading={remove.isPending}
            onClick={async () => {
              if (await ask(`Delete the layout "${layout.name}"? Its link stops working.`)) remove.mutate()
            }}
          >
            <Trash2 />
            Delete layout
          </Button>
        </div>
      </Section>
    </>
  )
}
