import { STREAM_VALUES, type StreamAdmin, type StreamBlock } from '../../../../shared/types'
import { Field, Switch } from '../../../ui'
import { SliderField } from './fields'
import { PictureField } from './PictureField'

interface Props {
  block: StreamBlock
  onChange: (change: Partial<StreamBlock>) => void
  preview: StreamAdmin['preview']
}

/** Why there is no picture right now. */
const PREVIEW_NOTE: Record<StreamAdmin['preview'], string> = {
  ok: '',
  nothing: 'Nothing has been started yet, so there is none.',
  hidden: 'It is hidden: tick the commission under "What viewers see" to show it.',
  empty: 'You have not posted one on this piece yet.',
}

/** What a block shows. */
export function ContentFields({ block: b, onChange, preview }: Props) {
  return (
    <>
      {b.kind === 'text' && (
        <Field label="Text">
          <textarea
            className="input"
            rows={2}
            maxLength={500}
            value={b.text}
            onChange={(e) => onChange({ text: e.target.value })}
          />
          <details className="stage-values">
            <summary className="muted small">Add something that updates by itself</summary>
            {Object.entries(STREAM_VALUES).map(([name, meaning]) => (
              <button key={name} type="button" onClick={() => onChange({ text: `${b.text}{${name}}` })}>
                {meaning}
              </button>
            ))}
          </details>
        </Field>
      )}
      {b.kind === 'qr' && (
        <Field label="Leads to" hint="Empty leads to your request form.">
          <input
            className="input"
            maxLength={300}
            value={b.link}
            placeholder="https://"
            onChange={(e) => onChange({ link: e.target.value })}
          />
        </Field>
      )}
      {b.kind === 'picture' && <PictureField onPicture={(picture) => onChange({ picture })} />}
      {b.kind === 'preview' && (
        <p className="muted small">The last picture you posted in an update on the piece. {PREVIEW_NOTE[preview]}</p>
      )}
      {(b.kind === 'picture' || b.kind === 'preview') && (
        <Switch checked={b.cover} onChange={(cover) => onChange({ cover })} title="Fill the whole block" />
      )}
      {b.kind === 'progress' && (
        <Switch
          checked={b.steps}
          onChange={(steps) => onChange(steps ? { steps, h: Math.max(b.h, 70) } : { steps })}
          title="Show every step"
        />
      )}
      {b.kind === 'queue' && (
        <SliderField label="Entries" min={1} max={20} value={b.count} onChange={(count) => onChange({ count })} />
      )}
    </>
  )
}
