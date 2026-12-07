import { useQueryClient } from '@tanstack/react-query'
import { Check, MessageSquareText, PencilLine } from 'lucide-react'
import { useState } from 'react'
import type { PublicTrack, Update } from '../../../shared/types'
import { api, clientUpdateImageUrl, clientUpdateMediaUrl } from '../../api'
import { queries } from '../../api/queries'
import { useSave } from '../../api/save'
import { Composer } from '../../chat/composer'
import { Thread } from '../../chat/thread'
import { t } from '../../i18n'
import { PinsButton } from '../../pictures/pins'
import { FormError } from '../../ui'
import { ApprovalBox } from './ApprovalBox'

/** Updates from the artist and the client's replies, with a box to write back. */
export function Conversation({ data, artist }: { data: PublicTrack; artist: string }) {
  const [message, setMessage] = useState('')
  const [images, setImages] = useState<File[]>([])
  const closed = data.status === 'declined' || data.status === 'cancelled'

  const cache = useQueryClient()
  const send = useSave({
    save: () => api.sendMessage(data.code, message, images),
    onSaved: ({ updates }) => {
      cache.setQueryData(queries.track(data.code).queryKey, (track) => track && { ...track, updates })
      setMessage('')
      setImages([])
    },
    showsOwnError: true,
  })

  const submit = () => {
    if (message.trim() || images.length) send.mutate()
  }

  const imageUrl = (id: number, size: 'thumb' | 'full') => clientUpdateImageUrl(data.code, id, size)
  const footer = (update: Update) => {
    if (update.approval === 'pending') return closed ? null : <ApprovalBox data={data} update={update} />
    if (!update.approval) return null

    return (
      <>
        <span className={`approval-state ${update.approval}`}>
          {update.approval === 'approved' ? <Check /> : <PencilLine />}
          {t(update.approval === 'approved' ? 'track.approval.approved' : 'track.approval.changed')}
        </span>
        <PinsButton update={update} imageUrl={imageUrl} />
      </>
    )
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
        <Thread
          updates={data.updates}
          imageUrl={imageUrl}
          mediaUrl={(id) => clientUpdateMediaUrl(data.code, id)}
          names={{ artist, client: t('track.conversation.you') }}
          me="client"
          footer={footer}
        />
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
            busy={send.isPending}
            onSend={() => submit()}
          />
          <FormError message={send.error?.message ?? null} />
        </div>
      )}
    </div>
  )
}
