import { ChevronDown, MailOpen, RotateCcw, Save, Send } from 'lucide-react'
import { useEffect, useState } from 'react'
import {
  EMAIL_BODY_MAX,
  EMAIL_PLACEHOLDERS,
  EMAIL_SUBJECT_MAX,
  EMAIL_TEMPLATES,
  EXTRA_PLACEHOLDERS,
  type EmailKey,
  type EmailOverrides,
  type EmailTemplate,
  type EmailText,
} from '../../../shared/emails'
import type { AdminSession } from '../../../shared/types'
import { api } from '../../api'
import { Button, Field, Loader, useToast } from '../../ui'

type Texts = Record<EmailKey, EmailText>

const TEMPLATES: readonly EmailTemplate[] = EMAIL_TEMPLATES

const withDefaults = (own: EmailOverrides): Texts =>
  Object.fromEntries(TEMPLATES.map((t) => [t.key, own[t.key as EmailKey] ?? { subject: t.subject, body: t.body }])) as Texts

/** Settings card: the wording of every email clients receive. */
export default function EmailsCard({ session }: { session: AdminSession | null }) {
  const toast = useToast()
  const [saved, setSaved] = useState<Texts | null>(null)
  const [texts, setTexts] = useState<Texts | null>(null)
  const [open, setOpen] = useState<EmailKey | null>(null)
  const [saving, setSaving] = useState(false)
  const [testTo, setTestTo] = useState('')
  const [testing, setTesting] = useState(false)

  useEffect(() => {
    api
      .emails()
      .then((own) => {
        setSaved(withDefaults(own))
        setTexts(withDefaults(own))
      })
      .catch((err: Error) => toast(err.message, 'error'))
  }, [toast])

  useEffect(() => {
    if (session?.notifyEmail) setTestTo((current) => current || session.notifyEmail)
  }, [session])

  if (!texts || !saved) {
    return (
      <div className="card pad">
        <Loader />
      </div>
    )
  }

  const dirty = JSON.stringify(texts) !== JSON.stringify(saved)
  const change = (key: EmailKey, part: keyof EmailText, value: string) => setTexts({ ...texts, [key]: { ...texts[key], [part]: value } })

  const save = async () => {
    setSaving(true)
    try {
      const own = withDefaults(await api.saveEmails(texts))
      setSaved(own)
      setTexts(own)
      toast('Email texts saved')
    } catch (err) {
      toast((err as Error).message, 'error')
    } finally {
      setSaving(false)
    }
  }

  const test = async (key: EmailKey) => {
    setTesting(true)
    try {
      await api.testEmail(key, texts[key].subject, texts[key].body, testTo)
      toast(`Test sent to ${testTo}`)
    } catch (err) {
      toast((err as Error).message, 'error')
    } finally {
      setTesting(false)
    }
  }

  return (
    <div className="card pad">
      <div className="card-head">
        <h3>
          <MailOpen /> Email texts
        </h3>
        <Button size="sm" loading={saving} disabled={!dirty} onClick={() => void save()}>
          {!saving && <Save />}
          {dirty ? 'Save changes' : 'Saved'}
        </Button>
      </div>
      <p className="muted small" style={{ marginBottom: 6 }}>
        The wording of the emails your clients get. Words in curly brackets are filled in for each client:{' '}
        {Object.entries(EMAIL_PLACEHOLDERS).map(([name, meaning], i) => (
          <span key={name}>
            {i > 0 && ', '}
            <code>{`{${name}}`}</code> is {meaning}
          </span>
        ))}
        .
      </p>

      {TEMPLATES.map((template) => {
        const key = template.key as EmailKey
        const text = texts[key]
        const changed = text.subject !== template.subject || text.body !== template.body
        const isOpen = open === key
        return (
          <div key={key} className="email-item">
            <button type="button" className="email-toggle" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : key)}>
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
                  <input className="input" value={text.subject} onChange={(e) => change(key, 'subject', e.target.value)} maxLength={EMAIL_SUBJECT_MAX} />
                </Field>
                <Field
                  label="Text"
                  hint={template.extra?.length ? template.extra.map((name) => `{${name}} is ${EXTRA_PLACEHOLDERS[name]}`).join(', ') + '.' : undefined}
                >
                  <textarea className="input" value={text.body} onChange={(e) => change(key, 'body', e.target.value)} maxLength={EMAIL_BODY_MAX} rows={9} />
                </Field>
                {!text.body.includes('{link}') && (
                  <p className="form-error" role="alert">
                    <span>This text has no {'{link}'}, so the client would not get the link this email is for.</span>
                  </p>
                )}
                <div className="row wrap">
                  {session?.emailEnabled && (
                    <>
                      <input
                        className="input"
                        style={{ flex: '1 1 200px' }}
                        type="email"
                        value={testTo}
                        onChange={(e) => setTestTo(e.target.value)}
                        placeholder="Send a test to..."
                        aria-label="Address for the test email"
                      />
                      <Button variant="secondary" size="sm" loading={testing} disabled={!testTo.trim()} onClick={() => void test(key)}>
                        {!testing && <Send />}
                        Send test
                      </Button>
                    </>
                  )}
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={!changed}
                    style={{ marginLeft: 'auto' }}
                    onClick={() => setTexts({ ...texts, [key]: { subject: template.subject, body: template.body } })}
                  >
                    <RotateCcw />
                    Use the standard text
                  </Button>
                </div>
              </div>
            )}
          </div>
        )
      })}
      {!session?.emailEnabled && session && (
        <p className="muted small" style={{ marginTop: 12 }}>
          Email is not connected yet (see Connections above), so none of these are sent. You can already write them.
        </p>
      )}
    </div>
  )
}
