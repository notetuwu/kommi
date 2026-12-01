import { MessageSquareText, Stamp } from 'lucide-react'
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
  const [busy, setBusy] = useState(false)
  const first = data.clientName.split(' ')[0]
  const stamp = site.settings.watermarkText || site.settings.artistName

  const submit = async () => {
    if (!message.trim() && !images.length) return
    setBusy(true)
    const ok = await run(() => api.addUpdate(data.id, message, images, watermark), 'Update posted')
    setBusy(false)
    if (ok) {
      setMessage('')
      setImages([])
    }
  }

  return (
    <div className="card pad">
      <div className="card-head">
        <h3>
          <MessageSquareText /> Updates and messages
        </h3>
      </div>
      {data.updates.length > 0 && (
        <div style={{ marginBottom: 14 }}>
          <Thread
            updates={data.updates}
            imageUrl={adminUpdateImageUrl}
            downloadUrl={adminUpdateImageDownloadUrl}
            names={{ artist: 'You', client: first }}
            me="artist"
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
          images.length > 0 && (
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
          )
        }
      />
    </div>
  )
}
