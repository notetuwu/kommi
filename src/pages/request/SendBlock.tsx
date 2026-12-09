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
 * What the request still needs before it can be sent, in the order it appears on the page, or null when
 * nothing is missing. The server checks all of it again; this keeps the button from being pressed too
 * early and tells the client why.
 */
export function missingPart({ values, asked, answers, type, rights, unchecked }: Filled): string | null {
  if (!text(values.name)) return t('request.missingName')
  if (!/^\S+@\S+\.\S+$/.test(text(values.contact))) return t('request.missingContact')
  if (text(values.description).length < 10) return t('request.missingIdea')

  const unanswered = asked.find(
    (question) =>
      question.required && (question.kind === 'check' ? answers[question.id] !== 'yes' : !text(answers[question.id])),
  )
  if (unanswered) return t('request.missingAnswer', { question: unanswered.label })

  if (type?.shipping != null && !text(values.address)) return t('request.missingAddress')
  if (rights && !text(values.licence)) return t('request.missingRights')
  if (unchecked) return t('request.missingCheck')

  return null
}

interface Props {
  /** What still has to be filled in, from missingPart. Null when the request can be sent. */
  missing: string | null
  sending: boolean
  /** Pictures are part of what is sent, which takes a moment longer. */
  uploading: boolean
  error: string | null | undefined
}

/** The end of the request: what went wrong, if anything, and the button that sends it. */
export function SendBlock({ missing, sending, uploading, error }: Props) {
  return (
    <div className="stack tight">
      <FormError message={error ?? null} />
      <Button type="submit" size="lg" block loading={sending} disabled={!!missing}>
        {!sending && <Send />}
        {sending && uploading ? t('request.uploading') : t('request.send')}
      </Button>
      <span className="muted small">{missing ?? t('request.note')}</span>
      <PayMarks />
    </div>
  )
}
