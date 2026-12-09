import { useQuery } from '@tanstack/react-query'
import { Save } from 'lucide-react'
import { useState } from 'react'
import type { Loyalty } from '../../../../../shared/types'
import { api } from '../../../../api'
import { queries } from '../../../../api/queries'
import { useSave } from '../../../../api/save'
import { Button, Loader } from '../../../../ui'
import { CardLookCard } from './CardLook'
import { EarningCard } from './Earning'
import { RewardsCard } from './Rewards'

export type ChangeLoyalty = (change: Partial<Loyalty>) => void

/** Settings -> Loyalty card: how clients collect points, what they get for them, and what the card looks like. */
export function LoyaltyTab() {
  const { data } = useQuery(queries.loyalty())
  return data ? <LoyaltyForm saved={data} /> : <Loader />
}

function LoyaltyForm({ saved }: { saved: Loyalty }) {
  const [draft, setDraft] = useState(saved)
  const change: ChangeLoyalty = (part) => setDraft((current) => ({ ...current, ...part }))
  const save = useSave({
    save: api.saveLoyalty,
    stores: queries.loyalty(),
    done: 'Loyalty card saved',
    onSaved: setDraft,
  })

  const dirty = JSON.stringify(draft) !== JSON.stringify(saved)

  return (
    <>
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
