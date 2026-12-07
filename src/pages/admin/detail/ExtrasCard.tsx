import { Check, Plus, Sparkles, Trash2, X } from 'lucide-react'
import { useState } from 'react'
import type { CommissionDetail } from '../../../../shared/types'
import { api } from '../../../api'
import { useSaveCommission } from '../../../api/save'
import { money } from '../../../lib'
import { ask, Button } from '../../../ui'
import { AddExtra } from './AddExtra'

const title = (extra: { name: string; qty: number }) => (extra.qty > 1 ? `${extra.qty} × ${extra.name}` : extra.name)

/** The extras on this commission, the ones the client would like, and adding more. */
export function ExtrasCard({ data, currency }: { data: CommissionDetail; currency: string }) {
  const [adding, setAdding] = useState(false)
  const answer = useSaveCommission(data.id, {
    save: ({ id, accept }: { id: number; accept: boolean }) => api.answerExtra(data.id, id, accept),
    done: (_data, { accept }) => (accept ? 'Extra added to the price' : 'Extra declined'),
  })

  const remove = useSaveCommission(data.id, {
    save: ({ index, name }: { index: number; name: string }) => api.removeExtra(data.id, index, name),
    done: 'Extra removed',
  })

  const waiting = data.extraRequests.filter((request) => request.status === 'pending')
  const first = data.clientName.split(' ')[0]

  return (
    <div className="card pad">
      <div className="card-head">
        <h3>
          <Sparkles /> Extras
        </h3>
        <Button variant="secondary" size="sm" onClick={() => setAdding(true)}>
          <Plus />
          Add
        </Button>
      </div>

      {waiting.map((request) => (
        <div key={request.id} className="track-status" style={{ margin: '0 0 10px' }}>
          <span className="grow">
            {first} would like <strong>{title(request)}</strong> for {money(request.amount, currency)}
          </span>
          <Button size="sm" disabled={answer.isPending} onClick={() => answer.mutate({ id: request.id, accept: true })}>
            <Check />
            Accept
          </Button>
          <Button
            variant="ghost"
            size="sm"
            disabled={answer.isPending}
            onClick={() => answer.mutate({ id: request.id, accept: false })}
          >
            <X />
            Decline
          </Button>
        </div>
      ))}

      {data.addons.length === 0 && waiting.length === 0 && <p className="muted small">No extras.</p>}
      {data.addons.map((addon, index) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: a list without ids, and two extras may share a name
        <div key={index} className="line-item">
          <span className="grow">
            <strong style={{ fontWeight: 600 }}>{title(addon)}</strong>
            {addon.note && (
              <span className="muted small prewrap" style={{ display: 'block' }}>
                {addon.note}
              </span>
            )}
          </span>
          <span className="tnum small">+{money(addon.amount, currency)}</span>
          <Button
            variant="ghost"
            size="icon"
            aria-label={`Remove ${addon.name}`}
            onClick={async () => {
              if (await ask(`Remove "${addon.name}"? ${money(addon.amount, currency)} is taken off the price.`))
                remove.mutate({ index, name: addon.name })
            }}
          >
            <Trash2 />
          </Button>
        </div>
      ))}
      {data.addons.length > 0 && (
        <p className="muted small" style={{ marginTop: 6 }}>
          {data.price === null ? 'Not added up yet, because no price is set.' : 'Already part of the price.'}
        </p>
      )}
      {adding && <AddExtra data={data} currency={currency} onClose={() => setAdding(false)} />}
    </div>
  )
}
