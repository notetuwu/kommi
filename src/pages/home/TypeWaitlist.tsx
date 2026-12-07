import { zodResolver } from '@hookform/resolvers/zod'
import { BellRing } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { type JoinWaitlistInput, joinWaitlistSchema } from '../../../shared/schemas/waitlist'
import type { CommissionType } from '../../../shared/types'
import { api } from '../../api'
import { useSave } from '../../api/save'
import { t } from '../../i18n'
import { useSite } from '../../site'
import { Button, FormError, Modal } from '../../ui'

/** A full type's way onto its waitlist: a button, and a small window asking for an email address. */
export function TypeWaitlist({ type }: { type: Pick<CommissionType, 'id' | 'name'> }) {
  const { site } = useSite()
  const [open, setOpen] = useState(false)
  const { waitlistMode, turnHours: hours } = site.settings
  const queue = waitlistMode === 'queue'
  const form = useForm<JoinWaitlistInput>({
    resolver: zodResolver(joinWaitlistSchema),
    defaultValues: { email: '', website: '', typeId: type.id },
  })

  const join = useSave({ save: api.joinWaitlist, showsOwnError: true })
  if (!site.waitlist) return null

  return (
    <>
      <Button
        variant="secondary"
        size="sm"
        onClick={(e) => {
          // On the request form it sits inside the type's box; on the home page beside the price.
          e.preventDefault()
          e.stopPropagation()
          setOpen(true)
        }}
      >
        <BellRing /> {t('home.waitlist.typeButton')}
      </Button>
      {open && (
        <Modal title={t('home.waitlist.typeTitle', { type: type.name })} onClose={() => setOpen(false)}>
          {join.data ? (
            <p role="status">
              {queue
                ? t('home.waitlist.typeDoneQueue', { place: join.data.place, type: type.name, hours })
                : t('home.waitlist.typeDone', { type: type.name })}
            </p>
          ) : (
            <form className="stack" onSubmit={form.handleSubmit((values) => join.mutate(values))}>
              <p className="muted small" style={{ margin: 0 }}>
                {queue ? t('home.waitlist.typeTextQueue', { hours }) : t('home.waitlist.typeText', { type: type.name })}
              </p>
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
        </Modal>
      )}
    </>
  )
}
