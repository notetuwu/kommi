import {
  Ban,
  CalendarDays,
  Check,
  CircleCheck,
  Hourglass,
  Inbox,
  type LucideIcon,
  Paintbrush,
  PencilLine,
  Sparkles,
} from 'lucide-react'
import type { Commission, Status } from '../../shared/types'
import { daysUntil, formatShortDate, PAY_LABEL, payState } from '../lib'
import { useStages } from '../stages'

export const STATUS_ICON: Record<Status, LucideIcon> = {
  requested: Inbox,
  queued: Hourglass,
  sketch: PencilLine,
  in_progress: Paintbrush,
  finishing: Sparkles,
  completed: CircleCheck,
  declined: Ban,
  cancelled: Ban,
}

export function StatusBadge({ status }: { status: Status }) {
  const stages = useStages()
  return (
    <span className={`badge s-${status}`}>
      <span className="dot" />
      {stages.name(status)}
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
  const tone = done ? '' : days < 0 ? 'late' : days <= 3 ? 'soon' : ''
  return (
    <span className={`due ${tone}`} title={days < 0 && !done ? 'Overdue' : 'Due date'}>
      <CalendarDays />
      {formatShortDate(date)}
    </span>
  )
}

/** Progress through the pipeline. Pass onPick to make the steps clickable. */
export function Stepper({
  status,
  onPick,
  compact,
}: {
  status: Status
  onPick?: (status: Status) => void
  compact?: boolean
}) {
  const stages = useStages()
  const steps = stages.pipeline(status)
  const index = steps.indexOf(status)
  return (
    <div className={`stepper ${compact ? 'compact' : ''}`}>
      {steps.map((step, i) => {
        const Icon = STATUS_ICON[step]
        const state = index < 0 ? '' : i < index ? 'done' : i === index ? 'current' : ''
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
