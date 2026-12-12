import { zodResolver } from '@hookform/resolvers/zod'
import { MailCheck, MailSearch } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { lookupSchema } from '../../shared/schemas/track'
import { api } from '../api'
import { useSave } from '../api/save'
import { firstError } from '../forms'
import { t } from '../i18n'
import { PublicShell, useSite } from '../site'
import { Button, Field, FormError, JunkNotice } from '../ui'

/** "Find my commissions": emails a client the link to their own page. */
export default function Find() {
  const { site } = useSite()
  const form = useForm({ resolver: zodResolver(lookupSchema), defaultValues: { contact: '' } })
  const lookup = useSave({ showsOwnError: true, save: api.lookup })
  const result = lookup.data

  return (
    <PublicShell>
      <div className="page container narrow" style={{ maxWidth: 520 }}>
        {result?.sent ? (
          <div className="card pad stack" style={{ alignItems: 'flex-start', padding: 30 }}>
            <div className="success-mark">
              <MailCheck />
            </div>
            <div>
              <h1 className="page-title" style={{ fontSize: '1.9rem' }}>
                {t('request.find.inbox')}
              </h1>
              <p className="muted">{result.message}</p>
            </div>
            <JunkNotice />
          </div>
        ) : (
          <form
            className="card pad stack"
            onSubmit={form.handleSubmit(({ contact }) => lookup.mutate(contact))}
            style={{ padding: 30 }}
          >
            <div className="step-num" style={{ marginBottom: 0 }}>
              <MailSearch />
            </div>
            <div>
              <h1 className="page-title" style={{ fontSize: '1.9rem' }}>
                {t('request.find.title')}{' '}
              </h1>
              <p className="muted">{t('request.find.intro')}</p>
            </div>
            <Field label={t('request.find.email')}>
              <input
                className="input"
                type="email"
                {...form.register('contact')}
                autoComplete="email"
                autoFocus
                required
              />
            </Field>
            <FormError
              message={
                firstError(form.formState.errors, lookup.error) ?? (result && !result.sent ? result.message : null)
              }
            />
            <Button type="submit" block loading={lookup.isPending}>
              {t('request.find.send')}
            </Button>
            <p className="muted small">
              {t('request.find.other')}{' '}
              {site.settings.contact
                ? t('request.find.message', { contact: site.settings.contact })
                : t('request.find.ask')}
            </p>
          </form>
        )}
      </div>
    </PublicShell>
  )
}
