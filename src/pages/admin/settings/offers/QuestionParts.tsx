import { Plus, Trash2 } from 'lucide-react'
import type { Question } from '../../../../../shared/types'
import { api, questionImageUrl } from '../../../../api'
import { useSave } from '../../../../api/save'
import { fromCents, toCents } from '../../../../lib'
import { UploadButton } from '../../../../pictures/images'
import { Button } from '../../../../ui'

/* Parts of the dialog for one of the artist's questions: its answers with their prices, and its picture. */

/** An answer as it is typed: its words, and what it costs on top, as text. */
export interface AnswerRow {
  name: string
  price: string
}

export const answerRows = (question: Question): AnswerRow[] =>
  question.options.map((name, at) => ({ name, price: question.prices[at] > 0 ? fromCents(question.prices[at]) : '' }))

/** The rows as the question stores them: answers without words are left out, a price that is no number counts as none. */
export function readAnswers(rows: AnswerRow[]): Pick<Question, 'options' | 'prices'> {
  const kept = rows
    .map((row) => ({ name: row.name.trim(), price: toCents(row.price || '0') ?? 0 }))
    .filter((row) => row.name)
  return { options: kept.map((row) => row.name), prices: kept.map((row) => row.price) }
}

interface RowsProps {
  rows: AnswerRow[]
  currency: string
  onChange: (rows: AnswerRow[]) => void
}

/** The answers of a "pick one" question, one row each: what it says, and what it adds to the price. */
export function AnswerRows({ rows, currency, onChange }: RowsProps) {
  const set = (at: number, change: Partial<AnswerRow>) =>
    onChange(rows.map((row, index) => (index === at ? { ...row, ...change } : row)))

  return (
    <div className="field">
      <span className="label">Answers to pick from</span>
      {rows.map((row, at) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: rows have no identity of their own, and their order only changes by removing one
        <div key={at} className="answer-row">
          <input
            className="input"
            value={row.name}
            onChange={(e) => set(at, { name: e.target.value })}
            maxLength={80}
            placeholder={at === 0 ? 'e.g. Half body' : 'Another answer'}
            aria-label={`Answer ${at + 1}`}
          />
          <input
            className="input"
            value={row.price}
            onChange={(e) => set(at, { price: e.target.value })}
            inputMode="decimal"
            placeholder={`+ ${currency}`}
            aria-label={`What answer ${at + 1} costs extra, in ${currency}`}
          />
          <Button
            variant="ghost"
            size="icon"
            aria-label={`Remove answer ${at + 1}`}
            onClick={() => onChange(rows.filter((_, index) => index !== at))}
          >
            <Trash2 />
          </Button>
        </div>
      ))}
      <div>
        <Button variant="secondary" size="sm" onClick={() => onChange([...rows, { name: '', price: '' }])}>
          <Plus /> Add an answer
        </Button>
      </div>
      <span className="hint">The second box is for an answer that costs extra. Leave it empty when it does not.</span>
    </div>
  )
}

/** A picture that explains the question, such as examples of what counts as simple or complex. */
export function QuestionPicture({ image, onChange }: { image: string; onChange: (image: string) => void }) {
  const upload = useSave({
    save: (files: File[]) => api.uploadQuestionImage(files[0]),
    onSaved: ({ key }) => onChange(key),
  })

  return (
    <div className="field">
      <span className="label">
        Picture
        <span className="optional">Optional</span>
      </span>
      {image && <img className="question-image" src={questionImageUrl(image)} alt="" />}
      <div className="row">
        <UploadButton
          onFiles={(files) => upload.mutate(files)}
          busy={upload.isPending}
          label={image ? 'Replace' : 'Add a picture'}
          room={1}
        />
        {image && (
          <Button variant="ghost" size="sm" onClick={() => onChange('')}>
            <Trash2 />
            Remove
          </Button>
        )}
      </div>
      <span className="hint">Shown with the question, to explain what you are asking.</span>
    </div>
  )
}
