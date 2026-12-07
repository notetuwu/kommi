import { ChevronDown, RotateCcw, Send } from 'lucide-react'
import { lazy, Suspense } from 'react'
import { asHtml } from '../../../../shared/email-html'
import {
  EMAIL_BODY_MAX,
  EMAIL_PLACEHOLDERS,
  EMAIL_SUBJECT_MAX,
  type EmailTemplate,
  type EmailText,
  EXTRA_PLACEHOLDERS,
} from '../../../../shared/emails'
import { Button, Field, Loader } from '../../../ui'

// Only the dashboard needs the editor, so visitors never load it.
const RichText = lazy(() => import('../../../editor/RichText'))

interface Props {
  template: EmailTemplate
  /** The wording as it is being edited. */
  text: EmailText
  isOpen: boolean
  onToggle: () => void
  onChange: (part: keyof EmailText, value: string) => void
  onReset: () => void
  /** Sending a test; left out while email is not connected. */
  test?: { to: string; setTo: (to: string) => void; sending: boolean; send: () => void }
}

/** One email in the list of texts: its name, and when opened, its subject and text to edit. */
export function EmailItem({ template, text, isOpen, onToggle, onChange, onReset, test }: Props) {
  const changed = text.subject !== template.subject || text.body !== asHtml(template.body)
  const tooLong = text.body.length > EMAIL_BODY_MAX
  const placeholders = {
    ...EMAIL_PLACEHOLDERS,
    ...Object.fromEntries((template.extra ?? []).map((name) => [name, EXTRA_PLACEHOLDERS[name]])),
  }

  return (
    <div className="email-item">
      <button type="button" className="email-toggle" aria-expanded={isOpen} onClick={onToggle}>
        <span className="grow">
          <strong>{template.label}</strong>
          <span className="muted small clamp1" style={{ display: 'block' }}>
            {text.subject}
          </span>
        </span>
        {changed && <span className="chip">Your text</span>}
        <ChevronDown className={isOpen ? 'flip' : ''} />
      </button>
      {isOpen && (
        <div className="stack tight email-editor">
          <p className="muted small">{template.when}</p>
          <Field label="Subject">
            <input
              className="input"
              value={text.subject}
              onChange={(e) => onChange('subject', e.target.value)}
              maxLength={EMAIL_SUBJECT_MAX}
            />
          </Field>
          <div className="field">
            <span className="label">Text</span>
            <Suspense fallback={<Loader />}>
              <RichText
                value={text.body}
                onChange={(body) => onChange('body', body)}
                label={`Text of "${template.label}"`}
                placeholders={placeholders}
              />
            </Suspense>
            {tooLong && <span className="form-error">This email is too long. Please shorten it.</span>}
          </div>
          {!text.body.includes('{link}') && (
            <p className="form-error" role="alert">
              <span>This text has no {'{link}'}, so the client would not get the link this email is for.</span>
            </p>
          )}
          <div className="row wrap">
            {test && (
              <>
                <input
                  className="input"
                  style={{ flex: '1 1 200px' }}
                  type="email"
                  value={test.to}
                  onChange={(e) => test.setTo(e.target.value)}
                  placeholder="Send a test to..."
                  aria-label="Address for the test email"
                />
                <Button
                  variant="secondary"
                  size="sm"
                  loading={test.sending}
                  disabled={!test.to.trim()}
                  onClick={test.send}
                >
                  {!test.sending && <Send />}
                  Send test
                </Button>
              </>
            )}
            <Button variant="ghost" size="sm" disabled={!changed} style={{ marginLeft: 'auto' }} onClick={onReset}>
              <RotateCcw />
              Use the standard text
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
