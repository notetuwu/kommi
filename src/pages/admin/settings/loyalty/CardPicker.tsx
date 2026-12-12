import { Layers, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { type Loyalty, type LoyaltyCards, MAX_CARDS } from '../../../../../shared/types'
import { Button, Modal, useToast } from '../../../../ui'
import { AddCard, DeleteCard } from './CardWindows'

interface Props {
  all: LoyaltyCards
  /** The card being edited below. */
  picked: Loyalty
  /** The card being edited has unsaved changes. */
  dirty: boolean
  /** `anyway`: show this card even if the one being edited has unsaved changes. */
  onPick: (card: Loyalty, anyway?: boolean) => void
}

/**
 * The artist's cards as a row of chips, to pick the one to edit, add another or delete one. Most artists
 * need one; another suits a different kind of client, such as businesses and independent clients.
 */
export function CardPicker({ all, picked, dirty, onPick }: Props) {
  const toast = useToast()
  const [open, setOpen] = useState<'add' | 'delete' | null>(null)
  const { cards } = all
  const full = cards.length >= MAX_CARDS
  const close = () => setOpen(null)

  /** Adding or deleting waits until the changes to this card are saved or undone. */
  const show = (which: 'add' | 'delete') => {
    if (dirty) return toast('Save or undo the changes to this card first.', 'error')

    setOpen(which)
  }

  const done = (card?: Loyalty) => {
    close()
    if (card) onPick(card, true)
  }

  return (
    <div className="card pad stack loyalty-cards">
      <div className="card-head" style={{ marginBottom: 0 }}>
        <h3>
          <Layers /> Your cards
        </h3>
        {cards.length > 1 && (
          <Button variant="ghost" size="sm" onClick={() => show('delete')}>
            <Trash2 />
            Delete card
          </Button>
        )}
      </div>
      <p className="muted small">
        One card is enough for most. Add more for different kinds of clients, such as businesses and independent
        clients, each with its own points and rewards. New commissions start on the first card, {cards[0].name}; you put
        a commission on another card on its page.
      </p>

      <fieldset className="tab-chips" aria-label="Your cards">
        {cards.map((card) => (
          <button key={card.id} type="button" aria-pressed={card.id === picked.id} onClick={() => onPick(card)}>
            {card.name}
            {!card.on && <span className="chip-note">off</span>}
          </button>
        ))}
        {!full && (
          <button type="button" className="tab-chips-edit" onClick={() => show('add')}>
            <Plus />
            Add a card
          </button>
        )}
      </fieldset>

      {open === 'add' && (
        <Modal title="Add a card" onClose={close}>
          <AddCard onDone={done} />
        </Modal>
      )}
      {open === 'delete' && (
        <Modal title="Delete this card?" onClose={close}>
          <DeleteCard card={picked} all={all} onDone={done} />
        </Modal>
      )}
    </div>
  )
}
