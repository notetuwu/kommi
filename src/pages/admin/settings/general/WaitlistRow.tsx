import { FastForward, Trash2 } from 'lucide-react'
import { FLAGS, type WaitlistEntry } from '../../../../../shared/types'
import { api } from '../../../../api'
import { queries } from '../../../../api/queries'
import { useSave } from '../../../../api/save'
import { formatDate, formatDateTime } from '../../../../lib'
import { Button } from '../../../../ui'

/** One place on the waitlist: who waits for what, how far they are, and whether anything looks off. */
export function WaitlistRow({ entry }: { entry: WaitlistEntry }) {
  const remove = useSave({ save: api.removeFromWaitlist, stores: queries.waitlist() })
  const pass = useSave({
    save: api.passWaitlistTurn,
    stores: queries.waitlist(),
    done: 'Passed on to the next in line',
  })

  return (
    <div className="line-item">
      <div className="grow">
        <strong className="clamp1" style={{ fontWeight: 600 }}>
          {entry.email}
        </strong>
        <div className="muted small">
          {entry.typeId ? `Waits for ${entry.typeName || 'a removed type'}` : 'Any type'} · joined{' '}
          {formatDate(entry.createdAt)}
          {entry.notifiedAt && !entry.turnUntil && ` · last emailed ${formatDate(entry.notifiedAt)}`}
        </div>

        <div className="row wrap" style={{ gap: 6, marginTop: 4 }}>
          {entry.turnUntil && <span className="chip">Slot held until {formatDateTime(entry.turnUntil)}</span>}
          {!entry.confirmed && (
            <span className="chip" title="They have not opened the link in their inbox yet, so they are not in line.">
              Not confirmed yet
            </span>
          )}
          {entry.flags.map((flag) => (
            <span key={flag} className="chip warn">
              {FLAGS[flag]}
            </span>
          ))}
        </div>
      </div>

      {entry.turnUntil && (
        <Button
          variant="ghost"
          size="sm"
          title="Ends their held slot now and gives it to the next person in line"
          loading={pass.isPending}
          onClick={() => pass.mutate(entry.id)}
        >
          {!pass.isPending && <FastForward />} Pass it on
        </Button>
      )}
      <Button variant="ghost" size="icon" aria-label={`Remove ${entry.email}`} onClick={() => remove.mutate(entry.id)}>
        <Trash2 />
      </Button>
    </div>
  )
}
