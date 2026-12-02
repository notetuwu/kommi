import { useQueryClient } from '@tanstack/react-query'
import { Check, MessageSquareText, PencilLine } from 'lucide-react'
import { useState } from 'react'
import type { PublicTrack, Update } from '../../../shared/types'
import { api, clientUpdateImageUrl } from '../../api'
import { queries } from '../../api/queries'
import { useSave } from '../../api/save'
import { Composer } from '../../composer'
import { t } from '../../i18n'
import { Thread } from '../../thread'
import { Button, FormError } from '../../ui'

/** Under an update that asks for approval: the two answers, and a box for saying what to change. */
function ApprovalBox({ data, update }: { data: PublicTrack; update: Update }) {
  const [changing, setChanging] = useState(false)
  const [message, setMessage] = useState('')
  const reply = useSave({
    save: (decision: 'approved' | 'changes') =>
      api.answerApproval(data.code, update.id, { decision, message: decision === 'changes' ? message : '' }),
    stores: queries.track(data.code),
    showsOwnError: true,
  })
  const busy = reply.isPending

  return (
    <div className="approval">
      <strong>{t('track.approval.ask')}</strong>
      {data.revisions > 0 && (
        <span className="muted small">
          {data.revisionsUsed >= data.revisions
            ? t('track.approval.roundsOver', { total: data.revisions })
            : t('track.approval.rounds', { used: data.revisionsUsed, total: data.revisions })}
        </span>
      )}
      {changing ? (
        <>
          <textarea
            className="input"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            rows={3}
            maxLength={1500}
            autoFocus
            aria-label={t('track.approval.changesLabel')}
            placeholder={t('track.approval.changesLabel')}
          />
          <div className="row wrap">
            <Button
              size="sm"
              loading={busy}
              disabled={message.trim().length < 5}
              onClick={() => reply.mutate('changes')}
            >
              {t('track.approval.send')}
            </Button>
            <Button variant="ghost" size="sm" disabled={busy} onClick={() => setChanging(false)}>
              {t('track.approval.cancel')}
            </Button>
          </div>
        </>
      ) : (
        <div className="row wrap">
          <Button size="sm" loading={busy} onClick={() => reply.mutate('approved')}>
            {!busy && <Check />}
            {t('track.approval.approve')}
          </Button>
          <Button variant="secondary" size="sm" disabled={busy} onClick={() => setChanging(true)}>
            <PencilLine />
            {t('track.approval.changes')}
          </Button>
        </div>
      )}
      <FormError message={reply.error?.message ?? null} />
    </div>
  )
}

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

  const footer = (update: Update) => {
    if (update.approval === 'pending') return closed ? null : <ApprovalBox data={data} update={update} />
    if (!update.approval) return null
    return (
      <span className={`approval-state ${update.approval}`}>
        {update.approval === 'approved' ? <Check /> : <PencilLine />}
        {t(update.approval === 'approved' ? 'track.approval.approved' : 'track.approval.changed')}
      </span>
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
          imageUrl={(id, size) => clientUpdateImageUrl(data.code, id, size)}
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
