import { ArrowRight, Check, Hourglass, MailCheck, Moon } from 'lucide-react'
import { Link } from 'react-router'
import { t } from '../../i18n'
import { trackUrl } from '../../lib'
import { PublicShell } from '../../site'
import { CopyButton, Empty, JunkNotice } from '../../ui'
import { AwayNotice } from '../home/AwayNotice'
import { WaitlistBox } from '../home/Waitlist'

/** Who sent the request, for the thank-you. */
interface Sender {
  name: string
  contact: string
}

/** The request is waiting for its sender to open the link in their inbox. */
export function AwaitingConfirm({ form }: { form: Sender }) {
  return (
    <PublicShell>
      <div className="page container narrow">
        <div className="card pad stack" style={{ alignItems: 'flex-start', padding: 32 }}>
          <div className="success-mark">
            <MailCheck />
          </div>
          <div>
            <h1 className="page-title">{t('request.confirm.title')}</h1>
            <p className="muted">
              {t('request.confirm.text', { name: form.name.split(' ')[0], contact: form.contact })}
            </p>
          </div>
          <JunkNotice>{t('request.confirm.expires')}</JunkNotice>
        </div>
      </div>
    </PublicShell>
  )
}

/** The request went straight through: here is the tracking link. */
export function Sent({ code, form }: { code: string; form: Sender }) {
  const url = trackUrl(code)
  return (
    <PublicShell>
      <div className="page container narrow">
        <div className="card pad stack" style={{ alignItems: 'flex-start', padding: 32 }}>
          <div className="success-mark">
            <Check />
          </div>
          <div>
            <h1 className="page-title">{t('request.sent.title')}</h1>
            <p className="muted">{t('request.sent.text', { name: form.name.split(' ')[0], contact: form.contact })}</p>
          </div>
          <div style={{ width: '100%' }}>
            <p className="small" style={{ fontWeight: 600, marginBottom: 8 }}>
              {t('request.sent.linkTitle')}
            </p>
            <div className="linkbox">
              <code>{url}</code>
              <CopyButton text={url} />
            </div>
            <p className="muted small" style={{ marginTop: 8 }}>
              {t('request.sent.linkHint')}
            </p>
          </div>
          <Link to={`/track/${code}`} className="btn">
            {t('request.sent.open')}
            <ArrowRight />
          </Link>
        </div>
      </div>
    </PublicShell>
  )
}

/** No request can be sent: commissions are closed, or every slot is taken. */
export function Closed({ full }: { full?: boolean }) {
  return (
    <PublicShell>
      <div className="page container narrow">
        <div className="card">
          <Empty icon={full ? Hourglass : Moon} title={t(full ? 'request.fullTitle' : 'request.closedTitle')}>
            {t(full ? 'request.fullText' : 'request.closedText')}
          </Empty>
        </div>
        <AwayNotice />
        <WaitlistBox />
      </div>
    </PublicShell>
  )
}
