import { useQuery } from '@tanstack/react-query'
import { ArrowDown, ArrowUp, MessageCircleQuestion, Pencil, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import type { Question } from '../../../../../shared/types'
import { queries } from '../../../../api/queries'
import { Button } from '../../../../ui'
import type { LookProps } from '../LookParts'
import { QuestionEditor } from './QuestionEditor'

export const KIND_NAME: Record<Question['kind'], string> = {
  text: 'Short answer',
  long: 'Long answer',
  choice: 'Pick one',
  check: 'Tick box',
}

export const blankQuestion = (): Question => ({
  id: Math.random().toString(36).slice(2, 10),
  label: '',
  hint: '',
  kind: 'text',
  options: [],
  prices: [],
  image: '',
  required: false,
  types: [],
})

/** Your own questions on the request form, asked after the client describes their idea. */
export function QuestionsCard({ form, setForm }: LookProps) {
  const [editing, setEditing] = useState<Question | null>(null)
  const { data: types = [] } = useQuery(queries.types())
  const questions = form.questions
  const save = (next: Question[]) => setForm((f) => ({ ...f, questions: next }))
  // A question for one type alone is on that type's page; here are the ones several types share.
  const shared = questions.map((q, index) => ({ q, index })).filter(({ q }) => q.types.length !== 1)
  const elsewhere = questions.length - shared.length
  /** Swaps a shared question with its neighbour in this list, wherever the two are among all questions. */
  const move = (place: number, by: number) => {
    const next = [...questions]
    const [from, to] = [shared[place].index, shared[place + by].index]

    ;[next[from], next[to]] = [next[to], next[from]]
    save(next)
  }

  return (
    <div className="card pad stack">
      <div className="card-head" style={{ marginBottom: 0 }}>
        <h3>
          <MessageCircleQuestion /> Shared questions
        </h3>
        <Button variant="secondary" size="sm" onClick={() => setEditing(blankQuestion())}>
          <Plus /> Add question
        </Button>
      </div>
      <p className="muted small">
        Asked for every type, or for several of them. A question for one type alone is added on that type's page.
        Answers show on the commission and in the email about the request.
      </p>
      {shared.length === 0 && <p className="muted small">No questions are shared between your types.</p>}
      {elsewhere > 0 && (
        <p className="muted small">
          {elsewhere} more {elsewhere === 1 ? 'belongs' : 'belong'} to a single type. Open that type to see{' '}
          {elsewhere === 1 ? 'it' : 'them'}.
        </p>
      )}
      {shared.map(({ q }, index) => (
        <div key={q.id} className="line-item">
          <div className="grow">
            <strong>{q.label}</strong>
            <div className="muted small">
              {KIND_NAME[q.kind]}
              {q.kind === 'choice' && `: ${q.options.join(', ')}`}
              {q.required ? ' · required' : ' · optional'}
              {q.types.length > 0 &&
                ` · for ${q.types.map((id) => types.find((t) => t.id === id)?.name ?? 'a removed type').join(', ')}`}
            </div>
          </div>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Move up"
            disabled={index === 0}
            onClick={() => move(index, -1)}
          >
            <ArrowUp />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Move down"
            disabled={index === shared.length - 1}
            onClick={() => move(index, 1)}
          >
            <ArrowDown />
          </Button>
          <Button variant="ghost" size="icon" aria-label={`Change "${q.label}"`} onClick={() => setEditing(q)}>
            <Pencil />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label={`Remove "${q.label}"`}
            onClick={() => save(questions.filter((other) => other.id !== q.id))}
          >
            <Trash2 />
          </Button>
        </div>
      ))}
      {editing && (
        <QuestionEditor
          question={editing}
          onClose={() => setEditing(null)}
          onSave={(saved) => {
            save(
              questions.some((q) => q.id === saved.id)
                ? questions.map((q) => (q.id === saved.id ? saved : q))
                : [...questions, saved],
            )

            setEditing(null)
          }}
        />
      )}
    </div>
  )
}
