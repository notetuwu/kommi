import { useQuery } from '@tanstack/react-query'
import { Gift, Stamp, Undo2 } from 'lucide-react'
import type { CommissionDetail } from '../../../../shared/types'
import { api } from '../../../api'
import { queries } from '../../../api/queries'
import { useSave } from '../../../api/save'
import { money } from '../../../lib'
import { LoyaltyView } from '../../../loyalty/LoyaltyView'
import { rewardLabel } from '../../../loyalty/rewards'
import { useSite } from '../../../site'
import { Button } from '../../../ui'
import { LoyaltyCardChoice } from './LoyaltyCardChoice'
import { LoyaltyPoints } from './LoyaltyPoints'

/** The client's loyalty card of this commission: how far they are, and the rewards to use on this commission. */
export function LoyaltyCard({ data }: { data: CommissionDetail }) {
  const { currency } = useSite().site.settings
  const card = queries.commissionLoyalty(data.id, data.updatedAt)
  const { data: loyalty } = useQuery(card)
  // A discount changes the price, so the commission is loaded again after either.
  const after = { stores: card, refreshes: [queries.commission(data.id)] }
  const use = useSave({
    ...after,
    save: ({ round, at }: { round: number; at: number }) => api.applyReward(data.id, round, at),
    done: 'Reward used on this commission',
  })

  const undo = useSave({
    ...after,
    save: (usedId: number) => api.undoReward(data.id, usedId),
    done: (answer) => answer?.notice ?? 'Reward taken back',
  })

  if (!loyalty) return null
  const { progress, usedHere } = loyalty
  const first = data.clientName.split(' ')[0]
  const on = loyalty.cards.some((card) => card.id === loyalty.card && card.on)
  const head = (
    <>
      <div className="card-head" style={{ marginBottom: 0 }}>
        <h3>
          <Stamp /> {progress.look.name}
        </h3>
      </div>
      <LoyaltyCardChoice id={data.id} version={data.updatedAt} loyalty={loyalty} />
    </>
  )

  if (!on)
    return (
      <div className="card pad stack">
        {head}
        <p className="muted small">
          This card is switched off, so {first} does not see it. Switch it on under Settings, Loyalty card, or put this
          commission on another card.
        </p>
      </div>
    )

  return (
    <div className="card pad stack">
      {head}
      <LoyaltyView progress={progress} showReady={false} compact />

      {progress.ready.map((reward) => (
        <div key={`${reward.round}:${reward.at}`} className="line-item">
          <Gift style={{ width: 18, height: 18, flex: 'none', color: 'var(--accent-ink)' }} />
          <span className="grow small">
            <strong>{rewardLabel(reward, currency)}</strong>
            <span className="muted" style={{ display: 'block' }}>
              {first} collected it{progress.round > 1 && ` on card ${reward.round}`}
            </span>
          </span>
          <Button
            variant="secondary"
            size="sm"
            loading={use.isPending && use.variables?.at === reward.at && use.variables.round === reward.round}
            onClick={() => use.mutate({ round: reward.round, at: reward.at })}
          >
            Use here
          </Button>
        </div>
      ))}

      {usedHere.map((used) => (
        <div key={used.id} className="line-item">
          <Gift style={{ width: 18, height: 18, flex: 'none', color: 'var(--muted)' }} />
          <span className="grow small">
            <strong>{rewardLabel(used, currency)}</strong>
            <span className="muted" style={{ display: 'block' }}>
              Used here{used.discount > 0 && `: ${money(used.discount, currency)} taken off the price`}
            </span>
          </span>
          <Button variant="ghost" size="sm" loading={undo.isPending} onClick={() => undo.mutate(used.id)}>
            {!undo.isPending && <Undo2 />}
            Take back
          </Button>
        </div>
      ))}

      <LoyaltyPoints id={data.id} version={data.updatedAt} changes={loyalty.changes} />
    </div>
  )
}
