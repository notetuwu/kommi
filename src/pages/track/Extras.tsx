import { Plus, Sparkles } from 'lucide-react'
import { useState } from 'react'
import type { Addon, PublicTrack } from '../../../shared/types'
import { api } from '../../api'
import { queries } from '../../api/queries'
import { useSave } from '../../api/save'
import { t } from '../../i18n'
import { addonLabel, money } from '../../lib'
import { Button, Dropdown, FormError, Modal } from '../../ui'

const QUANTITIES = Array.from({ length: 10 }, (_, i) => ({ value: i + 1, name: String(i + 1) }))

interface OfferProps {
  addon: Addon
  code: string
  currency: string
  onAsked: () => void
}

/** One extra the client can ask for. Nothing is added before the artist has accepted it. */
function Offer({ addon, code, currency, onAsked }: OfferProps) {
  const [qty, setQty] = useState(1)
  const ask = useSave({
    save: () => api.askExtra(code, { addonId: addon.id, qty }),
    stores: queries.track(code),
    onSaved: onAsked,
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

export const extraTitle = (extra: { name: string; qty: number }) =>
  extra.qty > 1 ? `${extra.qty} × ${extra.name}` : extra.name

/** A strip that offers extras and shows what became of the ones asked for. */
export function Extras({ data, currency }: { data: PublicTrack; currency: string }) {
  const [adding, setAdding] = useState(false)
  const offers = data.extrasOffered
  if (!offers.length && !data.extraRequests.length) return null

  return (
    <div className="track-extras">
      <Sparkles className="icon" />
      <div className="about">
        <strong>{t(offers.length ? 'track.more.invite' : 'track.extras')}</strong>
        {offers.length > 0 && <span className="muted small">{offers.map((addon) => addon.name).join(', ')}</span>}
        {data.extraRequests.map((request) => (
          <span key={request.id} className={`chip ${request.status === 'pending' ? 'warn' : ''}`}>
            {extraTitle(request)} · {money(request.amount, currency)} · {t(`track.more.${request.status}`)}
          </span>
        ))}
      </div>
      {offers.length > 0 && (
        <Button variant="secondary" onClick={() => setAdding(true)}>
          <Plus />
          {t('track.more.title')}
        </Button>
      )}
      {adding && offers.length > 0 && (
        <Modal title={t('track.more.title')} onClose={() => setAdding(false)}>
          <p className="muted small" style={{ marginBottom: 12 }}>
            {t('track.more.hint')}
          </p>
          {offers.map((addon) => (
            <Offer key={addon.id} addon={addon} code={data.code} currency={currency} onAsked={() => setAdding(false)} />
          ))}
        </Modal>
      )}
    </div>
  )
}
