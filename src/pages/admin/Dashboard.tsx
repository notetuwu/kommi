import { Plus } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { STATUS_LABEL, type AdminOverview, type Status } from '../../../shared/types'
import { api } from '../../api'
import { useSite } from '../../site'
import { Button, Loader, useToast } from '../../ui'
import { Board } from './dashboard/Board'
import { BulkBar } from './dashboard/BulkBar'
import { FILTERS, initialView, type Filter, type Select, type View } from './dashboard/filters'
import { ListTable } from './dashboard/ListTable'
import { NewCommission } from './dashboard/NewCommission'
import { Requests } from './dashboard/Requests'
import { Toolbar } from './dashboard/Toolbar'

/** Every commission, as a board or a list. */
export default function Dashboard() {
  const { site, reload: reloadSite } = useSite()
  const { currency } = site.settings
  const toast = useToast()

  const [data, setData] = useState<AdminOverview | null>(null)
  const [view, setView] = useState<View>(initialView)
  const [filter, setFilter] = useState<Filter>('active')
  const [query, setQuery] = useState('')
  const [creating, setCreating] = useState(false)
  /** Ticked commissions, for deleting several at once after a wave of spam. */
  const [selected, setSelected] = useState<Set<number>>(new Set())
  const [deleting, setDeleting] = useState(false)

  const load = useCallback(async () => {
    try {
      setData(await api.overview())
    } catch (err) {
      toast((err as Error).message, 'error')
    }
  }, [toast])

  useEffect(() => {
    void load()
  }, [load])

  const changeView = (next: View) => {
    setView(next)
    localStorage.setItem('commission-view', next)
  }

  const setStatus = async (id: number, status: Status) => {
    if (!data) return
    const before = data
    setData({ ...data, commissions: data.commissions.map((c) => (c.id === id ? { ...c, status } : c)) })
    try {
      await api.updateCommission(id, { status })
      toast(`Moved to ${STATUS_LABEL[status]}`)
      void reloadSite()
    } catch (err) {
      setData(before)
      toast((err as Error).message, 'error')
    }
  }

  const select: Select = (ids, on) =>
    setSelected((current) => {
      const next = new Set(current)
      for (const id of ids) on ? next.add(id) : next.delete(id)
      return next
    })

  const deleteSelected = async (block: boolean) => {
    const chosen = (data?.commissions ?? []).filter((c) => selected.has(c.id))
    if (!chosen.length) return
    const paid = chosen.filter((c) => c.paid > 0).length
    const what = chosen.length === 1 ? 'this commission' : `these ${chosen.length} commissions`
    const question =
      `Delete ${what} for good${block ? ' and block their senders' : ''}? This cannot be undone.` +
      (paid ? `\n\nCareful: ${paid} of them ${paid === 1 ? 'has' : 'have'} payments recorded, which will be deleted too.` : '')
    if (!window.confirm(question)) return
    setDeleting(true)
    try {
      const { deleted } = await api.deleteCommissions(chosen.map((c) => c.id), block)
      toast(`${deleted} deleted${block ? ', senders blocked' : ''}`)
      setSelected(new Set())
      await load()
      void reloadSite()
    } catch (err) {
      toast((err as Error).message, 'error')
    } finally {
      setDeleting(false)
    }
  }

  const commissions = data?.commissions ?? []
  const needle = query.trim().toLowerCase()
  const searched = useMemo(
    () => (needle ? commissions.filter((c) => [c.title, c.clientName, c.clientContact, c.typeName].some((v) => v.toLowerCase().includes(needle))) : commissions),
    [commissions, needle],
  )

  if (!data) return <Loader />

  const requests = commissions.filter((c) => c.status === 'requested')
  const listed = searched.filter(FILTERS.find((f) => f.key === filter)!.match)

  return (
    <>
      <div className="row between wrap" style={{ marginBottom: 22 }}>
        <h1 className="admin-title">Commissions</h1>
        <Button onClick={() => setCreating(true)}>
          <Plus />
          New commission
        </Button>
      </div>

      {requests.length > 0 && <Requests requests={requests} selected={selected} select={select} setStatus={setStatus} />}

      <Toolbar query={query} setQuery={setQuery} view={view} changeView={changeView} filter={filter} setFilter={setFilter} searched={searched} />

      {view === 'board' ? (
        <Board
          searched={searched}
          currency={currency}
          setStatus={setStatus}
          onMore={() => {
            setFilter('completed')
            changeView('list')
          }}
        />
      ) : (
        <ListTable listed={listed} needle={needle} selected={selected} select={select} currency={currency} />
      )}

      {selected.size > 0 && <BulkBar count={selected.size} deleting={deleting} onClear={() => setSelected(new Set())} onDelete={(block) => void deleteSelected(block)} />}

      {creating && <NewCommission onClose={() => setCreating(false)} />}
    </>
  )
}
