import { UserRound } from 'lucide-react'
import type { CommissionDetail } from '../../../../shared/types'
import { api } from '../../../api'
import { useSaveCommission } from '../../../api/save'
import { ask, Button, CopyButton } from '../../../ui'

/** Groups this commission with the client's others behind one private page. */
export function ClientCard({ data }: { data: CommissionDetail }) {
  const link = useSaveCommission(data.id, {
    /** Without a client, a new page is made. */
    save: (clientId: number | undefined) => api.linkClient(data.id, clientId),
    done: (_data, clientId) => (clientId ? 'Added to client page' : 'Client page created'),
  })

  const unlink = useSaveCommission(data.id, {
    save: () => api.unlinkClient(data.id),
    done: 'Removed from client page',
  })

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
            onClick={async () => {
              if (await ask('Take this commission off the client page?', 'Take it off')) unlink.mutate()
            }}
          >
            Remove
          </Button>
        )}
      </div>
      {data.client && (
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
      )}
      {!data.client && data.returningClient && (
        <div className="stack tight">
          <p className="small">
            The contact matches <strong>{data.returningClient.name}</strong>, who has {data.returningClient.count}{' '}
            {data.returningClient.count === 1 ? 'commission' : 'commissions'} on a client page.
          </p>
          <p className="muted small">
            Only add this one if you are sure it is the same person - contact details on a request are not verified.
          </p>
          <div className="row">
            <Button size="sm" onClick={() => link.mutate(data.returningClient?.id)}>
              Add to their page
            </Button>
            <Button variant="ghost" size="sm" onClick={() => link.mutate(undefined)}>
              Separate page
            </Button>
          </div>
        </div>
      )}
      {!data.client && !data.returningClient && (
        <div className="row between wrap">
          <p className="muted small" style={{ maxWidth: '26rem' }}>
            Give {first} one private link that lists all their commissions with you.
          </p>
          <Button variant="secondary" size="sm" onClick={() => link.mutate(undefined)}>
            Create
          </Button>
        </div>
      )}
    </div>
  )
}
