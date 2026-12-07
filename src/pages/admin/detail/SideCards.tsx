import { Ban, ClipboardCheck, ExternalLink, Link2, StickyNote, Trash2, TriangleAlert } from 'lucide-react'
import { useState } from 'react'
import { type CommissionDetail, FLAGS } from '../../../../shared/types'
import { api } from '../../../api'
import { useSaveCommission } from '../../../api/save'
import { formatDate, trackUrl } from '../../../lib'
import { Button, CopyButton, Modal } from '../../../ui'

/** The link the client follows their commission with. */
export function TrackingLink({ data }: { data: CommissionDetail }) {
  const url = trackUrl(data.code)
  return (
    <div className="card pad">
      <div className="card-head">
        <h3>
          <Link2 /> Client tracking link
        </h3>
        <a
          className="btn ghost sm icon"
          href={url}
          target="_blank"
          rel="noreferrer"
          aria-label="Open tracking page"
          title="Open tracking page"
        >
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

/** The terms as the client accepted them on the request form. */
export function AgreedCard({ data }: { data: CommissionDetail }) {
  const [showTerms, setShowTerms] = useState(false)
  if (!data.termsAcceptedAt) return null

  return (
    <div className="card pad">
      <div className="card-head">
        <h3>
          <ClipboardCheck /> From the request form
        </h3>
      </div>
      {data.termsAcceptedAt && (
        <p className="small">
          {data.clientName.split(' ')[0]} accepted your terms on <strong>{formatDate(data.termsAcceptedAt)}</strong>.{' '}
          {data.termsText && (
            <button type="button" className="link-button" onClick={() => setShowTerms(true)}>
              Show what they read
            </button>
          )}
        </p>
      )}
      {showTerms && (
        <Modal title="Terms as accepted" onClose={() => setShowTerms(false)}>
          <p className="muted small" style={{ marginBottom: 10 }}>
            Kept exactly as they read on {formatDate(data.termsAcceptedAt ?? '')}. Changing your terms later does not
            change this copy.
          </p>
          <p className="prewrap">{data.termsText}</p>
        </Modal>
      )}
    </div>
  )
}

/** Shown on requests and stopped commissions: drops everything this sender sends from now on. */
export function BlockCard({ data }: { data: CommissionDetail }) {
  const block = useSaveCommission(data.id, { save: () => api.blockSender(data.id), done: 'Sender blocked' })
  return (
    <div className="card pad row between">
      <span className="muted small">
        <Ban style={{ width: 14, height: 14, verticalAlign: -2, marginRight: 6 }} />
        {data.senderBlocked
          ? 'This sender is blocked: new requests from them are dropped. Unblock in Settings.'
          : 'Spam? Blocking drops every new request from this sender, by their contact and their network.'}
        {data.flags.length > 0 && (
          <span className="suspicious" style={{ marginTop: 6 }}>
            <TriangleAlert /> Looks suspicious: {data.flags.map((flag) => FLAGS[flag].toLowerCase()).join('; ')}
          </span>
        )}
      </span>
      {!data.senderBlocked && (
        <Button
          variant="secondary"
          size="sm"
          onClick={() => {
            if (
              window.confirm(
                `Block ${data.clientContact || data.clientName}? New requests from them will be dropped without a trace.`,
              )
            ) {
              block.mutate()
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
