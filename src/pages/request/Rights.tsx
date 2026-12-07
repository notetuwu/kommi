import { licenceAmount } from '../../../shared/types'
import { t } from '../../i18n'
import { money } from '../../lib'
import { useSite } from '../../site'

interface Props {
  /** The id of the chosen licence, as text; empty while none is chosen. */
  value: string
  onChange: (id: string) => void
  /** The starting price of the chosen type in cents, for licences that cost a share of it. */
  base: number
}

/** How the client will use the piece: one of the usage rights the artist offers, each with what it adds to the price. */
export function Rights({ value, onChange, base }: Props) {
  const { settings, licences } = useSite().site
  if (!licences.length) return null

  return (
    <fieldset className="field question-choice">
      <legend className="label">{t('request.rights')}</legend>
      <div className="rights-list">
        {licences.map((licence) => {
          const amount = licenceAmount(licence, base)
          return (
            <label key={licence.id} className={`rights-option ${value === String(licence.id) ? 'picked' : ''}`}>
              <input
                type="radio"
                className="radio"
                name="licence"
                checked={value === String(licence.id)}
                onChange={() => onChange(String(licence.id))}
                required
              />
              <span className="grow">
                <strong>{licence.name}</strong>
                <details>
                  <summary>{t('request.rightsShow')}</summary>
                  <p className="prewrap muted small">{licence.body}</p>
                </details>
              </span>
              <span className="tnum small">
                {amount > 0 ? `+${money(amount, settings.currency)}` : t('request.rightsIncluded')}
              </span>
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}
