import { TreePalm } from 'lucide-react'
import { Emotes } from '../../chat/emotes'
import { t } from '../../i18n'
import { formatDate } from '../../lib'
import { useSite } from '../../site'

/** Says when the artist is away, while that is planned or running. */
export function AwayNotice() {
  const { away } = useSite().site
  if (!away) return null

  return (
    <div className="track-status" style={{ margin: '18px 0 0' }} role="status">
      <TreePalm style={{ width: 20, height: 20, flex: 'none', color: 'var(--accent-ink)' }} />
      <span>
        <strong>{t('common.away', { from: formatDate(away.from), to: formatDate(away.to) })}</strong>
        {away.message && (
          <span className="prewrap">
            {' '}
            <Emotes>{away.message}</Emotes>
          </span>
        )}
      </span>
    </div>
  )
}
