import type { UseFormRegister } from 'react-hook-form'
import { t } from '../../i18n'
import { Field } from '../../ui'

/** Name and a way to reach the client: an email address when requests are confirmed by email, any contact otherwise. */
export function ContactFields({
  register,
  confirmEmail,
}: {
  // biome-ignore lint/suspicious/noExplicitAny: only the name and contact fields of the form are used
  register: UseFormRegister<any>
  confirmEmail: boolean
}) {
  return (
    <>
      <Field label={t('request.name')}>
        <input className="input" {...register('name')} required maxLength={80} autoComplete="name" />
      </Field>
      {confirmEmail ? (
        <Field label={t('request.email')} hint={t('request.emailHint')}>
          <input
            className="input"
            type="email"
            {...register('contact')}
            required
            maxLength={160}
            placeholder="you@example.com"
            autoComplete="email"
          />
        </Field>
      ) : (
        <Field label={t('request.contact')} hint={t('request.contactHint')}>
          <input className="input" {...register('contact')} required maxLength={160} placeholder="you@example.com" />
        </Field>
      )}
    </>
  )
}
