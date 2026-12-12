import { Minus, Plus, X } from 'lucide-react'
import { useState } from 'react'
import type { PointsChange } from '../../../../shared/types'
import { api } from '../../../api'
import { queries } from '../../../api/queries'
import { useSave } from '../../../api/save'
import { formatDate } from '../../../lib'
import { Button } from '../../../ui'

/** How many of the changes are listed; older ones still count. */
const SHOWN = 5

const pointsText = (points: number) => `${Math.abs(points)} point${Math.abs(points) === 1 ? '' : 's'}`

/**
 * Points added to or taken off the client's card by hand: a welcome bonus, commissions from before the
 * site, a correction. They belong to the client's email address and this commission's card, like the points
 * they earned.
 */
export function LoyaltyPoints({ id, version, changes }: { id: number; version: string; changes: PointsChange[] }) {
  const [amount, setAmount] = useState(1)
  const [note, setNote] = useState('')
  const card = queries.commissionLoyalty(id, version)

  const change = useSave({
    save: (points: number) => api.changePoints(id, points, note.trim()),
    stores: card,
    done: (_answer, points) => `${pointsText(points)} ${points > 0 ? 'added' : 'taken off'}`,
    onSaved: () => setNote(''),
  })

  const remove = useSave({
    save: (changeId: number) => api.removePointsChange(id, changeId),
    stores: card,
    done: 'Change undone',
  })

  return (
    <div className="stack tight">
      <span className="label">Change points by hand</span>
      <div className="row wrap" style={{ gap: 8 }}>
        <div className="row" style={{ gap: 4 }}>
          <Button
            variant="secondary"
            size="icon"
            aria-label={`Take off ${pointsText(amount)}`}
            disabled={change.isPending}
            onClick={() => change.mutate(-amount)}
          >
            <Minus />
          </Button>
          <input
            className="input"
            type="number"
            inputMode="numeric"
            min={1}
            max={100}
            value={amount}
            aria-label="How many points"
            style={{ width: 70, textAlign: 'center' }}
            onChange={(e) => setAmount(Math.min(100, Math.max(1, Math.round(Number(e.target.value)) || 1)))}
          />
          <Button
            variant="secondary"
            size="icon"
            aria-label={`Add ${pointsText(amount)}`}
            disabled={change.isPending}
            onClick={() => change.mutate(amount)}
          >
            <Plus />
          </Button>
        </div>
        <input
          className="input grow"
          value={note}
          maxLength={80}
          placeholder="A note the client sees, optional"
          aria-label="Note for the client"
          onChange={(e) => setNote(e.target.value)}
        />
      </div>

      {changes
        .slice(-SHOWN)
        .reverse()
        .map((one) => (
          <div key={one.id} className="line-item small">
            <strong style={{ width: 36 }}>{one.points > 0 ? `+${one.points}` : one.points}</strong>
            <span className="grow">
              {one.note || <span className="muted">No note</span>}
              <span className="muted" style={{ display: 'block' }}>
                {formatDate(one.createdAt)}
              </span>
            </span>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Undo this change"
              disabled={remove.isPending}
              onClick={() => remove.mutate(one.id)}
            >
              <X />
            </Button>
          </div>
        ))}
    </div>
  )
}
