import { useQuery } from '@tanstack/react-query'
import { EyeOff } from 'lucide-react'
import { useState } from 'react'
import { ACTIVE, type StreamAdmin } from '../../../../shared/types'
import { api } from '../../../api'
import { queries } from '../../../api/queries'
import { useSave } from '../../../api/save'
import { Button, Checkbox, Dropdown, Modal } from '../../../ui'

/** Which piece is on stream, and which clients may be named. */
/** Why this piece is the one on stream. */
function whyShown(showing: boolean, picked: boolean): string {
  if (!showing) return 'No commission has been started, so the canvas below shows a sample.'
  if (picked) return 'You picked this one.'

  return 'Picked by itself: the one you last moved to another stage or posted an update on.'
}

export function PieceCard({ stream }: { stream: StreamAdmin }) {
  const { data } = useQuery(queries.overview())
  const [privacy, setPrivacy] = useState(false)
  const pick = useSave({ save: api.setStreamCurrent, stores: queries.streamAdmin() })
  const show = useSave({
    save: ({ id, on }: { id: number; on: boolean }) => api.showOnStream(id, on),
    refreshes: [queries.overview(), queries.streamAdmin()],
  })

  const running = (data?.commissions ?? []).filter((c) => ACTIVE.includes(c.status))
  const picked = running.some((c) => c.id === stream.currentId) ? stream.currentId : null

  return (
    <div className="card pad row between wrap">
      <span className="grow">
        <span className="muted small">On stream right now: </span>
        <strong>{stream.showing?.title ?? 'nothing yet'}</strong>
        <span className="muted small" style={{ display: 'block' }}>
          {whyShown(!!stream.showing, picked !== null)}
        </span>
      </span>
      <div className="row wrap">
        {running.length > 0 && (
          <Dropdown
            variant="secondary"
            label="Piece on stream"
            value={picked ?? 0}
            options={[{ value: 0, name: 'Choose by itself' }, ...running.map((c) => ({ value: c.id, name: c.title }))]}
            onPick={(id) => pick.mutate(id || null)}
          />
        )}
        <Button variant="secondary" size="sm" onClick={() => setPrivacy(true)}>
          <EyeOff />
          What viewers see
        </Button>
      </div>
      {privacy && (
        <Modal title="What viewers see" onClose={() => setPrivacy(false)}>
          <p className="muted small" style={{ marginBottom: 10 }}>
            Viewers only see the commission type. Tick a commission to also show the client's first name, the title and
            preview pictures. Ask the client first.
          </p>
          {running.length === 0 && <p className="small">There are no open commissions.</p>}
          {running.map((c) => (
            <label key={c.id} className="line-item" style={{ cursor: 'pointer' }}>
              <Checkbox
                checked={c.streamShow}
                disabled={show.isPending}
                onChange={(e) => show.mutate({ id: c.id, on: e.target.checked })}
              />
              <span className="grow clamp1">{c.title}</span>
              <span className="muted small">{c.clientName}</span>
            </label>
          ))}
        </Modal>
      )}
    </div>
  )
}
