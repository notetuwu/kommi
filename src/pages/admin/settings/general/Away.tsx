import { TreePalm } from 'lucide-react'
import { useState } from 'react'
import { api } from '../../../../api'
import { queries } from '../../../../api/queries'
import { useSave } from '../../../../api/save'
import { formatDate } from '../../../../lib'
import { useSite } from '../../../../site'
import { ask, Button } from '../../../../ui'
import { AwayEditor } from './AwayEditor'

/** Time off: planning it, and ending it early. */
export function AwayCard() {
  const { away } = useSite().site
  const [planning, setPlanning] = useState(false)
  const end = useSave({ save: api.endAway, refreshes: [queries.site()], done: 'Time off ended' })

  return (
    <div className="card pad">
      <div className="card-head">
        <h3>
          <TreePalm /> Time off
        </h3>
        {away ? (
          <Button
            variant="secondary"
            size="sm"
            loading={end.isPending}
            onClick={async () => {
              if (await ask('End your time off? Due dates that were moved stay where they are.', 'End time off'))
                end.mutate()
            }}
          >
            End it
          </Button>
        ) : (
          <Button variant="secondary" size="sm" onClick={() => setPlanning(true)}>
            Plan time off
          </Button>
        )}
      </div>
      {away ? (
        <>
          <p>
            <strong>
              {formatDate(away.from)} to {formatDate(away.to)}
            </strong>
            <span className="muted"> · {away.requests ? 'requests stay open' : 'no requests during it'}</span>
          </p>
          {away.message && <p className="muted small prewrap">{away.message}</p>}
        </>
      ) : (
        <p className="muted small">
          Tell visitors when you are away, close requests for that time, and move due dates back. It ends by itself.
        </p>
      )}
      {planning && <AwayEditor onClose={() => setPlanning(false)} />}
    </div>
  )
}
