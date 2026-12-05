import { type DragEvent, useState } from 'react'
import { Link } from 'react-router'
import type { Commission, Status } from '../../../../shared/types'
import { money } from '../../../lib'
import { useStages } from '../../../stages'
import { DueTag, PayBar, StatusBadge } from '../../../ui'

const COMPLETED_ON_BOARD = 6
const ORDER: Status[] = ['queued', 'sketch', 'in_progress', 'finishing', 'completed']

interface Props {
  searched: Commission[]
  currency: string
  setStatus: (id: number, status: Status) => Promise<void>
  /** Opens the list of every completed commission. */
  onMore: () => void
}

/** One column per stage; cards are dragged from one to the next. */
export function Board({ searched, currency, setStatus, onMore }: Props) {
  const [dragId, setDragId] = useState<number | null>(null)
  const [overColumn, setOverColumn] = useState<Status | null>(null)
  const stages = useStages()
  // A stage that is switched off keeps its column while a commission is still in it.
  const used = stages.pipeline()
  const columns = ORDER.filter((status) => used.includes(status) || searched.some((c) => c.status === status))

  const onDrop = (e: DragEvent, status: Status) => {
    e.preventDefault()
    setOverColumn(null)
    const id = Number(e.dataTransfer.getData('text/plain'))
    const commission = searched.find((c) => c.id === id)
    if (commission && commission.status !== status) void setStatus(id, status)
  }

  return (
    <div className="board">
      {columns.map((status) => {
        let cards = searched.filter((c) => c.status === status)
        let hidden = 0
        if (status === 'completed') {
          cards = [...cards].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
          hidden = Math.max(0, cards.length - COMPLETED_ON_BOARD)
          cards = cards.slice(0, COMPLETED_ON_BOARD)
        } else {
          cards = [...cards].reverse() // oldest first: the next one to work on sits on top
        }
        return (
          <section
            key={status}
            aria-label={stages.label(status)}
            className={`col ${overColumn === status ? 'over' : ''}`}
            onDragOver={(e) => {
              e.preventDefault()
              setOverColumn(status)
            }}
            onDragLeave={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node)) setOverColumn(null)
            }}
            onDrop={(e) => onDrop(e, status)}
          >
            <div className="col-head">
              <StatusBadge status={status} />
              <span className="muted small tnum">{cards.length + hidden}</span>
            </div>
            {cards.map((c) => (
              <Link
                key={c.id}
                to={`/admin/c/${c.id}`}
                className={`ccard ${dragId === c.id ? 'dragging' : ''}`}
                draggable
                onDragStart={(e) => {
                  e.dataTransfer.setData('text/plain', String(c.id))
                  e.dataTransfer.effectAllowed = 'move'
                  setDragId(c.id)
                }}
                onDragEnd={() => {
                  setDragId(null)
                  setOverColumn(null)
                }}
              >
                <div className="title">{c.title}</div>
                {c.clientUnread > 0 && (
                  <span className="badge p-partial" style={{ alignSelf: 'flex-start' }}>
                    New message
                  </span>
                )}
                <div className="meta">
                  <span className="clamp1">{c.clientName}</span>
                  {c.typeName && <span className="chip">{c.typeName}</span>}
                </div>
                {c.price !== null && <PayBar paid={c.paid} price={c.price} />}
                <div className="meta">
                  <span className="tnum">
                    {c.price === null ? 'No price yet' : `${money(c.paid, currency)} of ${money(c.price, currency)}`}
                  </span>
                  <DueTag date={c.dueDate} done={status === 'completed'} />
                </div>
              </Link>
            ))}
            {cards.length === 0 && <div className="col-empty">Nothing here</div>}
            {hidden > 0 && (
              <button type="button" className="btn ghost sm" onClick={onMore}>
                +{hidden} more
              </button>
            )}
          </section>
        )
      })}
    </div>
  )
}
