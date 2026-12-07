import { CalendarDays, Check } from 'lucide-react'
import type { Commission, Status } from '../../shared/types'
import { daysUntil, formatShortDate, PAY_LABEL, payState } from '../lib'
import { useStages } from '../stages/stages'

export { STATUS_ICON } from '../stages/status-icons'

/**
 * A stage as a small tag, named as the commission's process names it. `label` replaces its name, as on the
 * home page's example card.
 */
export function StatusBadge({ status, label, process }: { status: Status; label?: string; process?: string }) {
  const stages = useStages(process)
  return (
    <span className={`badge s-${status}`}>
      <span className="dot" />
      {label || stages.name(status)}
    </span>
  )
}

export function PayBadge({ commission }: { commission: Pick<Commission, 'price' | 'paid'> }) {
  const state = payState(commission)
  return <span className={`badge p-${state}`}>{PAY_LABEL[state]}</span>
}

export function PayBar({ paid, price }: { paid: number; price: number | null }) {
  const pct = price ? Math.min(100, (paid / price) * 100) : 0
  return (
    <div className={`paybar ${pct < 100 ? 'partial' : ''}`} role="img" aria-label={`${Math.round(pct)}% paid`}>
      <span style={{ width: `${pct}%` }} />
    </div>
  )
}

export function DueTag({ date, done }: { date: string | null; done?: boolean }) {
  if (!date) return null
  const days = daysUntil(date)
  const pressing = days < 0 ? 'late' : 'soon'
  const tone = done || days > 3 ? '' : pressing

  return (
    <span className={`due ${tone}`} title={days < 0 && !done ? 'Overdue' : 'Due date'}>
      <CalendarDays />
      {formatShortDate(date)}
    </span>
  )
}

/** Progress through the stages of a commission's process. Pass onPick to make the steps clickable. */
export function Stepper({
  status,
  process,
  onPick,
  compact,
}: {
  status: Status
  process?: string
  onPick?: (status: Status) => void
  compact?: boolean
}) {
  const stages = useStages(process)
  const steps = stages.pipeline(status)
  const index = steps.indexOf(status)

  return (
    <div className={`stepper ${compact ? 'compact' : ''}`}>
      {steps.map((step, i) => {
        const Icon = stages.icon(step)
        const reached = i < index ? 'done' : 'current'
        const state = index < 0 || i > index ? '' : reached
        const inner = (
          <>
            <div className="node">{state === 'done' ? <Check /> : <Icon />}</div>
            <span>{stages.name(step)}</span>
          </>
        )

        return onPick ? (
          <button
            key={step}
            type="button"
            className={`s ${state}`}
            onClick={() => onPick(step)}
            aria-current={state === 'current' ? 'step' : undefined}
            title={`Set to ${stages.label(step)}`}
          >
            {inner}
          </button>
        ) : (
          <div key={step} className={`s ${state}`} aria-current={state === 'current' ? 'step' : undefined}>
            {inner}
          </div>
        )
      })}
    </div>
  )
}
