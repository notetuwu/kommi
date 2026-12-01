import { Ban, ExternalLink, Link2, StickyNote, Trash2 } from 'lucide-react'
import type { CommissionDetail } from '../../../../shared/types'
import { api } from '../../../api'
import { trackUrl } from '../../../lib'
import { Button, CopyButton } from '../../../ui'
import type { Run } from './shared'

/** The link the client follows their commission with. */
export function TrackingLink({ data }: { data: CommissionDetail }) {
  const url = trackUrl(data.code)
  return (
    <div className="card pad">
      <div className="card-head">
        <h3>
          <Link2 /> Client tracking link
        </h3>
        <a className="btn ghost sm icon" href={url} target="_blank" rel="noreferrer" aria-label="Open tracking page" title="Open tracking page">
          <ExternalLink />
        </a>
      </div>
      <div className="linkbox">
        <code>{url}</code>
        <CopyButton text={url} label="Copy" />
      </div>
      <p className="muted small" style={{ marginTop: 8 }}>
        Send this to {data.clientName.split(' ')[0]} so they can follow progress and see what they have paid.
      </p>
    </div>
  )
}

/** Shown on requests and stopped commissions: drops everything this sender sends from now on. */
export function BlockCard({ data, run }: { data: CommissionDetail; run: Run }) {
  return (
    <div className="card pad row between">
      <span className="muted small">
        <Ban style={{ width: 14, height: 14, verticalAlign: -2, marginRight: 6 }} />
        {data.senderBlocked
          ? 'This sender is blocked: new requests from them are dropped. Unblock in Settings.'
          : 'Spam? Blocking drops every new request from this sender.'}
      </span>
      {!data.senderBlocked && (
        <Button
          variant="secondary"
          size="sm"
          onClick={() => {
            if (window.confirm(`Block ${data.clientContact || data.clientName}? New requests from them will be dropped without a trace.`)) {
              void run(() => api.blockSender(data.id), 'Sender blocked')
            }
          }}
        >
          <Ban />
          Block sender
        </Button>
      )}
    </div>
  )
}

export function DeleteCard({ onDelete }: { onDelete: () => void }) {
  return (
    <div className="card pad row between">
      <span className="muted small">
        <StickyNote style={{ width: 14, height: 14, verticalAlign: -2, marginRight: 6 }} />
        Removes it everywhere, including payments.
      </span>
      <Button variant="danger" size="sm" onClick={onDelete}>
        <Trash2 />
        Delete
      </Button>
    </div>
  )
}
