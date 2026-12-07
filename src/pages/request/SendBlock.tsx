import { Send } from 'lucide-react'
import type { CommissionType, Question } from '../../../shared/types'
import { t } from '../../i18n'
import { Button, FormError } from '../../ui'
import { PayMarks } from './PayMarks'

interface Filled {
  /** The form's fields as they are now. */
  values: Record<string, unknown>
  /** The artist's questions asked for the chosen type, and what was answered. */
  asked: Question[]
  answers: Record<string, string>
  type: CommissionType | undefined
  /** Usage rights are offered, so one has to be chosen. */
  rights: boolean
  /** The spam check is on and has not passed yet. */
  unchecked: boolean
}

const text = (value: unknown) => (typeof value === 'string' ? value.trim() : '')

/**
 * Whether everything the request needs is filled in. The server checks all of it again; this only keeps
 * the button from being pressed too early.
 */
export function isFilled({ values, asked, answers, type, rights, unchecked }: Filled): boolean {
  const basics =
    text(values.name) && /^\S+@\S+\.\S+$/.test(text(values.contact)) && text(values.description).length >= 10
  const answered = asked.every(
    (question) =>
      !question.required || (question.kind === 'check' ? answers[question.id] === 'yes' : text(answers[question.id])),
  )
  const address = type?.shipping == null || text(values.address)

  return !!(basics && answered && address && (!rights || text(values.licence)) && !unchecked)
}

interface Props {
  ready: boolean
  sending: boolean
  /** Pictures are part of what is sent, which takes a moment longer. */
  uploading: boolean
  error: string | null | undefined
}

/** The end of the request: what went wrong, if anything, and the button that sends it. */
export function SendBlock({ ready, sending, uploading, error }: Props) {
  return (
    <div className="stack tight">
      <FormError message={error ?? null} />
      <Button type="submit" size="lg" block loading={sending} disabled={!ready}>
        {!sending && <Send />}
        {sending && uploading ? t('request.uploading') : t('request.send')}
      </Button>
      <span className="muted small">{ready ? t('request.note') : t('request.fillFirst')}</span>
      <PayMarks />
    </div>
  )
}
