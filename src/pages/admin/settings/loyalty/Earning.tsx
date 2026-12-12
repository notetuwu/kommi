import { Stamp } from 'lucide-react'
import { type Loyalty, MAX_CARD } from '../../../../../shared/types'
import { useSite } from '../../../../site'
import { Field, Switch } from '../../../../ui'
import { Choice } from '../LookParts'
import { MoneyInput, WholeInput } from './fields'
import type { ChangeLoyalty } from './LoyaltyTab'

/** Whether there is a card, and how clients collect points on it. */
export function EarningCard({ draft, change }: { draft: Loyalty; change: ChangeLoyalty }) {
  const { currency } = useSite().site.settings

  return (
    <div className="card pad stack">
      <div className="card-head" style={{ marginBottom: 0 }}>
        <h3>
          <Stamp /> Loyalty card
        </h3>
      </div>
      <p className="muted small">
        Clients collect points with every finished commission on this card and get rewards on the way. Points belong to
        the client's email address, so they add up over all their commissions on this card, imported ones included. The
        card shows on the tracking page once you accept a request.
      </p>
      <Switch
        checked={draft.on}
        onChange={(on) => change({ on })}
        title="Give clients a loyalty card"
        description="Off: nobody sees this card, and its points are kept for when you switch it on."
      />

      <Field label="Name of the card" hint="Shown to clients, like Stamp card or Regulars' card.">
        <input className="input" value={draft.name} maxLength={40} onChange={(e) => change({ name: e.target.value })} />
      </Field>

      <div className="field">
        <span className="label">Clients get points</span>
        <Choice
          label="How points are collected"
          value={draft.earn}
          options={[
            ['commission', 'Per commission'],
            ['spent', 'Per amount spent'],
          ]}
          onPick={(earn) => change({ earn })}
        />
      </div>

      <div className="form-grid">
        {draft.earn === 'commission' && (
          <Field label="Points for a finished commission">
            <WholeInput
              value={draft.perCommission}
              min={1}
              max={10}
              onChange={(perCommission) => change({ perCommission })}
            />
          </Field>
        )}
        {draft.earn === 'spent' && (
          <Field label={`One point for every (${currency})`} hint="Counted from the price of finished commissions.">
            <MoneyInput value={draft.perAmount} onChange={(perAmount) => change({ perAmount })} />
          </Field>
        )}
        <Field label="Points on one card" hint={`From 2 to ${MAX_CARD}.`}>
          <WholeInput value={draft.size} min={2} max={MAX_CARD} onChange={(size) => change({ size })} />
        </Field>
      </div>

      <Switch
        checked={draft.repeat}
        onChange={(repeat) => change({ repeat })}
        title="Start a new card when one is full"
        description="Off: a full card stays full, and its rewards are given once."
      />
    </div>
  )
}
