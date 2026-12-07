import type { Question } from '../../../shared/types'
import { t } from '../../i18n'
import { Checkbox, Field } from '../../ui'

interface Props {
  questions: Question[]
  answers: Record<string, string>
  onAnswer: (id: string, answer: string) => void
}

/** The artist's own questions on the request form. Required ones are checked by the browser, and again by the server. */
export function Questions({ questions, answers, onAnswer }: Props) {
  return (
    <>
      {questions.map((q) => {
        const value = answers[q.id] ?? ''
        if (q.kind === 'check') {
          return (
            <div key={q.id} className="field full">
              <label className="row" style={{ alignItems: 'flex-start' }}>
                <Checkbox
                  checked={value === 'yes'}
                  onChange={(e) => onAnswer(q.id, e.target.checked ? 'yes' : '')}
                  required={q.required}
                />
                <span>{q.label}</span>
              </label>
              {q.hint && <span className="hint">{q.hint}</span>}
            </div>
          )
        }

        if (q.kind === 'choice') {
          return (
            <fieldset key={q.id} className="field full question-choice">
              <legend className="label">
                {q.label}
                {!q.required && <span className="optional">{t('common.optional')}</span>}
              </legend>
              <div className="question-options">
                {q.options.map((option) => (
                  <label key={option} className={`question-option ${value === option ? 'picked' : ''}`}>
                    <input
                      type="radio"
                      className="radio"
                      name={`question-${q.id}`}
                      value={option}
                      checked={value === option}
                      onChange={() => onAnswer(q.id, option)}
                      required={q.required}
                    />
                    {option}
                  </label>
                ))}
              </div>
              {q.hint && <span className="hint">{q.hint}</span>}
            </fieldset>
          )
        }

        return (
          <Field key={q.id} label={q.label} optional={!q.required} hint={q.hint || undefined} className="full">
            {q.kind === 'long' ? (
              <textarea
                className="input"
                value={value}
                onChange={(e) => onAnswer(q.id, e.target.value)}
                required={q.required}
                maxLength={2000}
                rows={3}
              />
            ) : (
              <input
                className="input"
                value={value}
                onChange={(e) => onAnswer(q.id, e.target.value)}
                required={q.required}
                maxLength={200}
              />
            )}
          </Field>
        )
      })}
    </>
  )
}
