import type { LoyaltyOnCommission } from '../../../../shared/types'
import { api } from '../../../api'
import { queries } from '../../../api/queries'
import { useSave } from '../../../api/save'
import { Dropdown } from '../../../ui'

interface Props {
  id: number
  version: string
  loyalty: LoyaltyOnCommission
}

/**
 * Which of the artist's cards this commission is on, such as a business or an independent card. Shown only
 * when there is more than one. The commission's points move with it, since they are counted, not stored.
 */
export function LoyaltyCardChoice({ id, version, loyalty }: Props) {
  const move = useSave({
    save: (cardId: number) => api.setCommissionCard(id, cardId),
    stores: queries.commissionLoyalty(id, version),
    refreshes: [queries.commission(id)],
    done: (answer) => `Now on ${answer?.progress.look.name ?? 'the other card'}`,
  })

  if (loyalty.cards.length < 2) return null
  const options = loyalty.cards.map((card) => ({ value: card.id, name: card.on ? card.name : `${card.name} (off)` }))

  return (
    <div className="stack tight">
      <span className="label">Card for this commission</span>
      <Dropdown
        label="Card for this commission"
        variant="field"
        value={loyalty.card}
        options={options}
        onPick={(card) => card !== loyalty.card && move.mutate(card)}
      />
    </div>
  )
}
