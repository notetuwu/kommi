import { useState } from 'react'
import { t } from '../../i18n'
import { Button, Modal } from '../../ui'

interface WindowProps {
  terms: string
  onClose: () => void
  /** Given where the terms can be accepted: the window then ends with a button for it. */
  onAccept?: () => void
}

/** The artist's terms in a window of their own, where there is room to read them. */
export function TermsWindow({ terms, onClose, onAccept }: WindowProps) {
  return (
    <Modal title={t('request.termsTitle')} onClose={onClose} wide>
      <p className="prewrap terms-full">{terms}</p>
      {onAccept && (
        <div className="modal-actions">
          <Button onClick={onAccept}>{t('request.termsAgree')}</Button>
        </div>
      )}
    </Modal>
  )
}

/** "Terms" in the footer of every public page: they can be read at any time, without starting a request. */
export function TermsLink({ terms }: { terms: string }) {
  const [reading, setReading] = useState(false)
  if (!terms.trim()) return null

  return (
    <>
      {' · '}
      <button type="button" className="text-link plain" onClick={() => setReading(true)}>
        {t('request.termsTitle')}
      </button>
      {reading && <TermsWindow terms={terms} onClose={() => setReading(false)} />}
    </>
  )
}
