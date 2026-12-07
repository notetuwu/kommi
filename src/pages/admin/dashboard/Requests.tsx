import { Check, Inbox, TriangleAlert, X } from 'lucide-react'
import { Link } from 'react-router'
import { type Commission, FLAGS, type Status } from '../../../../shared/types'
import { timeAgo } from '../../../lib'
import { ask, Button, Checkbox } from '../../../ui'
import type { Select } from './filters'

interface Props {
  requests: Commission[]
  selected: Set<number>
  select: Select
  setStatus: (id: number, status: Status) => Promise<void>
}

/** New requests waiting for a yes or no. */
export function Requests({ requests, selected, select, setStatus }: Props) {
  return (
    <div className="requests card">
      <div className="requests-head">
        <Inbox />
        <span className="grow">
          {requests.length} new {requests.length === 1 ? 'request' : 'requests'}
        </span>
        <label className="row small muted" style={{ gap: 8, fontWeight: 500, cursor: 'pointer' }}>
          Select all
          <Checkbox
            checked={requests.every((c) => selected.has(c.id))}
            partial={requests.some((c) => selected.has(c.id)) && !requests.every((c) => selected.has(c.id))}
            onChange={(e) =>
              select(
                requests.map((c) => c.id),
                e.target.checked,
              )
            }
          />
        </label>
      </div>
      {requests.map((c) => (
        <div key={c.id} className="request-row">
          <Checkbox
            checked={selected.has(c.id)}
            onChange={(e) => select([c.id], e.target.checked)}
            aria-label={`Select the request from ${c.clientName}`}
          />
          <span className="avatar">{c.clientName[0]?.toUpperCase()}</span>
          <Link to={`/admin/c/${c.id}`} className="grow">
            <div className="title clamp1">{c.title}</div>
            <div className="muted small clamp1">
              {c.clientName} · {c.typeName || 'Custom'} · {timeAgo(c.createdAt)}
            </div>
            {c.flags.length > 0 && (
              <div className="suspicious small">
                <TriangleAlert /> Looks suspicious: {c.flags.map((flag) => FLAGS[flag].toLowerCase()).join('; ')}
              </div>
            )}
          </Link>
          <Button variant="secondary" size="sm" onClick={() => void setStatus(c.id, 'queued')}>
            <Check />
            Accept
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={async () => {
              if (await ask(`Decline the request from ${c.clientName}?`)) void setStatus(c.id, 'declined')
            }}
          >
            <X />
            Decline
          </Button>
        </div>
      ))}
    </div>
  )
}
