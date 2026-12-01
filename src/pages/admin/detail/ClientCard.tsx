import { UserRound } from 'lucide-react'
import type { CommissionDetail } from '../../../../shared/types'
import { api } from '../../../api'
import { Button, CopyButton } from '../../../ui'
import type { Run } from './shared'

/** Groups this commission with the client's others behind one private page. */
export function ClientCard({ data, run }: { data: CommissionDetail; run: Run }) {
  const first = data.clientName.split(' ')[0]
  const url = data.client ? `${window.location.origin}/client/${data.client.token}` : ''
  return (
    <div className="card pad">
      <div className="card-head">
        <h3>
          <UserRound /> Client page
        </h3>
        {data.client && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              if (window.confirm('Take this commission off the client page?')) void run(() => api.unlinkClient(data.id), 'Removed from client page')
            }}
          >
            Remove
          </Button>
        )}
      </div>
      {data.client ? (
        <>
          <div className="linkbox">
            <code>{url}</code>
            <CopyButton text={url} label="Copy" />
          </div>
          <p className="muted small" style={{ marginTop: 8 }}>
            One link for {first} that lists all {data.client.count} of their commissions on this page. Send it only to
            them.
          </p>
        </>
      ) : data.returningClient ? (
        <div className="stack tight">
          <p className="small">
            The contact matches <strong>{data.returningClient.name}</strong>, who has {data.returningClient.count}{' '}
            {data.returningClient.count === 1 ? 'commission' : 'commissions'} on a client page.
          </p>
          <p className="muted small">Only add this one if you are sure it is the same person - contact details on a request are not verified.</p>
          <div className="row">
            <Button size="sm" onClick={() => void run(() => api.linkClient(data.id, data.returningClient!.id), 'Added to client page')}>
              Add to their page
            </Button>
            <Button variant="ghost" size="sm" onClick={() => void run(() => api.linkClient(data.id), 'Client page created')}>
              Separate page
            </Button>
          </div>
        </div>
      ) : (
        <div className="row between wrap">
          <p className="muted small" style={{ maxWidth: '26rem' }}>
            Give {first} one private link that lists all their commissions with you.
          </p>
          <Button variant="secondary" size="sm" onClick={() => void run(() => api.linkClient(data.id), 'Client page created')}>
            Create
          </Button>
        </div>
      )}
    </div>
  )
}
