import { Fragment, type ReactNode } from 'react'
import type { UseFormReturn } from 'react-hook-form'
import { addonFits, type CommissionType, licenceAmount } from '../../../shared/types'
import { t } from '../../i18n'
import { addonAmount, addonLabel, money } from '../../lib'
import { useSite } from '../../site'
import { Checkbox, Dropdown } from '../../ui'
import { Tip } from '../track/Tip'
import { Rights } from './Rights'

const QUANTITIES = Array.from({ length: 11 }, (_, n) => ({ value: n, name: String(n) }))

/** A type's price as one line: "from 25", or that it is agreed on request. */
export const priceLine = (type: CommissionType, currency: string) =>
  type.onRequest ? t('request.onRequest') : t('request.from', { price: money(type.price, currency) })

interface Props {
  // biome-ignore lint/suspicious/noExplicitAny: only the extras, their notes and the usage rights of the form are used
  form: UseFormReturn<any>
  /** The id of the chosen type; empty for "something else". */
  typeId: string
  /** What the answers to the artist's questions add, in cents. */
  more?: number
  /** What was picked in the first step, shown above the extras. */
  header?: ReactNode
  /** The button that sends the request, shown under the estimate. */
  footer?: ReactNode
}

/** The part of the request form where a client picks extras and usage rights, with the estimate it all adds up to. */
export function Choices({ form, typeId, more = 0, header, footer }: Props) {
  const { settings, types, addons: all, licences } = useSite().site
  const picked: Record<string, number> = form.watch('picked')
  const notes: Record<string, string> = form.watch('notes')
  const licence: string = form.watch('licence') ?? ''
  const pick = (id: number, qty: number) => form.setValue('picked', { ...picked, [id]: qty })
  const addons = all.filter((addon) => addonFits(addon, typeId ? Number(typeId) : null))
  // The same sum the server makes when the request arrives; this one is only for showing.
  const chosen = types.find((type) => String(type.id) === typeId)
  // A type whose price is agreed after the request has no starting price to add up from.
  const agreed = !!chosen?.onRequest
  const base = agreed ? null : (chosen?.price ?? null)
  const extras = addons.reduce((sum, addon) => sum + addonAmount(addon, base ?? 0) * (picked[addon.id] ?? 0), 0)
  // Shipping is part of the estimate for a type that ships a physical item, but extras never count it.
  const rights = licences.find((one) => String(one.id) === licence)
  const beforeTip = extras + more + (rights ? licenceAmount(rights, base ?? 0) : 0)
  const tip = settings.tips ? Number(form.watch('tip')) || 0 : 0
  const added = beforeTip + tip
  const estimate = agreed || (base === null && added === 0) ? null : (base ?? 0) + added + (chosen?.shipping ?? 0)

  return (
    <>
      <div className="sheet stack request-picks">
        {header}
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
                      {addon.description && <span className="addon-about muted small">{addon.description}</span>}
                    </span>
                    <span className="tnum small">{addonLabel(addon, settings.currency)}</span>
                  </>
                )
                return (
                  <Fragment key={addon.id}>
                    {addon.multiple ? (
                      <div className={`addon-option ${picked[addon.id] ? 'picked' : ''}`}>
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
                      <label className="addon-option">
                        <Checkbox
                          checked={!!picked[addon.id]}
                          onChange={(e) => pick(addon.id, e.target.checked ? 1 : 0)}
                        />
                        {about}
                      </label>
                    )}
                    {addon.prompt && picked[addon.id] > 0 && (
                      <label className="addon-note">
                        <span className="small">{addon.prompt}</span>
                        <textarea
                          className="input"
                          value={notes[addon.id] ?? ''}
                          onChange={(e) => form.setValue('notes', { ...notes, [addon.id]: e.target.value })}
                          maxLength={1000}
                          rows={2}
                        />
                      </label>
                    )}
                  </Fragment>
                )
              })}
            </div>
          </fieldset>
        )}

        <Rights value={licence} onChange={(id) => form.setValue('licence', id)} base={base ?? 0} />
      </div>
      <div className="sheet stack request-send">
        {settings.tips && estimate !== null && (
          <Tip
            amount={estimate - tip}
            currency={settings.currency}
            value={tip}
            onChange={(cents) => form.setValue('tip', String(cents))}
          />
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
        {footer}
      </div>
    </>
  )
}
