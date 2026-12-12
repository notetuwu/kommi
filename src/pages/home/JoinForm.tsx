import { zodResolver } from '@hookform/resolvers/zod'
import { type ReactNode, useState } from 'react'
import { useForm } from 'react-hook-form'
import { type JoinWaitlistInput, joinWaitlistSchema } from '../../../shared/schemas/waitlist'
import { api } from '../../api'
import { useSave } from '../../api/save'
import { t } from '../../i18n'
import { Captcha } from '../../services/captcha'
import { useSite } from '../../site'
import { Button, FormError, JunkNotice } from '../../ui'

interface Props {
  /** The type to wait for; left out for the whole site. */
  typeId?: number
  /** What is shown above the form, such as what joining gets them. */
  children: ReactNode
  /** What is shown once they have joined and nothing more is needed from them. `place` is where they stand. */
  joined: (place: number) => ReactNode
}

/**
 * The email box of a waitlist, with the spam check where that is set up. After joining it shows `joined`,
 * or asks them to open the link in their inbox where addresses have to be confirmed.
 */
export function JoinForm({ typeId, children, joined }: Props) {
  const { site } = useSite()
  const form = useForm<JoinWaitlistInput>({
    resolver: zodResolver(joinWaitlistSchema),
    defaultValues: { email: '', website: '', typeId },
  })
  const [captcha, setCaptcha] = useState('')
  /** Bumped after a failed attempt, to get a fresh spam-check token: each one works once. */
  const [round, setRound] = useState(0)

  const join = useSave({
    save: api.joinWaitlist,
    showsOwnError: true,
    onFailed: () => {
      setCaptcha('')
      setRound((n) => n + 1)
    },
  })

  if (join.data?.confirm)
    return (
      <div className="grow stack tight" role="status">
        <p>{t('home.waitlist.checkInbox')}</p>
        <JunkNotice />
      </div>
    )

  if (join.data) return <p role="status">{joined(join.data.place)}</p>

  return (
    <form className="grow stack tight" onSubmit={form.handleSubmit((values) => join.mutate({ ...values, captcha }))}>
      {children}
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
        <Button type="submit" loading={join.isPending} disabled={!!site.turnstileSiteKey && !captcha}>
          {t('home.waitlist.button')}
        </Button>
      </div>
      {site.turnstileSiteKey && <Captcha siteKey={site.turnstileSiteKey} round={round} onToken={setCaptcha} />}

      {/* Spam trap: hidden from people, tempting for bots. */}
      <div className="hp" aria-hidden="true">
        <label>
          Website
          <input tabIndex={-1} autoComplete="off" {...form.register('website')} />
        </label>
      </div>
      <FormError message={form.formState.errors.email?.message ?? join.error?.message ?? null} />
    </form>
  )
}
