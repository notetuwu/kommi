import { Download, Lock, PackageCheck } from 'lucide-react'
import type { PublicTrack } from '../../../shared/types'
import { clientFileUrl } from '../../api'
import { t } from '../../i18n'
import { formatBytes, money } from '../../lib'

/** The finished files, downloadable once they are released. */
export function FilesCard({
  data,
  remaining,
  currency,
}: {
  data: PublicTrack
  remaining: number | null
  currency: string
}) {
  return (
    <div className="card pad" style={{ marginTop: 16 }}>
      <div className="card-head">
        <h3>
          <PackageCheck /> {t('track.files.title')}
        </h3>
      </div>
      {data.filesLocked && (
        <div className="track-status" style={{ margin: '0 0 6px' }}>
          <Lock style={{ width: 18, height: 18, flex: 'none', color: 'var(--accent-ink)' }} />
          <span>
            {remaining ? t('track.files.lockedWith', { amount: money(remaining, currency) }) : t('track.files.locked')}
          </span>
        </div>
      )}
      {data.files.map((file) => (
        <div key={file.id} className="line-item">
          <div className="grow">
            <strong className="clamp1" style={{ display: 'block', fontWeight: 600 }}>
              {file.name}
            </strong>
            <div className="muted small">{formatBytes(file.size)}</div>
          </div>
          {data.filesLocked ? (
            <span className="chip">
              <Lock style={{ width: 12, height: 12, marginRight: 5 }} />
              {t('track.files.lockedChip')}
            </span>
          ) : (
            <a className="btn sm" href={clientFileUrl(data.code, file.id)} download>
              <Download />
              {t('track.files.download')}
            </a>
          )}
        </div>
      ))}
    </div>
  )
}
