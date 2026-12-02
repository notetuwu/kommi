import { ArrowRight, KeyRound, Sparkles } from 'lucide-react'
import type { FormEventHandler, ReactNode } from 'react'
import { Button, FormError } from '../../ui'

interface Props {
  number: 1 | 2 | 3
  title: string
  intro: string
  onSubmit: FormEventHandler
  error: string | null
  busy?: boolean
  onBack?: () => void
  submitLabel?: string
  children: ReactNode
}

/** The frame around one step of the setup page. */
export function StepCard({ number, title, intro, onSubmit, error, busy, onBack, submitLabel, children }: Props) {
  return (
    <form className="card login-card stack" style={{ width: 'min(480px, 100%)' }} onSubmit={onSubmit}>
      <div className="row between">
        <div className="step-num" style={{ marginBottom: 0 }}>
          {number === 1 ? <KeyRound /> : <Sparkles />}
        </div>
        <span className="muted small">Step {number} of 3</span>
      </div>
      <div>
        <h1 style={{ fontSize: '1.7rem' }}>{title}</h1>
        <p className="muted small" style={{ marginTop: 4 }}>
          {intro}
        </p>
      </div>
      {children}
      <FormError message={error} />
      <div className="row between">
        {onBack ? (
          <Button variant="ghost" onClick={onBack}>
            Back
          </Button>
        ) : (
          <span />
        )}
        <Button type="submit" loading={busy}>
          {submitLabel ?? 'Continue'}
          {!busy && <ArrowRight />}
        </Button>
      </div>
    </form>
  )
}
