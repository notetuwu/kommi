import { ListOrdered } from 'lucide-react'
import { useState } from 'react'
import { QUEUE_VALUES, type StreamAdmin, type StreamBlock } from '../../../../../shared/types'
import { Button, Field } from '../../../../ui'
import { QueueDialog } from '../QueueDialog'
import { PickField, SliderField } from './fields'

interface Props {
  block: StreamBlock
  stream: StreamAdmin
  onChange: (change: Partial<StreamBlock>) => void
}

const LINES: [string, string, string][] = [
  ['Title and stage', '{place}. {title}', '{status}'],
  ['Client and title', '{place}. {client}', '{title}'],
  ['Client and type', '{place}. {client}', '{type}'],
  ['Type and stage', '{place}. {type}', '{status}'],
]

/** What a queue lists, and what each line of it says. */
export function QueueFields({ block: b, stream, onChange }: Props) {
  const [ordering, setOrdering] = useState(false)
  const own = b.source === 'own'

  return (
    <>
      <PickField
        label="What it lists"
        value={b.source}
        options={[
          ['all', 'All open commissions'],
          ['waiting', 'Only those still waiting'],
          ['started', 'Only those you have started'],
          ['own', 'My own list'],
        ]}
        onChange={(source) =>
          onChange(own || source !== 'own' ? { source } : { source, text: b.text || 'Robin | Sketch' })
        }
      />
      {own ? (
        <Field label="Your list" hint="One entry per line. What follows a | goes on the right.">
          <textarea
            className="input"
            rows={5}
            maxLength={1000}
            value={b.text}
            onChange={(e) => onChange({ text: e.target.value })}
          />
        </Field>
      ) : (
        <>
          <p className="muted small">
            It fills itself from your accepted commissions and updates as you move them along.
          </p>
          <div>
            <Button variant="secondary" size="sm" onClick={() => setOrdering(true)}>
              <ListOrdered />
              Order and who is in it
            </Button>
          </div>
          <span className="label">What each line says</span>
          <div className="row wrap" style={{ gap: 4 }}>
            {LINES.map(([name, left, right]) => (
              <Button
                key={name}
                variant="secondary"
                size="sm"
                aria-pressed={b.left === left && b.right === right}
                onClick={() => onChange({ left, right })}
              >
                {name}
              </Button>
            ))}
          </div>
          <details className="stage-values">
            <summary className="muted small">Write your own</summary>
            <Field label="On the left">
              <input
                className="input"
                maxLength={80}
                value={b.left}
                onChange={(e) => onChange({ left: e.target.value })}
              />
            </Field>
            <Field label="On the right">
              <input
                className="input"
                maxLength={80}
                value={b.right}
                onChange={(e) => onChange({ right: e.target.value })}
              />
            </Field>
            <p className="muted small" style={{ marginTop: 6 }}>
              These fill themselves in:{' '}
              {Object.entries(QUEUE_VALUES).map(([name, meaning]) => (
                <span key={name} style={{ display: 'block' }}>
                  <code>{`{${name}}`}</code> {meaning}
                </span>
              ))}
            </p>
          </details>
          <p className="muted small">
            Names and titles only show for commissions you ticked under "What viewers see". The others show their type.
          </p>
        </>
      )}
      <SliderField label="Most lines" min={1} max={20} value={b.count} onChange={(count) => onChange({ count })} />
      {ordering && <QueueDialog stream={stream} onClose={() => setOrdering(false)} />}
    </>
  )
}
