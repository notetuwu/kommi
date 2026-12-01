import { Ban, RotateCcw } from 'lucide-react'
import { STATUS_LABEL, type CommissionDetail, type Status } from '../../../../shared/types'
import { Button, Stepper } from '../../../ui'

/** The row of steps for moving a commission along, or the way back for one that was stopped. */
export function StatusCard({ data, setStatus }: { data: CommissionDetail; setStatus: (status: Status) => Promise<void> }) {
  const stopped = data.status === 'declined' || data.status === 'cancelled'
  return (
    <div className="card pad status-card">
      {stopped ? (
        <div className="row between wrap">
          <span className="muted">This commission was {STATUS_LABEL[data.status].toLowerCase()}.</span>
          <Button variant="secondary" size="sm" onClick={() => void setStatus('queued')}>
            <RotateCcw />
            Reopen and add to queue
          </Button>
        </div>
      ) : (
        <>
          <Stepper status={data.status} onPick={(s) => void setStatus(s)} />
          <div className="row between wrap" style={{ marginTop: 18 }}>
            <span className="muted small">Click a step to update the status. The client sees it straight away.</span>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                const next: Status = data.status === 'requested' ? 'declined' : 'cancelled'
                if (window.confirm(`Mark this commission as ${STATUS_LABEL[next].toLowerCase()}?`)) void setStatus(next)
              }}
            >
              <Ban />
              {data.status === 'requested' ? 'Decline request' : 'Cancel commission'}
            </Button>
          </div>
        </>
      )}
    </div>
  )
}
