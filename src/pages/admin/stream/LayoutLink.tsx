import { ExternalLink, RefreshCw } from 'lucide-react'
import type { StreamLayoutEntry } from '../../../../shared/types'
import { api } from '../../../api'
import { queries } from '../../../api/queries'
import { useSave } from '../../../api/save'
import { Button, CopyButton } from '../../../ui'

/** The secret address of a layout, and how to put it into OBS. */
export function LayoutLink({ layout }: { layout: StreamLayoutEntry }) {
  const url = `${window.location.origin}/stream/${layout.token}`
  const renew = useSave({
    save: () => api.renewStream(layout.id),
    stores: queries.streamAdmin(),
    done: 'New link ready',
  })
  return (
    <div className="card pad stack">
      <h3>Link for OBS</h3>
      <div className="linkbox">
        <code>{url}</code>
        <CopyButton text={url} label="Copy" />
      </div>
      <p className="muted small">
        In OBS, press + under Sources, choose <strong>Browser</strong> and paste the link. Set the width to 1920 and the
        height to 1080. Saved changes appear within a few seconds. Keep the link to yourself.
      </p>
      <div className="row wrap">
        <a className="btn secondary sm" href={url} target="_blank" rel="noreferrer">
          <ExternalLink />
          Open
        </a>
        <Button
          variant="ghost"
          size="sm"
          loading={renew.isPending}
          onClick={() => {
            if (window.confirm('Make a new link? OBS stops showing this layout until you paste the new one.'))
              renew.mutate()
          }}
        >
          <RefreshCw />
          New link
        </Button>
      </div>
    </div>
  )
}
