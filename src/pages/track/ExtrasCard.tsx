import { Sparkles } from 'lucide-react'
import { useState } from 'react'
import type { Addon, PublicTrack } from '../../../shared/types'
import { api } from '../../api'
import { queries } from '../../api/queries'
import { useSave } from '../../api/save'
import { t } from '../../i18n'
import { addonLabel, money } from '../../lib'
import { Button, Dropdown, FormError } from '../../ui'

const QUANTITIES = Array.from({ length: 10 }, (_, i) => ({ value: i + 1, name: String(i + 1) }))

/** One extra the client can ask for. Nothing is added before the artist has accepted it. */
function Offer({ addon, code, currency }: { addon: Addon; code: string; currency: string }) {
  const [qty, setQty] = useState(1)
  const ask = useSave({
    save: () => api.askExtra(code, { addonId: addon.id, qty }),
    stores: queries.track(code),
    onSaved: () => setQty(1),
    showsOwnError: true,
  })
  return (
    <div className="line-item extra-offer">
      <span className="about">
        <strong style={{ fontWeight: 600 }}>{addon.name}</strong>
        <span className="muted small" style={{ display: 'block' }}>
          {[addonLabel(addon, currency), addon.description].filter(Boolean).join(' · ')}
        </span>
      </span>
      {addon.multiple && (
        <span className="qty">
          <Dropdown
            variant="field"
            label={t('request.quantity', { name: addon.name })}
            value={qty}
            options={QUANTITIES}
            onPick={setQty}
          />
        </span>
      )}
      <Button
        variant="secondary"
        size="sm"
        loading={ask.isPending}
        aria-label={`${t('track.more.ask')}: ${addon.name}`}
        onClick={() => ask.mutate()}
      >
        {t('track.more.ask')}
      </Button>
      <FormError message={ask.error?.message ?? null} />
    </div>
  )
}

/** Extras that can still be added, and what became of the ones asked for. */
export function ExtrasCard({ data, currency }: { data: PublicTrack; currency: string }) {
  if (!data.extrasOffered.length && !data.extraRequests.length) return null
  return (
    <div className="card pad">
      <div className="card-head">
        <h3>
          <Sparkles /> {t('track.more.title')}
        </h3>
      </div>
      {data.extraRequests.map((request) => (
        <div key={request.id} className="line-item extra-offer">
          <span className="about">
            {request.qty > 1 ? `${request.qty} × ${request.name}` : request.name}
            <span className="muted small"> · {money(request.amount, currency)}</span>
          </span>
          <span className={`chip ${request.status === 'pending' ? 'warn' : ''}`}>
            {t(`track.more.${request.status}`)}
          </span>
        </div>
      ))}
      {data.extrasOffered.map((addon) => (
        <Offer key={addon.id} addon={addon} code={data.code} currency={currency} />
      ))}
      {data.extrasOffered.length > 0 && (
        <p className="muted small" style={{ marginTop: 10 }}>
          {t('track.more.hint')}
        </p>
      )}
    </div>
  )
}
