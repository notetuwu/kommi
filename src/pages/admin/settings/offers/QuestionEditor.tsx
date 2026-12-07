import { useState } from 'react'
import type { Question } from '../../../../../shared/types'
import { fromCents, toCents } from '../../../../lib'
import { useSite } from '../../../../site'
import { Button, Field, Modal, Switch } from '../../../../ui'
import { Choice } from '../LookParts'
import { AnswerRows, answerRows, QuestionPicture, readAnswers } from './QuestionParts'
import { TypeChoice } from './TypeChoice'

const KINDS: [Question['kind'], string][] = [
  ['text', 'Short answer'],
  ['long', 'Long answer'],
  ['choice', 'Pick one'],
  ['check', 'Tick box'],
]

/**
 * Writing or changing one of your own questions on the request form. What every question needs comes
 * first; help text, a picture and which types it is for are under "More options".
 */
export function QuestionEditor({
  question,
  onSave,
  onClose,
}: {
  question: Question
  onSave: (question: Question) => void
  onClose: () => void
}) {
  const { currency } = useSite().site.settings
  const [draft, setDraft] = useState(question)
  const [rows, setRows] = useState(() => {
    const stored = answerRows(question)
    return stored.length ? stored : [{ name: '', price: '' }]
  })
  const set = (change: Partial<Question>) => setDraft((d) => ({ ...d, ...change }))
  const [tickPrice, setTickPrice] = useState(question.kind === 'check' ? fromCents(question.prices[0] || null) : '')
  const answers = draft.kind === 'check' ? { options: [], prices: [toCents(tickPrice || '0') ?? 0] } : readAnswers(rows)
  const ready = draft.label.trim() && (draft.kind !== 'choice' || answers.options.length > 0)
  /** Open from the start when something in there is already filled in on a question that exists. */
  const more = !!(question.hint || question.image) || (!!question.label && question.types.length > 0)

  return (
    <Modal title={question.label ? 'Change the question' : 'Add a question'} onClose={onClose}>
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault()
          if (ready) onSave({ ...draft, label: draft.label.trim(), hint: draft.hint.trim(), ...answers })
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
        {draft.kind === 'choice' && <AnswerRows rows={rows} currency={currency} onChange={setRows} />}
        {draft.kind === 'check' && (
          <Field label={`Costs extra (${currency})`} optional hint="Added to the price when the client ticks the box.">
            <input
              className="input"
              style={{ maxWidth: 160 }}
              value={tickPrice}
              onChange={(e) => setTickPrice(e.target.value)}
              inputMode="decimal"
              placeholder="0"
            />
          </Field>
        )}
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
        <details className="more-options" open={more}>
          <summary>More options</summary>
          <div className="stack">
            <Field label="Help text" optional hint="Shown under the question.">
              <input
                className="input"
                value={draft.hint}
                onChange={(e) => set({ hint: e.target.value })}
                maxLength={200}
              />
            </Field>
            <QuestionPicture image={draft.image} onChange={(image) => set({ image })} />
            <TypeChoice value={draft.types} onChange={(types) => set({ types })} />
          </div>
        </details>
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
