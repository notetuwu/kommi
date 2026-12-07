import { useQuery } from '@tanstack/react-query'
import { ArrowDown, ArrowUp } from 'lucide-react'
import { ACTIVE, type StreamAdmin, type StreamQueue } from '../../../../shared/types'
import { api } from '../../../api'
import { queries } from '../../../api/queries'
import { useSave } from '../../../api/save'
import { useStages } from '../../../stages/stages'
import { Button, Checkbox, Modal } from '../../../ui'

/** The order of the queue on stream, and who is in it. The same for every layout. */
export function QueueDialog({ stream, onClose }: { stream: StreamAdmin; onClose: () => void }) {
  const { data } = useQuery(queries.overview())
  const stages = useStages()
  const save = useSave({ save: (queue: StreamQueue) => api.setStreamQueue(queue), stores: queries.streamAdmin() })
  const { order, hidden } = stream.queue
  const place = (id: number) => (order.includes(id) ? order.indexOf(id) : order.length)
  const open = (data?.commissions ?? [])
    .filter((c) => ACTIVE.includes(c.status))
    .sort((a, b) => place(a.id) - place(b.id) || a.id - b.id)
  const ids = open.map((c) => c.id)
  // Commissions that are finished by now drop out of what is saved.
  const left = hidden.filter((id) => ids.includes(id))

  const move = (index: number, by: number) => {
    const next = [...ids]
    next.splice(index + by, 0, ...next.splice(index, 1))
    save.mutate({ order: next, hidden: left })
  }

  return (
    <Modal title="Order and who is in it" onClose={onClose}>
      <p className="muted small" style={{ marginBottom: 10 }}>
        Untick a commission to leave it out of the queue on stream. This does not change your real queue.
      </p>
      {open.length === 0 && <p className="small">You have no accepted commissions right now.</p>}
      {open.map((c, index) => (
        <div key={c.id} className="line-item">
          <Checkbox
            checked={!left.includes(c.id)}
            disabled={save.isPending}
            aria-label={`Show ${c.title}`}
            onChange={(e) =>
              save.mutate({ order, hidden: e.target.checked ? left.filter((id) => id !== c.id) : [...left, c.id] })
            }
          />
          <span className="grow">
            <span className="clamp1">{c.title}</span>
            <span className="muted small" style={{ display: 'block' }}>
              {c.clientName} · {stages.label(c.status)}
            </span>
          </span>
          <Button
            variant="ghost"
            size="icon"
            aria-label={`Move ${c.title} up`}
            disabled={index === 0 || save.isPending}
            onClick={() => move(index, -1)}
          >
            <ArrowUp />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label={`Move ${c.title} down`}
            disabled={index === open.length - 1 || save.isPending}
            onClick={() => move(index, 1)}
          >
            <ArrowDown />
          </Button>
        </div>
      ))}
    </Modal>
  )
}
