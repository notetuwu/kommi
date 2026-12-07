import { BellRing } from 'lucide-react'
import { language, t } from '../../i18n'

/** Above the request form, for whoever came with the link from their turn in the waitlist queue. */
export function TurnNotice({ until, gone }: { until: string | null; gone: boolean }) {
  if (!until && !gone) return null

  const when = until
    ? new Date(until).toLocaleString(language(), {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        hour: '2-digit',
        minute: '2-digit',
      })
    : ''

  return (
    <div className="card pad turn-notice" role="status" style={{ marginBottom: 20 }}>
      <BellRing />
      <span>{until ? t('request.turnHeld', { until: when }) : t('request.turnGone')}</span>
    </div>
  )
}
