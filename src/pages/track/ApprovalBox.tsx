import { Check, PencilLine } from 'lucide-react'
import { useState } from 'react'
import type { PublicTrack, Update } from '../../../shared/types'
import { api, clientUpdateImageUrl } from '../../api'
import { queries } from '../../api/queries'
import { useSave } from '../../api/save'
import { t } from '../../i18n'
import { Button, Field, FormError, Modal } from '../../ui'
import { type DraftPin, PinEditor } from './PinEditor'

/** Under an update that asks for approval: the two answers, and a window for saying what to change. */
export function ApprovalBox({ data, update }: { data: PublicTrack; update: Update }) {
  const [changing, setChanging] = useState(false)
  // Both are kept here, so closing the window by accident loses nothing.
  const [message, setMessage] = useState('')
  const [pins, setPins] = useState<DraftPin[]>([])
  const reply = useSave({
    save: (decision: 'approved' | 'changes') =>
      api.answerApproval(
        data.code,
        update.id,
        decision === 'approved'
          ? { decision }
          : { decision, message, pins: pins.map(({ imageId, x, y, note }) => ({ imageId, x, y, note })) },
      ),
    stores: queries.track(data.code),
    showsOwnError: true,
  })

  const busy = reply.isPending
  const pictures = update.images.length > 0
  const complete = pins.every((pin) => pin.note.trim()) && (pins.length > 0 || message.trim().length >= 5)
  const error = <FormError message={reply.error?.message ?? null} />
  const rounds = data.revisions > 0 && (
    <span className="muted small">
      {data.revisionsUsed >= data.revisions
        ? t('track.approval.roundsOver', { total: data.revisions })
        : t('track.approval.rounds', { used: data.revisionsUsed, total: data.revisions })}
    </span>
  )

  return (
    <div className="approval">
      <strong>{t('track.approval.ask')}</strong>
      {rounds}
      <div className="row wrap">
        <Button size="sm" loading={busy && !changing} onClick={() => reply.mutate('approved')}>
          {!busy && <Check />}
          {t('track.approval.approve')}
        </Button>
        <Button variant="secondary" size="sm" disabled={busy} onClick={() => setChanging(true)}>
          <PencilLine />
          {t('track.approval.changes')}
        </Button>
      </div>
      {!changing && error}
      {changing && (
        <Modal title={t('track.approval.changes')} wide={pictures} onClose={() => setChanging(false)}>
          <div className="stack">
            {pictures && (
              <PinEditor
                images={update.images}
                imageUrl={(id, size) => clientUpdateImageUrl(data.code, id, size)}
                pins={pins}
                onPins={setPins}
              />
            )}
            <Field label={t(pins.length ? 'track.pins.more' : 'track.approval.changesLabel')}>
              <textarea
                className="input"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                rows={3}
                maxLength={1500}
              />
            </Field>
            {rounds}
            {error}
            <div className="modal-actions" style={{ marginTop: 0 }}>
              <Button variant="ghost" disabled={busy} onClick={() => setChanging(false)}>
                {t('track.approval.cancel')}
              </Button>
              <Button loading={busy} disabled={!complete} onClick={() => reply.mutate('changes')}>
                {t('track.approval.send')}
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}
