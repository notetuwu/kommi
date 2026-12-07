import type { Question } from '../../../shared/types'
import { questionImageUrl } from '../../api'
import { t } from '../../i18n'
import { money } from '../../lib'
import { useSite } from '../../site'
import { Checkbox, Field } from '../../ui'

interface Props {
  questions: Question[]
  answers: Record<string, string>
  onAnswer: (id: string, answer: string) => void
}

/** The artist's own questions on the request form. Required ones are checked by the browser, and again by the server. */
export function Questions({ questions, answers, onAnswer }: Props) {
  const { currency } = useSite().site.settings
  /** The picture that explains a question, shown above its answers. */
  const picture = (q: Question) =>
    q.image && <img className="question-image" src={questionImageUrl(q.image)} alt="" loading="lazy" />

  return (
    <>
      {questions.map((q) => {
        const value = answers[q.id] ?? ''
        if (q.kind === 'check') {
          return (
            <div key={q.id} className="field full">
              {picture(q)}
              <label className="row" style={{ alignItems: 'flex-start' }}>
                <Checkbox
                  checked={value === 'yes'}
                  onChange={(e) => onAnswer(q.id, e.target.checked ? 'yes' : '')}
                  required={q.required}
                />
                <span>
                  {q.label}
                  {q.prices[0] > 0 && <span className="tnum muted"> +{money(q.prices[0], currency)}</span>}
                </span>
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
              {picture(q)}
              <div className="question-options">
                {q.options.map((option, at) => (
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
                    {q.prices[at] > 0 && <span className="tnum muted">+{money(q.prices[at], currency)}</span>}
                  </label>
                ))}
              </div>
              {q.hint && <span className="hint">{q.hint}</span>}
            </fieldset>
          )
        }

        return (
          <Field key={q.id} label={q.label} optional={!q.required} hint={q.hint || undefined} className="full">
            {picture(q)}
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
