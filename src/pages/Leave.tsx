import { BellOff, Check } from 'lucide-react'
import { Link, useParams } from 'react-router'
import { api } from '../api'
import { useSave } from '../api/save'
import { t } from '../i18n'
import { PublicShell } from '../site'
import { Button, Empty, FormError } from '../ui'

/**
 * Where the "leave the waitlist" link in an email leads. Leaving takes one press of a button and
 * does not happen by merely opening the page, because mail programs open links on their own to check them.
 */
export default function Leave() {
  const { token = '' } = useParams()
  const leave = useSave({ save: api.leaveWaitlist, showsOwnError: true })

  return (
    <PublicShell>
      <div className="page container narrow">
        <div className="card">
          {leave.isSuccess ? (
            <Empty icon={Check} title={t('home.waitlist.leftTitle')}>
              <span style={{ display: 'block', marginBottom: 14 }}>{t('home.waitlist.leftText')}</span>
              <Link to="/" className="btn sm secondary">
                {t('common.backHome')}
              </Link>
            </Empty>
          ) : (
            <Empty icon={BellOff} title={t('home.waitlist.leaveTitle')}>
              <span style={{ display: 'block', marginBottom: 14 }}>{t('home.waitlist.leaveText')}</span>
              <Button size="sm" loading={leave.isPending} onClick={() => leave.mutate(token)}>
                {t('home.waitlist.leaveButton')}
              </Button>
              <FormError message={leave.error?.message ?? null} />
            </Empty>
          )}
        </div>
      </div>
    </PublicShell>
  )
}
