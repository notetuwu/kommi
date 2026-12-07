import { useQuery } from '@tanstack/react-query'
import { ArrowDown, ArrowUp, BadgeCheck, Pencil, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import type { Licence } from '../../../../../shared/types'
import { api } from '../../../../api'
import { queries } from '../../../../api/queries'
import { useSave } from '../../../../api/save'
import { ask, Button } from '../../../../ui'

import { type Draft, LicenceEditor } from './LicenceEditor'

/** Starting points, to be changed to what the artist wants. */
const EXAMPLES: Draft[] = [
  {
    name: 'Personal use',
    body: 'You may:\n- post the artwork with credit to me\n- use it as a profile picture or banner\n- print it for yourself\n\nYou may not:\n- sell it, or anything with it on it\n- change it without asking me\n- use it for NFTs or to train AI',
  },
  {
    name: 'Commercial use',
    body: 'You may:\n- use the artwork on things you sell\n- use it to advertise your business or channel\n- post it with credit to me\n\nYou may not:\n- sell the artwork itself or claim you made it\n- use it for NFTs or to train AI',
  },
]

/** The usage rights on offer, each picked per commission. */
export function LicencesCard() {
  const { data: licences } = useQuery(queries.licences())
  const [editing, setEditing] = useState<{ licence: Licence | null; start: Draft } | null>(null)
  const remove = useSave({ save: api.deleteLicence, stores: queries.licences(), done: 'Licence deleted' })
  const order = useSave({ save: api.orderLicences, stores: queries.licences(), refreshes: [queries.site()] })
  /** Swaps a licence with its neighbour; clients see them in this order on the request form. */
  const move = (at: number, by: number) => {
    const ids = (licences ?? []).map((licence) => licence.id)

    ;[ids[at], ids[at + by]] = [ids[at + by], ids[at]]
    order.mutate(ids)
  }
  if (!licences) return null

  return (
    <div className="card pad">
      <div className="card-head">
        <h3>
          <BadgeCheck /> Usage rights
        </h3>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => setEditing({ licence: null, start: { name: '', body: '' } })}
        >
          <Plus />
          Add licence
        </Button>
      </div>
      <p className="muted small">
        Useful if you sell different rights, such as personal and commercial use. Pick one on each commission; once it
        is finished and paid, the client gets a page that proves what they may do with it. If everyone gets the same
        rights, your terms are enough.
      </p>
      {licences.length === 0 && (
        <div className="row wrap" style={{ marginTop: 12 }}>
          <span className="muted small">Start from an example:</span>
          {EXAMPLES.map((start) => (
            <Button key={start.name} variant="secondary" size="sm" onClick={() => setEditing({ licence: null, start })}>
              {start.name}
            </Button>
          ))}
        </div>
      )}
      {licences.map((licence, at) => (
        <div key={licence.id} className="line-item">
          <div className="grow">
            <strong>{licence.name}</strong>
            <div className="muted small clamp1">{licence.body}</div>
            {licence.offered && <div className="muted small">Clients choose it when requesting</div>}
          </div>
          <Button variant="ghost" size="icon" aria-label="Move up" disabled={at === 0} onClick={() => move(at, -1)}>
            <ArrowUp />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Move down"
            disabled={at === licences.length - 1}
            onClick={() => move(at, 1)}
          >
            <ArrowDown />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            style={{ opacity: 1 }}
            aria-label={`Edit ${licence.name}`}
            onClick={() => setEditing({ licence, start: licence })}
          >
            <Pencil />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label={`Delete ${licence.name}`}
            onClick={async () => {
              if (await ask(`Delete "${licence.name}"? Commissions that already have it keep it.`))
                remove.mutate(licence.id)
            }}
          >
            <Trash2 />
          </Button>
        </div>
      ))}
      {editing && <LicenceEditor {...editing} onClose={() => setEditing(null)} />}
    </div>
  )
}
