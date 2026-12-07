import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Plus } from 'lucide-react'
import { useMemo, useState } from 'react'
import { type AdminOverview, processById, type Status, stageLabel } from '../../../shared/types'
import { api } from '../../api'
import { queries } from '../../api/queries'
import { useSave } from '../../api/save'
import { useSite } from '../../site'
import { ask, Button, Loader } from '../../ui'
import { Board } from './dashboard/Board'
import { BulkBar } from './dashboard/BulkBar'
import { FILTERS, type Filter, initialView, type Select, useRoomForBoard, type View } from './dashboard/filters'
import { ListTable } from './dashboard/ListTable'
import { NewCommission } from './dashboard/NewCommission'
import { Requests } from './dashboard/Requests'
import { Toolbar } from './dashboard/Toolbar'

/** Every commission, as a board or a list. */
export default function Dashboard() {
  const { site } = useSite()
  const { currency } = site.settings

  const cache = useQueryClient()
  const { data } = useQuery(queries.overview())
  const { queryKey } = queries.overview()
  const [chosenView, setView] = useState<View>(initialView)
  const roomForBoard = useRoomForBoard()
  const view = roomForBoard ? chosenView : 'list'
  const [filter, setFilter] = useState<Filter>('active')
  const [query, setQuery] = useState('')
  const [creating, setCreating] = useState(false)
  /** Ticked commissions, for deleting several at once after a wave of spam. */
  const [selected, setSelected] = useState<Set<number>>(new Set())

  const changeView = (next: View) => {
    setView(next)
    localStorage.setItem('commission-view', next)
  }

  const move = useSave({
    save: ({ id, status }: { id: number; status: Status; before: AdminOverview }) =>
      api.updateCommission(id, { status }),
    refreshes: [queries.site()],
    done: (answer, { status }) =>
      `Moved to ${stageLabel(status, processById(site.settings.processes, answer.process).steps)}`,
    onFailed: (_error, { before }) => cache.setQueryData(queryKey, before),
  })

  const setStatus = async (id: number, status: Status) => {
    if (!data) return
    // Moved on screen straight away; put back if the server says no.
    await cache.cancelQueries({ queryKey })
    cache.setQueryData(queryKey, {
      ...data,
      commissions: data.commissions.map((c) => (c.id === id ? { ...c, status } : c)),
    })

    move.mutate({ id, status, before: data })
  }

  const select: Select = (ids, on) =>
    setSelected((current) => {
      const next = new Set(current)
      for (const id of ids) on ? next.add(id) : next.delete(id)

      return next
    })

  const removeMany = useSave({
    save: ({ ids, block }: { ids: number[]; block: boolean }) => api.deleteCommissions(ids, block),
    refreshes: [queries.overview(), queries.site()],
    done: ({ deleted }, { block }) => `${deleted} deleted${block ? ', senders blocked' : ''}`,
    onSaved: () => setSelected(new Set()),
  })

  const deleteSelected = async (block: boolean) => {
    const chosen = (data?.commissions ?? []).filter((c) => selected.has(c.id))
    if (!chosen.length) return
    const paid = chosen.filter((c) => c.paid > 0).length
    const what = chosen.length === 1 ? 'this commission' : `these ${chosen.length} commissions`
    const question =
      `Delete ${what} for good${block ? ' and block their senders' : ''}? This cannot be undone.` +
      (paid
        ? `\n\nCareful: ${paid} of them ${paid === 1 ? 'has' : 'have'} payments recorded, which will be deleted too.`
        : '')

    if (await ask(question)) removeMany.mutate({ ids: chosen.map((c) => c.id), block })
  }

  const commissions = data?.commissions ?? []
  const needle = query.trim().toLowerCase()
  const searched = useMemo(
    () =>
      needle
        ? commissions.filter((c) =>
            [c.title, c.clientName, c.clientContact, c.typeName].some((v) => v.toLowerCase().includes(needle)),
          )
        : commissions,
    [commissions, needle],
  )

  if (!data) return <Loader />

  const requests = commissions.filter((c) => c.status === 'requested')
  const listed = searched.filter((FILTERS.find((f) => f.key === filter) ?? FILTERS[0]).match)

  return (
    <>
      <div className="row between wrap" style={{ marginBottom: 22 }}>
        <h1 className="admin-title">Commissions</h1>
        <Button onClick={() => setCreating(true)}>
          <Plus />
          New commission
        </Button>
      </div>

      {requests.length > 0 && (
        <Requests requests={requests} selected={selected} select={select} setStatus={setStatus} />
      )}

      <Toolbar
        query={query}
        setQuery={setQuery}
        view={view}
        changeView={roomForBoard ? changeView : undefined}
        filter={filter}
        setFilter={setFilter}
        searched={searched}
      />

      {view === 'board' ? (
        <Board
          searched={searched}
          currency={currency}
          setStatus={setStatus}
          selected={selected}
          select={select}
          onMore={() => {
            setFilter('completed')
            changeView('list')
          }}
        />
      ) : (
        <ListTable listed={listed} needle={needle} selected={selected} select={select} currency={currency} />
      )}

      {selected.size > 0 && (
        <BulkBar
          count={selected.size}
          deleting={removeMany.isPending}
          onClear={() => setSelected(new Set())}
          onDelete={(block) => deleteSelected(block)}
        />
      )}

      {creating && <NewCommission onClose={() => setCreating(false)} />}
    </>
  )
}
