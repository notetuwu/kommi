import { workUrl } from '../../api'
import { t } from '../../i18n'
import { money } from '../../lib'
import { useSite } from '../../site'
import { TypeWaitlist } from '../home/TypeWaitlist'

interface Props {
  /** The id of the chosen type; empty for "something else". */
  typeId: string
  onType: (id: string) => void
  /** The type a slot is held for, for whoever came with the link from their turn in the waitlist queue. */
  held?: number | null
}

/** The commission types to pick from, with their price and free slots, and "something else". */
export function TypePicker({ typeId, onType: setTypeId, held }: Props) {
  const { settings, types } = useSite().site

  return (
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
            {type.examples[0] && (
              <img className="type-cover" src={workUrl(type.examples[0].id, 'thumb')} alt="" loading="lazy" />
            )}
            <strong>{type.name}</strong>
            <div className="type-facts">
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
            </div>
            {type.slotsLeft === 0 && type.id !== held && <TypeWaitlist type={type} />}
          </label>
        ))}
        <label className="type-option">
          <input type="radio" name="type" checked={typeId === ''} onChange={() => setTypeId('')} />
          <strong>{t('request.other')}</strong>
          <div className="type-facts">
            <span>{t('request.otherHint')}</span>
          </div>
        </label>
      </div>
    </fieldset>
  )
}
