import { t } from '../../i18n'
import { Check, MessageSquareText, PencilLine } from 'lucide-react'
import { useState } from 'react'
import type { PublicTrack, Update } from '../../../shared/types'
import { api, clientUpdateImageUrl } from '../../api'
import { Composer } from '../../composer'
import { Thread } from '../../thread'
import { Button, FormError } from '../../ui'

/** Under an update that asks for approval: the two answers, and a box for saying what to change. */
function ApprovalBox({ data, update, onTrack }: { data: PublicTrack; update: Update; onTrack: (track: PublicTrack) => void }) {
  const [changing, setChanging] = useState(false)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const answer = async (decision: 'approved' | 'changes') => {
    setBusy(true)
    setError(null)
    try {
      onTrack(await api.answerApproval(data.code, update.id, decision, decision === 'changes' ? message : ''))
    } catch (err) {
      setError((err as Error).message)
      setBusy(false)
    }
  }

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
            <Button size="sm" loading={busy} disabled={message.trim().length < 5} onClick={() => void answer('changes')}>
              {t('track.approval.send')}
            </Button>
            <Button variant="ghost" size="sm" disabled={busy} onClick={() => setChanging(false)}>
              {t('track.approval.cancel')}
            </Button>
          </div>
        </>
      ) : (
        <div className="row wrap">
          <Button size="sm" loading={busy} onClick={() => void answer('approved')}>
            {!busy && <Check />}
            {t('track.approval.approve')}
          </Button>
          <Button variant="secondary" size="sm" disabled={busy} onClick={() => setChanging(true)}>
            <PencilLine />
            {t('track.approval.changes')}
          </Button>
        </div>
      )}
      <FormError message={error} />
    </div>
  )
}

/** Updates from the artist and the client's replies, with a box to write back. */
export function Conversation({ data, artist, onUpdates, onTrack }: { data: PublicTrack; artist: string; onUpdates: (updates: Update[]) => void; onTrack: (track: PublicTrack) => void }) {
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

  const footer = (update: Update) => {
    if (update.approval === 'pending') return closed ? null : <ApprovalBox data={data} update={update} onTrack={onTrack} />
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
            busy={busy}
            onSend={() => void submit()}
          />
          <FormError message={error} />
        </div>
      )}
    </div>
  )
}
