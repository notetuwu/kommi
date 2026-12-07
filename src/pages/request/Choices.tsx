import { addonFits } from '../../../shared/types'
import { t } from '../../i18n'
import { addonAmount, addonLabel, money } from '../../lib'
import { useSite } from '../../site'
import { Checkbox, Dropdown } from '../../ui'
import { TypeWaitlist } from '../home/TypeWaitlist'

const QUANTITIES = Array.from({ length: 11 }, (_, n) => ({ value: n, name: String(n) }))

interface Props {
  /** The id of the chosen type; empty for "something else". */
  typeId: string
  onType: (id: string) => void
  /** How many of each extra are wanted, by its id. */
  picked: Record<string, number>
  onPick: (id: number, qty: number) => void
  /** The type a slot is held for, for whoever came with the link from their turn in the waitlist queue. */
  held?: number | null
}

/** The part of the request form where a client picks a type and extras, with the estimate they add up to. */
export function Choices({ typeId, onType: setTypeId, picked, onPick: pick, held }: Props) {
  const { settings, types, addons: all } = useSite().site
  const addons = all.filter((addon) => addonFits(addon, typeId ? Number(typeId) : null))
  // The same sum the server makes when the request arrives; this one is only for showing.
  const chosen = types.find((type) => String(type.id) === typeId)
  // A type whose price is agreed after the request has no starting price to add up from.
  const agreed = !!chosen?.onRequest
  const base = agreed ? null : (chosen?.price ?? null)
  const extras = addons.reduce((sum, addon) => sum + addonAmount(addon, base ?? 0) * (picked[addon.id] ?? 0), 0)
  // Shipping is part of the estimate for a type that ships a physical item, but extras never count it.
  const estimate = agreed || (base === null && extras === 0) ? null : (base ?? 0) + extras + (chosen?.shipping ?? 0)

  return (
    <>
      {types.length > 0 && (
        <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
          <legend className="small" style={{ fontWeight: 600, marginBottom: 8, padding: 0 }}>
            {t('request.what')}
          </legend>
          <div className="type-picker">
            {types.map((type) => (
              <label key={type.id} className={`type-option ${type.slotsLeft === 0 && type.id !== held ? 'full' : ''}`}>
                <input
                  type="radio"
                  name="type"
                  checked={typeId === String(type.id)}
                  onChange={() => setTypeId(String(type.id))}
                  disabled={type.slotsLeft === 0 && type.id !== held}
                />
                <strong>{type.name}</strong>
                <span>
                  {type.onRequest
                    ? t('request.onRequest')
                    : t('request.from', { price: money(type.price, settings.currency) })}
                </span>
                {type.shipping !== null && (
                  <span className="muted small">
                    {t('request.shipping', { price: money(type.shipping, settings.currency) })}
                  </span>
                )}
                {type.slotsLeft !== null && type.id !== held && (
                  <span className="slots-note">
                    {type.slotsLeft === 0 ? t('request.typeFull') : t('home.hero.slots', { count: type.slotsLeft })}
                  </span>
                )}
                {type.slotsLeft === 0 && type.id !== held && <TypeWaitlist type={type} />}
              </label>
            ))}
            <label className="type-option">
              <input type="radio" name="type" checked={typeId === ''} onChange={() => setTypeId('')} />
              <strong>{t('request.other')}</strong>
              <span>{t('request.otherHint')}</span>
            </label>
          </div>
        </fieldset>
      )}

      {addons.length > 0 && (
        <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
          <legend className="small" style={{ fontWeight: 600, padding: 0 }}>
            {t('request.extras')}
          </legend>
          <p className="muted small" style={{ margin: '2px 0 8px' }}>
            {agreed ? t('request.extrasAgreed') : t('request.extrasHint')}
          </p>
          <div className="addon-list">
            {addons.map((addon) => {
              const about = (
                <>
                  <span className="grow">
                    <strong>{addon.name}</strong>
                    {addon.description && <span className="muted small"> · {addon.description}</span>}
                  </span>
                  <span className="tnum small">{addonLabel(addon, settings.currency)}</span>
                </>
              )
              return addon.multiple ? (
                <div key={addon.id} className={`addon-option ${picked[addon.id] ? 'picked' : ''}`}>
                  <Dropdown
                    variant="field"
                    label={t('request.quantity', { name: addon.name })}
                    value={picked[addon.id] ?? 0}
                    options={QUANTITIES}
                    onPick={(n) => pick(addon.id, n)}
                  />
                  {about}
                </div>
              ) : (
                <label key={addon.id} className="addon-option">
                  <Checkbox checked={!!picked[addon.id]} onChange={(e) => pick(addon.id, e.target.checked ? 1 : 0)} />
                  {about}
                </label>
              )
            })}
          </div>
        </fieldset>
      )}

      {agreed && (
        <div className="estimate">
          <span>
            <strong>{t('request.agreed')}</strong>
            <span className="muted small" style={{ display: 'block' }}>
              {t('request.agreedHint')}
            </span>
          </span>
          <strong>{t('request.agreedValue')}</strong>
        </div>
      )}
      {estimate !== null && (
        <div className="estimate">
          <span>
            <strong>{t('request.estimate')}</strong>
            <span className="muted small" style={{ display: 'block' }}>
              {t('request.estimateHint')}
            </span>
          </span>
          <strong className="tnum">{t('request.from', { price: money(estimate, settings.currency) })}</strong>
        </div>
      )}
    </>
  )
}
