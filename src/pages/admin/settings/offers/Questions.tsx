import { useQuery } from '@tanstack/react-query'
import { ArrowDown, ArrowUp, MessageCircleQuestion, Pencil, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { MAX_QUESTIONS, type Question } from '../../../../../shared/types'
import { queries } from '../../../../api/queries'
import { Button } from '../../../../ui'
import type { LookProps } from '../LookParts'
import { QuestionEditor } from './QuestionEditor'

const KIND_NAME: Record<Question['kind'], string> = {
  text: 'Short answer',
  long: 'Long answer',
  choice: 'Pick one',
  check: 'Tick box',
}

const blank = (): Question => ({
  id: Math.random().toString(36).slice(2, 10),
  label: '',
  hint: '',
  kind: 'text',
  options: [],
  required: false,
  types: [],
})

/** Your own questions on the request form, asked after the client describes their idea. */
export function QuestionsCard({ form, setForm }: LookProps) {
  const [editing, setEditing] = useState<Question | null>(null)
  const { data: types = [] } = useQuery(queries.types())
  const questions = form.questions
  const save = (next: Question[]) => setForm((f) => ({ ...f, questions: next }))
  const move = (index: number, by: number) => {
    const next = [...questions]
    const [question] = next.splice(index, 1)
    next.splice(index + by, 0, question)
    save(next)
  }

  return (
    <div className="card pad stack">
      <div className="card-head" style={{ marginBottom: 0 }}>
        <h3>
          <MessageCircleQuestion /> Your questions
        </h3>
        <Button
          variant="secondary"
          size="sm"
          disabled={questions.length >= MAX_QUESTIONS}
          onClick={() => setEditing(blank())}
        >
          <Plus /> Add question
        </Button>
      </div>
      <p className="muted small">
        Asked on the request form after the client describes their idea: sizes, which character, a deadline, whether
        they are over 18. A question can be just for some of your commission types. Their answers show on the commission
        and in the email about the request.
      </p>
      {questions.length === 0 && (
        <p className="muted small">No questions yet. The form asks only the standard things.</p>
      )}
      {questions.map((q, index) => (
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
            disabled={index === questions.length - 1}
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
