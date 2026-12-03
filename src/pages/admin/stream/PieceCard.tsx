import { useQuery } from '@tanstack/react-query'
import { ACTIVE, type StreamAdmin } from '../../../../shared/types'
import { api } from '../../../api'
import { queries } from '../../../api/queries'
import { useSave } from '../../../api/save'
import { Checkbox, Dropdown } from '../../../ui'

/** Which piece is on stream, and which clients may be named. */
export function PieceCard({ stream }: { stream: StreamAdmin }) {
  const { data } = useQuery(queries.overview())
  const pick = useSave({ save: api.setStreamCurrent, stores: queries.streamAdmin() })
  const show = useSave({
    save: ({ id, on }: { id: number; on: boolean }) => api.showOnStream(id, on),
    refreshes: [queries.overview(), queries.streamAdmin()],
  })
  const running = (data?.commissions ?? []).filter((c) => ACTIVE.includes(c.status))
  if (!running.length) return null
  const current = running.some((c) => c.id === stream.currentId) ? stream.currentId : null
  return (
    <div className="card pad stack">
      <div className="row between wrap">
        <h3>On stream right now</h3>
        <Dropdown
          variant="secondary"
          label="Current piece"
          value={current ?? 0}
          options={[
            { value: 0, name: 'The one worked on last' },
            ...running.map((c) => ({ value: c.id, name: c.title })),
          ]}
          onPick={(id) => pick.mutate(id || null)}
        />
      </div>
      <p className="muted small">
        Viewers only see the commission type. Tick a commission to also show the client's first name, the title and
        preview pictures; ask the client first.
      </p>
      <div className="stream-pieces">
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
      </div>
    </div>
  )
}
