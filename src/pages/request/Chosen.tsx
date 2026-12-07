import { useState } from 'react'
import type { UseFormRegister } from 'react-hook-form'
import type { CommissionType } from '../../../shared/types'
import { workUrl } from '../../api'
import { t } from '../../i18n'
import { Lightbox } from '../../pictures/images'
import { Button } from '../../ui'
import { priceLine } from './Choices'

interface Props {
  /** The type picked in the first step; undefined for "something else". */
  type: CommissionType | undefined
  currency: string
  onChange: () => void
}

/**
 * Beside the form: what was picked in the first step, with a way back to change it, and the type's
 * examples, so what to expect stays in view while the request is written.
 */
export function Chosen({ type, currency, onChange }: Props) {
  const [viewing, setViewing] = useState<number | null>(null)
  const examples = type?.examples ?? []

  return (
    <>
      <div className="request-choice">
        <span>
          <strong>{type?.name ?? t('request.other')}</strong>
          <span className="muted small">{type ? priceLine(type, currency) : t('request.otherHint')}</span>
        </span>
        <Button variant="ghost" size="sm" onClick={onChange}>
          {t('request.change')}
        </Button>
      </div>
      {examples.length > 0 && (
        <div className="type-examples small">
          {examples.map((example, index) => (
            <button key={example.id} type="button" onClick={() => setViewing(index)}>
              <img
                src={workUrl(example.id, 'thumb')}
                alt={t('request.example', { n: index + 1, type: type?.name })}
                loading="lazy"
              />
            </button>
          ))}
        </div>
      )}
      {viewing !== null && (
        <Lightbox
          items={examples.map((example) => ({ src: workUrl(example.id, 'thumb'), full: workUrl(example.id) }))}
          index={viewing}
          onIndex={setViewing}
          onClose={() => setViewing(null)}
        />
      )}
    </>
  )
}

/** Spam trap: a field hidden from people and tempting for bots. Whoever fills it in is dropped. */
// biome-ignore lint/suspicious/noExplicitAny: the form's own shape is not this field's business
export function SpamTrap({ register }: { register: UseFormRegister<any> }) {
  return (
    <div className="hp" aria-hidden="true">
      <label>
        Website
        <input tabIndex={-1} autoComplete="off" {...register('website')} />
      </label>
    </div>
  )
}
