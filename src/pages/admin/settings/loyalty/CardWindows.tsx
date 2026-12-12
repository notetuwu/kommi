import { Plus } from 'lucide-react'
import { useState } from 'react'
import type { Loyalty, LoyaltyCards } from '../../../../../shared/types'
import { api } from '../../../../api'
import { queries } from '../../../../api/queries'
import { useSave } from '../../../../api/save'
import { Button, Field } from '../../../../ui'

/* What the windows of Settings -> Loyalty card -> Your cards hold. Each asks in the one window it is in,
   so no second window is ever opened on top of it. */

/** Closed with the card to show next, or without one when the artist changed their mind. */
type Done = (card?: Loyalty) => void

/** A new card: only its name is asked. It starts with the standard settings, switched off. */
export function AddCard({ onDone }: { onDone: Done }) {
  const [name, setName] = useState('')
  const add = useSave({
    save: api.addLoyaltyCard,
    stores: queries.loyalty(),
    done: 'Card added',
    onSaved: (answer) => onDone(answer.cards.at(-1)),
  })

  return (
    <form
      className="stack"
      onSubmit={(e) => {
        e.preventDefault()
        if (name.trim()) add.mutate(name)
      }}
    >
      <p className="muted small">
        It starts switched off, so you can set how clients collect points, its rewards and its look before anyone sees
        it.
      </p>
      <Field label="Name of the card" hint="Shown to clients on their tracking page.">
        <input
          className="input"
          value={name}
          maxLength={40}
          placeholder="Business card"
          onChange={(e) => setName(e.target.value)}
        />
      </Field>
      <div className="modal-actions">
        <Button type="button" variant="secondary" onClick={() => onDone()} disabled={add.isPending}>
          Cancel
        </Button>
        <Button type="submit" loading={add.isPending} disabled={!name.trim()}>
          {!add.isPending && <Plus />}
          Add card
        </Button>
      </div>
    </form>
  )
}

/** Where the commissions of a deleted card go: the standard card, which may be another one from now on. */
function whereTheyGo(card: Loyalty, cards: Loyalty[], count: number): string {
  const standard = cards.filter((one) => one.id !== card.id)[0]
  if (count === 0) return 'No commission is on it.'

  const many = count === 1 ? 'The 1 commission on it goes' : `The ${count} commissions on it go`
  if (cards[0].id === card.id) return `${many} to ${standard.name}, which becomes your standard card.`

  return `${many} back to your standard card, ${standard.name}.`
}

/** Asks before a card is deleted, and tells what happens to what is on it. */
export function DeleteCard({ card, all, onDone }: { card: Loyalty; all: LoyaltyCards; onDone: Done }) {
  const count = all.commissions[card.id] ?? 0
  const remove = useSave({
    save: () => api.deleteLoyaltyCard(card.id),
    stores: queries.loyalty(),
    done: 'Card deleted',
    onSaved: (answer) => onDone(answer.cards[0]),
  })

  return (
    <div className="stack">
      <p>
        Delete <strong>{card.name}</strong>? {whereTheyGo(card, all.cards, count)}
      </p>
      <p className="muted small">
        Points you added or took off by hand on this card, and the rewards used from it, are removed with it. Discounts
        already taken off a price stay off. This cannot be undone.
      </p>
      <div className="modal-actions">
        <Button variant="secondary" onClick={() => onDone()} disabled={remove.isPending}>
          Cancel
        </Button>
        <Button variant="danger" onClick={() => remove.mutate()} loading={remove.isPending}>
          Delete card
        </Button>
      </div>
    </div>
  )
}
