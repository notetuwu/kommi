import { useQuery } from '@tanstack/react-query'
import { MailOpen, Save } from 'lucide-react'
import { useState } from 'react'
import {
  EMAIL_PLACEHOLDERS,
  EMAIL_TEMPLATES,
  type EmailKey,
  type EmailOverrides,
  type EmailTemplate,
  type EmailText,
} from '../../../shared/emails'
import type { AdminSession } from '../../../shared/types'
import { api } from '../../api'
import { queries } from '../../api/queries'
import { useSave } from '../../api/save'
import { Button, Loader } from '../../ui'
import { EmailItem } from './EmailItem'

type Texts = Record<EmailKey, EmailText>

const TEMPLATES: readonly EmailTemplate[] = EMAIL_TEMPLATES

const withDefaults = (own: EmailOverrides): Texts =>
  Object.fromEntries(
    TEMPLATES.map((t) => [t.key, own[t.key as EmailKey] ?? { subject: t.subject, body: t.body }]),
  ) as Texts

/** Settings card: the wording of every email clients receive. */
export default function EmailsCard({ session }: { session: AdminSession | null }) {
  const { data: own } = useQuery(queries.emails())
  const saved = own && withDefaults(own)
  /** The texts while they are being edited; null when there is nothing unsaved. */
  const [draft, setTexts] = useState<Texts | null>(null)
  const texts = draft ?? saved
  const [open, setOpen] = useState<EmailKey | null>(null)
  const [typedTo, setTestTo] = useState<string | null>(null)
  const testTo = typedTo ?? session?.notifyEmail ?? ''

  const save = useSave({
    save: api.saveEmails,
    stores: queries.emails(),
    done: 'Email texts saved',
    onSaved: () => setTexts(null),
  })
  const test = useSave({ save: api.testEmail, done: (_answer, { to }) => `Test sent to ${to}` })
  const saving = save.isPending

  if (!texts || !saved) {
    return (
      <div className="card pad">
        <Loader />
      </div>
    )
  }

  const dirty = JSON.stringify(texts) !== JSON.stringify(saved)
  const change = (key: EmailKey, part: keyof EmailText, value: string) =>
    setTexts({ ...texts, [key]: { ...texts[key], [part]: value } })

  return (
    <div className="card pad">
      <div className="card-head">
        <h3>
          <MailOpen /> Email texts
        </h3>
        <Button size="sm" loading={saving} disabled={!dirty} onClick={() => save.mutate(texts)}>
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
        return (
          <EmailItem
            key={key}
            template={template}
            text={texts[key]}
            isOpen={open === key}
            onToggle={() => setOpen(open === key ? null : key)}
            onChange={(part, value) => change(key, part, value)}
            onReset={() => setTexts({ ...texts, [key]: { subject: template.subject, body: template.body } })}
            test={
              session?.emailEnabled
                ? {
                    to: testTo,
                    setTo: setTestTo,
                    sending: test.isPending,
                    send: () => test.mutate({ key, ...texts[key], to: testTo }),
                  }
                : undefined
            }
          />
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
