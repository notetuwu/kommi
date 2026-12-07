import { ExternalLink, RefreshCw } from 'lucide-react'
import type { StreamLayoutEntry } from '../../../../shared/types'
import { api } from '../../../api'
import { queries } from '../../../api/queries'
import { useSave } from '../../../api/save'
import { ask, Button, CopyButton, Modal } from '../../../ui'

interface Props {
  layout: StreamLayoutEntry
  dirty: boolean
  onClose: () => void
}

/** The secret address of a layout, and how to put it into a streaming program. */
export function LayoutLink({ layout, dirty, onClose }: Props) {
  const url = `${window.location.origin}/stream/${layout.token}`
  const renew = useSave({
    save: () => api.renewStream(layout.id),
    stores: queries.streamAdmin(),
    done: 'New link ready',
  })

  return (
    <Modal title="Put it on stream" onClose={onClose}>
      <div className="stack">
        <ol className="stage-howto">
          <li>
            Copy this link:
            <div className="linkbox" style={{ marginTop: 6 }}>
              <code>{url}</code>
              <CopyButton text={url} label="Copy" />
            </div>
          </li>
          <li>
            In OBS, press + under Sources and choose <strong>Browser</strong>.
          </li>
          <li>
            Paste the link, and set the width to <strong>{layout.width}</strong> and the height to{' '}
            <strong>{layout.height}</strong>.
          </li>
        </ol>
        {dirty && <p className="small">You have unsaved changes. They show up on stream once you save.</p>}
        <p className="muted small">
          Every layout has its own link, so you can use several at the same time, such as one for Twitch and one for
          TikTok. Saved changes appear by themselves. Keep the links to yourself.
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
            onClick={async () => {
              if (await ask('Make a new link? OBS stops showing this layout until you paste the new one.', 'New link'))
                renew.mutate()
            }}
          >
            <RefreshCw />
            New link
          </Button>
        </div>
      </div>
    </Modal>
  )
}
