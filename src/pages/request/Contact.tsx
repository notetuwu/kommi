import { Mail } from 'lucide-react'
import { useState } from 'react'
import type { UseFormReturn } from 'react-hook-form'
import { t } from '../../i18n'
import { Field } from '../../ui'
import { ContactIcon } from './ContactIcons'

/** The other places a client can be reached, each with the start of its address shown in the field. */
const PLACES = [
  { name: 'Discord', lead: '', address: '' },
  { name: 'Twitter', lead: 'twitter.com/', address: 'twitter.com/' },
  { name: 'Instagram', lead: 'instagram.com/', address: 'instagram.com/' },
  { name: 'Twitch', lead: 'twitch.tv/', address: 'twitch.tv/' },
  { name: 'YouTube', lead: 'youtube.com/@', address: 'youtube.com/@' },
]

/** Name, the email address the artist replies to, and any other place the client can be reached. */
export function ContactFields({
  form,
  confirmEmail,
}: {
  // biome-ignore lint/suspicious/noExplicitAny: only the name and contact fields of the form are used
  form: UseFormReturn<any>
  confirmEmail: boolean
}) {
  const [names, setNames] = useState<Record<string, string>>({})

  /** Keeps what was typed, and hands the form one line with every place that is filled in. */
  const write = (place: string, value: string) => {
    const next = { ...names, [place]: value }
    const filled = PLACES.filter((one) => next[one.name]?.trim())

    setNames(next)
    form.setValue('handles', filled.map((one) => `${one.name}: ${one.address}${next[one.name].trim()}`).join(' · '))
  }

  return (
    <>
      <Field label={t('request.name')} className="full">
        <input className="input" {...form.register('name')} required maxLength={80} autoComplete="name" />
      </Field>
      <div className="field full">
        <span className="label">
          {t('request.contactDetails')}
          <span className="optional">{t('request.required')}</span>
        </span>
        <label className="input contact-row">
          <Mail />
          <input
            type="email"
            {...form.register('contact')}
            required
            maxLength={160}
            placeholder="you@example.com"
            autoComplete="email"
            aria-label={t('request.email')}
          />
        </label>
        <span className="hint">{confirmEmail ? t('request.emailHint') : t('request.emailReply')}</span>

        <span className="label" style={{ marginTop: 6 }}>
          <span />
          <span className="optional">{t('common.optional')}</span>
        </span>
        {PLACES.map((place) => (
          <label key={place.name} className="input contact-row">
            <ContactIcon place={place.name} />
            {place.lead && <span className="contact-lead">{place.lead}</span>}
            <input
              value={names[place.name] ?? ''}
              onChange={(e) => write(place.name, e.target.value)}
              maxLength={60}
              placeholder={t('request.username')}
              aria-label={place.name}
              autoComplete="off"
            />
          </label>
        ))}
      </div>
    </>
  )
}
