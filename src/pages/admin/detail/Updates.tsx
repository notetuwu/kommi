import { Check, Hourglass, MessageSquareText, PencilLine, Stamp, ThumbsUp } from 'lucide-react'
import { useState } from 'react'
import type { CommissionDetail } from '../../../../shared/types'
import { adminUpdateImageDownloadUrl, adminUpdateImageUrl, api } from '../../../api'
import { Composer } from '../../../composer'
import { useSite } from '../../../site'
import { Thread } from '../../../thread'
import type { Run } from './shared'

/** The conversation with the client, and the box for posting a new update. */
export function Updates({ data, run }: { data: CommissionDetail; run: Run }) {
  const { site } = useSite()
  const [message, setMessage] = useState('')
  const [images, setImages] = useState<File[]>([])
  const [watermark, setWatermark] = useState(true)
  /** The update asks the client to approve it before work goes on. */
  const [approval, setApproval] = useState(false)
  const [busy, setBusy] = useState(false)
  const first = data.clientName.split(' ')[0]
  const stamp = site.settings.watermarkText || site.settings.artistName

  const submit = async () => {
    if (!message.trim() && !images.length) return
    setBusy(true)
    const ok = await run(() => api.addUpdate(data.id, message, images, watermark, approval), approval ? `Sent to ${first} for approval` : 'Update posted')
    setBusy(false)
    if (ok) {
      setMessage('')
      setImages([])
      setApproval(false)
    }
  }

  return (
    <div className="card pad">
      <div className="card-head">
        <h3>
          <MessageSquareText /> Updates and messages
        </h3>
        {data.revisions > 0 && (
          <span className={`chip ${data.revisionsUsed >= data.revisions ? 'warn' : ''}`} title="Counted each time the client answers an update with a request for changes">
            Changes: {data.revisionsUsed} of {data.revisions} rounds used
          </span>
        )}
      </div>
      {data.updates.length > 0 && (
        <div style={{ marginBottom: 14 }}>
          <Thread
            updates={data.updates}
            imageUrl={adminUpdateImageUrl}
            downloadUrl={adminUpdateImageDownloadUrl}
            names={{ artist: 'You', client: first }}
            me="artist"
            footer={(u) =>
              u.approval && (
                <span className={`approval-state ${u.approval}`}>
                  {u.approval === 'pending' ? <Hourglass /> : u.approval === 'approved' ? <Check /> : <PencilLine />}
                  {u.approval === 'pending' ? `Waiting for ${first} to approve` : u.approval === 'approved' ? `${first} approved this` : `${first} asked for changes`}
                </span>
              )
            }
            onDelete={(u) => {
              if (window.confirm(u.author === 'client' ? `Delete this message from ${first}?` : 'Delete this update?')) {
                void run(() => api.deleteUpdate(data.id, u.id))
              }
            }}
          />
        </div>
      )}
      <Composer
        value={message}
        onChange={setMessage}
        files={images}
        onFiles={setImages}
        maxFiles={6}
        maxLength={1000}
        placeholder={`Write an update for ${first}…`}
        label="New update"
        busy={busy}
        onSend={() => void submit()}
        tools={
          <>
            <button
              type="button"
              className={`composer-tool text ${approval ? 'on' : ''}`}
              aria-pressed={approval}
              onClick={() => setApproval(!approval)}
              title={
                approval
                  ? `${first} gets two buttons under this update: approve it, or ask for changes. Click to send it as a plain update.`
                  : `Click to ask ${first} to approve this update (a sketch, say) before you carry on.`
              }
            >
              <ThumbsUp />
              {approval ? 'Asking for approval' : 'Ask for approval'}
            </button>
            {images.length > 0 && (
              <button
                type="button"
                className={`composer-tool text ${watermark ? 'on' : ''}`}
                aria-pressed={watermark}
                onClick={() => setWatermark(!watermark)}
                title={watermark ? `"${stamp}" is stamped across each picture, and only the stamped copy is stored. Click to send them as they are.` : 'The pictures are sent as they are. Click to watermark them.'}
              >
                <Stamp />
                {watermark ? 'Watermark on' : 'No watermark'}
              </button>
            )}
          </>
        }
      />
    </div>
  )
}
