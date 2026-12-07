import { type DragEvent, useState } from 'react'
import { Link } from 'react-router'
import {
  type Commission,
  pipelineOf,
  processById,
  type Status,
  stageLabel,
  WORK_STAGES,
} from '../../../../shared/types'
import { money } from '../../../lib'
import { useProcesses } from '../../../stages/stages'
import { Checkbox, DueTag, PayBar, StatusBadge, showToast } from '../../../ui'
import type { Select } from './filters'

const COMPLETED_ON_BOARD = 6
const ORDER: Status[] = ['queued', ...WORK_STAGES, 'completed']

interface Props {
  searched: Commission[]
  currency: string
  setStatus: (id: number, status: Status) => Promise<void>
  /** The commissions ticked for doing something with several at once. */
  selected: Set<number>
  select: Select
  /** Opens the list of every completed commission. */
  onMore: () => void
}

/** One column per stage; cards are dragged from one to the next. */
export function Board({ searched, currency, setStatus, selected, select, onMore }: Props) {
  const [dragId, setDragId] = useState<number | null>(null)
  const [overColumn, setOverColumn] = useState<Status | null>(null)
  const processes = useProcesses()
  const stepsOf = (c: Commission) => processById(processes, c.process).steps
  // A column for every stage some process uses. One switched off keeps its column while a commission is in it.
  const columns = ORDER.filter(
    (status) =>
      processes.some((process) => pipelineOf(process.steps).includes(status)) ||
      searched.some((c) => c.status === status),
  )

  /** A column is headed with every name its stage has, as different kinds of work call it differently. */
  const namesOf = (status: Status) => [
    ...new Set(
      processes
        .filter((process) => pipelineOf(process.steps).includes(status))
        .map((process) => stageLabel(status, process.steps)),
    ),
  ]

  const onDrop = (e: DragEvent, status: Status) => {
    e.preventDefault()
    setOverColumn(null)
    const id = Number(e.dataTransfer.getData('text/plain'))
    const commission = searched.find((c) => c.id === id)
    if (!commission || commission.status === status) return

    if (!pipelineOf(stepsOf(commission)).includes(status))
      return showToast(`"${commission.typeName}" does not go through this stage.`, 'error')

    void setStatus(id, status)
  }

  return (
    <div className="board">
      {columns.map((status) => {
        const names = namesOf(status)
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
            aria-label={names.join(' / ') || stageLabel(status, processes[0].steps)}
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
              <StatusBadge status={status} label={names.join(' / ')} />
              <span className="muted small tnum">{cards.length + hidden}</span>
            </div>
            {cards.map((c) => (
              <div key={c.id} className={`ccard-slot ${selected.has(c.id) ? 'picked' : ''}`}>
                <Link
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
                    {names.length > 1 && <span className="chip">{stageLabel(status, stepsOf(c))}</span>}
                  </div>
                  {c.price !== null && <PayBar paid={c.paid} price={c.price} />}
                  <div className="meta">
                    <span className="tnum">
                      {c.price === null ? 'No price yet' : `${money(c.paid, currency)} of ${money(c.price, currency)}`}
                    </span>
                    <DueTag date={c.dueDate} done={status === 'completed'} />
                  </div>
                </Link>
                <span className="ccard-pick">
                  <Checkbox
                    checked={selected.has(c.id)}
                    onChange={(e) => select([c.id], e.target.checked)}
                    aria-label={`Select ${c.title}`}
                  />
                </span>
              </div>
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
