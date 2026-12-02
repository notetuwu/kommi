import { ArrowLeft } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { STATUS_LABEL, type CommissionDetail, type Status } from '../../../shared/types'
import { api } from '../../api'
import { formatDate, timeAgo } from '../../lib'
import { useLive } from '../../live'
import { useSite } from '../../site'
import { Loader, PayBadge, StatusBadge, useToast } from '../../ui'
import { ClientCard } from './detail/ClientCard'
import { DetailsForm } from './detail/DetailsForm'
import { FinishedFiles } from './detail/FinishedFiles'
import { Payments } from './detail/Payments'
import { References } from './detail/References'
import type { Run } from './detail/shared'
import { AgreedCard, BlockCard, DeleteCard, TrackingLink } from './detail/SideCards'
import { StatusCard } from './detail/StatusCard'
import { Updates } from './detail/Updates'

/** One commission, with everything the artist does to it. */
export default function Detail() {
  const id = Number(useParams().id)
  const navigate = useNavigate()
  const toast = useToast()
  const { site, reload: reloadSite } = useSite()
  const { currency } = site.settings
  const [data, setData] = useState<CommissionDetail | null>(null)

  const apply = useCallback((next: CommissionDetail) => setData(next), [])

  useEffect(() => {
    api
      .commission(id)
      .then(apply)
      .catch((err: Error) => {
        toast(err.message, 'error')
        navigate('/admin/commissions', { replace: true })
      })
  }, [id, apply, navigate, toast])

  // A client's message, approval or payment shows up by itself while this page is open.
  useLive(
    () => api.commissionPulse(id),
    () => void api.commission(id).then(apply, () => {}),
    data?.id === id,
  )

  if (!data || data.id !== id) return <Loader />

  const stopped = data.status === 'declined' || data.status === 'cancelled'

  const run: Run = async (action, done) => {
    try {
      apply(await action())
      if (done) toast(done)
      return true
    } catch (err) {
      toast((err as Error).message, 'error')
      return false
    }
  }

  const setStatus = async (status: Status) => {
    if (status === data.status) return
    if (await run(() => api.updateCommission(id, { status }), `Status: ${STATUS_LABEL[status]}`)) void reloadSite()
  }

  const remove = async () => {
    if (!window.confirm('Delete this commission and its payment history for good? This cannot be undone.')) return
    try {
      await api.deleteCommission(id)
      toast('Commission deleted')
      void reloadSite()
      navigate('/admin/commissions', { replace: true })
    } catch (err) {
      toast((err as Error).message, 'error')
    }
  }

  return (
    <>
      <Link to="/admin/commissions" className="back-link">
        <ArrowLeft /> All commissions
      </Link>

      <div className="detail-head">
        <div className="grow">
          <div className="row wrap" style={{ marginBottom: 8 }}>
            <StatusBadge status={data.status} />
            <PayBadge commission={data} />
          </div>
          <h1 className="admin-title">{data.title}</h1>
          <p className="muted small" style={{ marginTop: 4 }}>
            {data.clientName} · created {formatDate(data.createdAt)} · updated {timeAgo(data.updatedAt)}
          </p>
        </div>
      </div>

      <StatusCard data={data} setStatus={setStatus} />

      <div className="detail-grid">
        <div className="stack">
          <DetailsForm
            key={data.id}
            data={data}
            onSaved={(next) => {
              apply(next)
              void reloadSite()
            }}
          />
          <Updates data={data} run={run} />
        </div>

        <div className="stack">
          <AgreedCard data={data} currency={currency} />
          <References data={data} run={run} />
          <FinishedFiles data={data} run={run} apply={apply} />
          <Payments data={data} currency={currency} run={run} />
          <TrackingLink data={data} />
          <ClientCard data={data} run={run} />
          {data.canBlock && (data.senderBlocked || data.status === 'requested' || stopped) && <BlockCard data={data} run={run} />}
          <DeleteCard onDelete={() => void remove()} />
        </div>
      </div>
    </>
  )
}
