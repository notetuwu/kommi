import { Ban, RotateCcw } from 'lucide-react'
import type { CommissionDetail, Status } from '../../../../shared/types'
import { useStages } from '../../../stages/stages'
import { ask, Button, Stepper } from '../../../ui'

/** The row of steps for moving a commission along, or the way back for one that was stopped. */
export function StatusCard({ data, setStatus }: { data: CommissionDetail; setStatus: (status: Status) => void }) {
  const stopped = data.status === 'declined' || data.status === 'cancelled'
  const stages = useStages(data.process)

  return (
    <div className="card pad status-card">
      {stopped ? (
        <div className="row between wrap">
          <span className="muted">This commission was {stages.label(data.status).toLowerCase()}.</span>
          <Button variant="secondary" size="sm" onClick={() => setStatus('queued')}>
            <RotateCcw />
            Reopen and add to queue
          </Button>
        </div>
      ) : (
        <>
          <Stepper status={data.status} process={data.process} onPick={(s) => setStatus(s)} />
          <div className="row between wrap" style={{ marginTop: 18 }}>
            <span className="muted small">Click a step to update the status. The client sees it straight away.</span>
            <Button
              variant="ghost"
              size="sm"
              onClick={async () => {
                const next: Status = data.status === 'requested' ? 'declined' : 'cancelled'
                if (await ask(`Mark this commission as ${stages.label(next).toLowerCase()}?`)) setStatus(next)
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
