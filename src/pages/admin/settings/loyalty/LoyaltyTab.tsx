import { useQuery } from '@tanstack/react-query'
import { Save } from 'lucide-react'
import { useState } from 'react'
import type { Loyalty, LoyaltyCards } from '../../../../../shared/types'
import { api } from '../../../../api'
import { queries } from '../../../../api/queries'
import { useSave } from '../../../../api/save'
import { Button, Loader, useToast } from '../../../../ui'
import { CardLookCard } from './CardLook'
import { CardPicker } from './CardPicker'
import { EarningCard } from './Earning'
import { RewardsCard } from './Rewards'

/** Changes the card being edited. With `cardId`, only while that card is still the one being edited. */
export type ChangeLoyalty = (change: Partial<Loyalty>, cardId?: number) => void

/**
 * Settings -> Loyalty card: the artist's cards, and for the picked one how clients collect points on it,
 * what they get for them, and what it looks like.
 */
export function LoyaltyTab() {
  const { data } = useQuery(queries.loyalty())
  return data ? <LoyaltyForm all={data} /> : <Loader />
}

function LoyaltyForm({ all }: { all: LoyaltyCards }) {
  const toast = useToast()
  const [draft, setDraft] = useState(all.cards[0])
  const saved = all.cards.find((card) => card.id === draft.id) ?? draft
  const change: ChangeLoyalty = (part, cardId) =>
    setDraft((current) => (cardId === undefined || current.id === cardId ? { ...current, ...part } : current))

  const save = useSave({
    save: (card: Loyalty) => api.saveLoyalty(card.id, card),
    stores: queries.loyalty(),
    done: 'Loyalty card saved',
    onSaved: (answer, card) => setDraft(answer.cards.find((one) => one.id === card.id) ?? card),
  })

  const dirty = JSON.stringify(draft) !== JSON.stringify(saved)

  /**
   * Another card is picked only once the changes to this one are saved or undone. A card just added, or
   * the one left after deleting, is shown in any case.
   */
  const pick = (card: Loyalty, anyway = false) => {
    if (card.id === draft.id && !anyway) return
    if (dirty && !anyway) return toast('Save or undo the changes to this card first.', 'error')

    setDraft(card)
  }

  return (
    <>
      <CardPicker all={all} picked={saved} dirty={dirty} onPick={pick} />
      <EarningCard draft={draft} change={change} />
      <RewardsCard draft={draft} change={change} />
      <CardLookCard draft={draft} change={change} />

      {dirty && (
        <div className="card save-bar" role="status">
          <span className="grow">You have unsaved changes.</span>
          <Button variant="ghost" size="sm" onClick={() => setDraft(saved)} disabled={save.isPending}>
            Undo
          </Button>
          <Button size="sm" onClick={() => save.mutate(draft)} loading={save.isPending}>
            {!save.isPending && <Save />}
            Save changes
          </Button>
        </div>
      )}
    </>
  )
}
