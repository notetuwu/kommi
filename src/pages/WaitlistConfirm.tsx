import { BellRing, Check } from 'lucide-react'
import { Link, useParams } from 'react-router'
import { api } from '../api'
import { useSave } from '../api/save'
import { t } from '../i18n'
import { PublicShell, useSite } from '../site'
import { Button, Empty, FormError } from '../ui'

/**
 * Where the link in the "confirm your place" email leads. Confirming takes one press of a button and does
 * not happen by merely opening the page, because mail programs open links on their own to check them.
 */
export default function WaitlistConfirm() {
  const { token = '' } = useParams()
  const { waitlistMode, turnHours: hours } = useSite().site.settings
  const confirm = useSave({ save: api.confirmWaitlist, showsOwnError: true })
  const done = confirm.data

  /** What they are told once they are on the list: their place in the queue, or simply that they will hear. */
  const outcome = () => {
    if (!done) return ''
    if (!done.typeName) return t('home.waitlist.done')
    if (waitlistMode !== 'queue') return t('home.waitlist.typeDone', { type: done.typeName })

    return t('home.waitlist.typeDoneQueue', { place: done.place, type: done.typeName, hours })
  }

  return (
    <PublicShell>
      <div className="page container narrow">
        <div className="card">
          {done ? (
            <Empty icon={Check} title={t('home.waitlist.confirmedTitle')}>
              <span style={{ display: 'block', marginBottom: 14 }}>{outcome()}</span>
              <Link to="/" className="btn sm secondary">
                {t('common.backHome')}
              </Link>
            </Empty>
          ) : (
            <Empty icon={BellRing} title={t('home.waitlist.confirmTitle')}>
              <span style={{ display: 'block', marginBottom: 14 }}>{t('home.waitlist.confirmText')}</span>
              <Button size="sm" loading={confirm.isPending} onClick={() => confirm.mutate(token)}>
                {t('home.waitlist.confirmButton')}
              </Button>
              <FormError message={confirm.error?.message ?? null} />
            </Empty>
          )}
        </div>
      </div>
    </PublicShell>
  )
}
