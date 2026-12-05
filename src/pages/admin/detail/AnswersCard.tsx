import { ListChecks } from 'lucide-react'
import type { CommissionDetail } from '../../../../shared/types'

/** What the client answered to your own questions on the request form, worded as the questions were then. */
export function AnswersCard({ data }: { data: CommissionDetail }) {
  if (!data.answers.length) return null
  return (
    <div className="card pad">
      <div className="card-head">
        <h3>
          <ListChecks /> Their answers
        </h3>
      </div>
      <dl className="answers">
        {data.answers.map((a) => (
          <div key={a.question}>
            <dt className="muted small">{a.question}</dt>
            <dd className="prewrap">{a.answer}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
