import { BadgeCheck, ExternalLink } from 'lucide-react'
import type { PublicTrack } from '../../../shared/types'
import { api } from '../../api'
import { queries } from '../../api/queries'
import { useSave } from '../../api/save'
import { t } from '../../i18n'
import { CopyButton, Switch } from '../../ui'

/** Once the piece is finished and paid: the page the client can show others, and whether it names them. */
export function RightsCard({ data }: { data: PublicTrack }) {
  const names = useSave({ save: (show: boolean) => api.showNames(data.code, show), stores: queries.track(data.code) })
  if (!data.rights) return null
  const path = `/rights/${data.rights.code}`

  return (
    <div className="card pad stack">
      <div className="card-head" style={{ marginBottom: 0 }}>
        <h3>
          <BadgeCheck /> {t('track.rights.title')}
        </h3>
      </div>
      <p className="small">
        <strong>{data.rights.name}.</strong> <span className="muted">{t('track.rights.hint')}</span>
      </p>
      <Switch
        checked={data.rights.showNames}
        onChange={(show) => names.mutate(show)}
        title={t('track.rights.names')}
        description={t('track.rights.namesHint')}
      />
      <div className="row wrap">
        <a className="btn secondary sm" href={path} target="_blank" rel="noreferrer">
          <ExternalLink />
          {t('track.rights.open')}
        </a>
        <CopyButton text={window.location.origin + path} label={t('track.rights.copy')} />
      </div>
    </div>
  )
}
