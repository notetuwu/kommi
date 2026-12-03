import { useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft } from 'lucide-react'
import { Link, Navigate, useNavigate, useParams } from 'react-router'
import { STATUS_LABEL, type Status } from '../../../shared/types'
import { api } from '../../api'
import { queries } from '../../api/queries'
import { useSave, useSaveCommission } from '../../api/save'
import { formatDate, timeAgo } from '../../lib'
import { useLive } from '../../live'
import { useSite } from '../../site'
import { Loader, PayBadge, StatusBadge } from '../../ui'
import { ClientCard } from './detail/ClientCard'
import { DetailsForm } from './detail/DetailsForm'
import { ExtrasCard } from './detail/ExtrasCard'
import { FinishedFiles } from './detail/FinishedFiles'
import { LicenceCard } from './detail/LicenceCard'
import { Payments } from './detail/Payments'
import { References } from './detail/References'
import { AgreedCard, BlockCard, DeleteCard, TrackingLink } from './detail/SideCards'
import { StatusCard } from './detail/StatusCard'
import { Updates } from './detail/Updates'
import { WorkCard } from './detail/WorkCard'

/** One commission, with everything the artist does to it. */
export default function Detail() {
  const id = Number(useParams().id)
  const navigate = useNavigate()
  const { site } = useSite()
  const { currency } = site.settings
  const cache = useQueryClient()
  const { data, error } = useQuery(queries.commission(id))
  const { queryKey } = queries.commission(id)
  const move = useSaveCommission(id, {
    save: (status: Status) => api.updateCommission(id, { status }),
    refreshes: [queries.site()],
    done: (_data, status) => `Status: ${STATUS_LABEL[status]}`,
  })
  const remove = useSave({
    save: () => api.deleteCommission(id),
    refreshes: [queries.site()],
    done: 'Commission deleted',
    onSaved: () => {
      // So the list does not show it for a moment before it is loaded again.
      cache.removeQueries(queries.overview())
      navigate('/admin/commissions', { replace: true })
    },
  })

  // A client's message, approval or payment shows up by itself while this page is open.
  useLive(queries.commissionPulse(id), queryKey, !!data)

  if (!data) return error ? <Navigate to="/admin/commissions" replace /> : <Loader />

  const stopped = data.status === 'declined' || data.status === 'cancelled'

  const setStatus = (status: Status) => {
    if (status !== data.status) move.mutate(status)
  }

  const askDelete = () => {
    if (window.confirm('Delete this commission and its payment history for good? This cannot be undone.'))
      remove.mutate()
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
          <DetailsForm key={data.id} data={data} />
          <Updates data={data} />
        </div>

        <div className="stack">
          <WorkCard data={data} currency={currency} />
          <ExtrasCard data={data} currency={currency} />
          <AgreedCard data={data} />
          <References data={data} />
          <FinishedFiles data={data} />
          <Payments data={data} currency={currency} />
          <LicenceCard data={data} />
          <TrackingLink data={data} />
          <ClientCard data={data} />
          {data.canBlock && (data.senderBlocked || data.status === 'requested' || stopped) && <BlockCard data={data} />}
          <DeleteCard onDelete={askDelete} />
        </div>
      </div>
    </>
  )
}
