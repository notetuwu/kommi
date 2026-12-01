import { t } from '../../i18n'
import { MessageSquareText } from 'lucide-react'
import { useState } from 'react'
import type { PublicTrack, Update } from '../../../shared/types'
import { api, clientUpdateImageUrl } from '../../api'
import { Composer } from '../../composer'
import { Thread } from '../../thread'
import { FormError } from '../../ui'

/** Updates from the artist and the client's replies, with a box to write back. */
export function Conversation({ data, artist, onUpdates }: { data: PublicTrack; artist: string; onUpdates: (updates: Update[]) => void }) {
  const [message, setMessage] = useState('')
  const [images, setImages] = useState<File[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const closed = data.status === 'declined' || data.status === 'cancelled'

  const submit = async () => {
    if (!message.trim() && !images.length) return
    setBusy(true)
    setError(null)
    try {
      onUpdates((await api.sendMessage(data.code, message, images)).updates)
      setMessage('')
      setImages([])
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="card pad">
      <div className="card-head">
        <h3>
          <MessageSquareText /> {t('track.conversation.title')}
        </h3>
      </div>
      {data.updates.length === 0 ? (
        <p className="muted small">{t('track.conversation.empty')}</p>
      ) : (
        <Thread updates={data.updates} imageUrl={(id, size) => clientUpdateImageUrl(data.code, id, size)} names={{ artist, client: t('track.conversation.you') }} me="client" />
      )}
      {!closed && (
        <div className="stack tight" style={{ marginTop: data.updates.length ? 14 : 16 }}>
          <Composer
            value={message}
            onChange={setMessage}
            files={images}
            onFiles={setImages}
            maxFiles={4}
            maxLength={1500}
            placeholder={t('track.conversation.placeholder')}
            label={t('track.conversation.label')}
            busy={busy}
            onSend={() => void submit()}
          />
          <FormError message={error} />
        </div>
      )}
    </div>
  )
}
