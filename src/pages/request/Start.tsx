import { ArrowRight } from 'lucide-react'
import { useState } from 'react'
import { confirmationLines } from '../../../shared/types'
import { workUrl } from '../../api'
import { Emotes } from '../../chat/emotes'
import { t } from '../../i18n'
import { Lightbox } from '../../pictures/images'
import { useSite } from '../../site'
import { Button, Checkbox } from '../../ui'
import { JustifiedGrid } from '../home/JustifiedGrid'
import { Payment } from './Payment'
import { TermsWindow } from './Terms'
import { TypePicker } from './TypePicker'

/** What a piece of the portfolio has and an example does not: the tiling of the home page asks for a whole piece. */
const NO_DETAILS = { title: '', createdAt: '', sort: 0, featured: false, tab: null }

interface Props {
  typeId: string
  onType: (id: string) => void
  held?: number | null
  /** The terms were accepted before; coming back to change the type does not ask again. */
  accepted: boolean
  onStart: () => void
}

/**
 * The first step of a request: what the client would like, what that looks like, and the artist's terms.
 * The form itself comes after, so nobody writes out their idea before knowing what they agree to.
 */
export function Start({ typeId, onType, held, accepted, onStart }: Props) {
  const { settings, types } = useSite().site
  const terms = settings.terms.trim()
  const [agreed, setAgreed] = useState(accepted)
  const confirmations = confirmationLines(settings.confirmations)
  const [ticked, setTicked] = useState<boolean[]>(confirmations.map(() => accepted))
  const ready = (!terms || agreed) && confirmations.every((_, at) => ticked[at] === true)
  const [viewing, setViewing] = useState<number | null>(null)
  /** The terms are read in a window of their own, where there is room for them. */
  const [reading, setReading] = useState(false)
  const chosen = types.find((type) => String(type.id) === typeId)
  const examples = chosen?.examples ?? []

  return (
    <div className="sheet stack" style={{ gap: 22 }}>
      {types.length > 0 && <TypePicker typeId={typeId} onType={onType} held={held} />}

      {chosen && (chosen.description || examples.length > 0) && (
        <div className="type-about">
          <strong>{chosen.name}</strong>
          {chosen.description && (
            <p className="muted prewrap">
              <Emotes>{chosen.description}</Emotes>
            </p>
          )}
          {examples.length > 0 && (
            <JustifiedGrid
              pieces={examples.map((example) => ({ kind: 'image', work: { ...example, ...NO_DETAILS } }))}
              onOpen={setViewing}
            />
          )}
        </div>
      )}

      <Payment />

      <div className="start-foot stack">
        {terms && (
          <div className="terms-accept">
            <strong>{t('request.termsTitle')}</strong>
            <button
              type="button"
              className="text-link small"
              style={{ alignSelf: 'flex-start' }}
              onClick={() => setReading(true)}
            >
              {t('request.termsShow')}
            </button>
            <label className="row" style={{ alignItems: 'flex-start' }}>
              <Checkbox checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
              <span>{t('request.terms')}</span>
            </label>
          </div>
        )}

        {confirmations.length > 0 && (
          <div className="stack tight">
            {confirmations.map((line, index) => (
              <label key={line} className="row" style={{ alignItems: 'flex-start' }}>
                <Checkbox
                  checked={ticked[index] === true}
                  onChange={(e) =>
                    setTicked(confirmations.map((_, at) => (at === index ? e.target.checked : ticked[at] === true)))
                  }
                />
                <span>{line}</span>
              </label>
            ))}
          </div>
        )}

        <div className="row between wrap form-send">
          <span className="muted small">{ready ? t('request.nextHint') : t('request.acceptFirst')}</span>
          <Button size="lg" disabled={!ready} onClick={onStart}>
            {t('request.continue')}
            <ArrowRight />
          </Button>
        </div>
      </div>

      {reading && (
        <TermsWindow
          terms={terms}
          onClose={() => setReading(false)}
          onAccept={() => {
            setAgreed(true)
            setReading(false)
          }}
        />
      )}

      {viewing !== null && (
        <Lightbox
          items={examples.map((example) => ({ src: workUrl(example.id, 'thumb'), full: workUrl(example.id) }))}
          index={viewing}
          onIndex={setViewing}
          onClose={() => setViewing(null)}
        />
      )}
    </div>
  )
}
