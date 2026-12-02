import { zodResolver } from '@hookform/resolvers/zod'
import { BellRing, Check } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { type JoinWaitlistInput, joinWaitlistSchema } from '../../../shared/schemas/waitlist'
import { api } from '../../api'
import { useSave } from '../../api/save'
import { t } from '../../i18n'
import { useSite } from '../../site'
import { Button, FormError } from '../../ui'

/** Shown while no request can be sent: leave an email address, get told when commissions open again. */
export function WaitlistBox() {
  const { site } = useSite()
  const form = useForm<JoinWaitlistInput>({
    resolver: zodResolver(joinWaitlistSchema),
    defaultValues: { email: '', website: '' },
  })
  const join = useSave({ save: api.joinWaitlist, showsOwnError: true })
  const taking = site.settings.open && !site.full
  if (!site.waitlist || taking) return null

  return (
    <div className="waitlist card">
      <div className="waitlist-icon">{join.isSuccess ? <Check /> : <BellRing />}</div>
      {join.isSuccess ? (
        <p role="status">{t('home.waitlist.done')}</p>
      ) : (
        <form className="grow stack tight" onSubmit={form.handleSubmit((values) => join.mutate(values))}>
          <div>
            <h3>{t('home.waitlist.title')}</h3>
            <p className="muted small">{t('home.waitlist.text')}</p>
          </div>
          <div className="track-form">
            <input
              className="input"
              type="email"
              {...form.register('email')}
              required
              maxLength={160}
              autoComplete="email"
              placeholder="you@example.com"
              aria-label={t('home.waitlist.email')}
            />
            <Button type="submit" loading={join.isPending}>
              {t('home.waitlist.button')}
            </Button>
          </div>
          {/* Spam trap: hidden from people, tempting for bots. */}
          <div className="hp" aria-hidden="true">
            <label>
              Website
              <input tabIndex={-1} autoComplete="off" {...form.register('website')} />
            </label>
          </div>
          <FormError message={form.formState.errors.email?.message ?? join.error?.message ?? null} />
        </form>
      )}
    </div>
  )
}
