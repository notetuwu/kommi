import { useState } from 'react'
import type { Question } from '../../../../../shared/types'
import { Button, Field, Modal, Switch } from '../../../../ui'
import { Choice } from '../LookParts'
import { TypeChoice } from './TypeChoice'

const KINDS: [Question['kind'], string][] = [
  ['text', 'Short answer'],
  ['long', 'Long answer'],
  ['choice', 'Pick one'],
  ['check', 'Tick box'],
]

/** Writing or changing one of your own questions on the request form. */
export function QuestionEditor({
  question,
  onSave,
  onClose,
}: {
  question: Question
  onSave: (question: Question) => void
  onClose: () => void
}) {
  const [draft, setDraft] = useState(question)
  const [options, setOptions] = useState(question.options.join('\n'))
  const set = (change: Partial<Question>) => setDraft((d) => ({ ...d, ...change }))
  const list = options
    .split('\n')
    .map((o) => o.trim())
    .filter(Boolean)

  const ready = draft.label.trim() && (draft.kind !== 'choice' || list.length > 0)

  return (
    <Modal title={question.label ? 'Change the question' : 'Add a question'} onClose={onClose}>
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault()
          if (ready) onSave({ ...draft, label: draft.label.trim(), hint: draft.hint.trim(), options: list })
        }}
      >
        <Field label="Question">
          <input
            className="input"
            value={draft.label}
            onChange={(e) => set({ label: e.target.value })}
            maxLength={120}
            autoFocus
            placeholder="e.g. Which character is it for?"
          />
        </Field>
        <div>
          <span className="label">Kind of answer</span>
          <div style={{ marginTop: 8 }}>
            <Choice label="Kind of answer" value={draft.kind} onPick={(kind) => set({ kind })} options={KINDS} />
          </div>
        </div>
        {draft.kind === 'choice' && (
          <Field label="Answers to pick from" hint="One per line.">
            <textarea
              className="input"
              value={options}
              onChange={(e) => setOptions(e.target.value)}
              rows={4}
              placeholder={'Bust\nHalf body\nFull body'}
            />
          </Field>
        )}
        <Field label="Help text" optional hint="Shown under the question.">
          <input className="input" value={draft.hint} onChange={(e) => set({ hint: e.target.value })} maxLength={200} />
        </Field>
        <TypeChoice value={draft.types} onChange={(types) => set({ types })} />
        <Switch
          checked={draft.required}
          onChange={(required) => set({ required })}
          title={draft.kind === 'check' ? 'Must be ticked' : 'Must be answered'}
          description={
            draft.kind === 'check'
              ? 'For things a client has to agree to, such as being over 18.'
              : 'The request cannot be sent without an answer.'
          }
        />
        <div className="modal-actions" style={{ marginTop: 4 }}>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={!ready}>
            {question.label ? 'Done' : 'Add question'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
