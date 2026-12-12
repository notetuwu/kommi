import { MailWarning } from 'lucide-react'
import type { ReactNode } from 'react'
import { t } from '../i18n'

/**
 * Wherever the site just sent someone an email they have to open: tells them to look in their junk folder
 * before giving up on it. `children` adds a sentence of the page's own, such as how long the link works.
 */
export function JunkNotice({ children }: { children?: ReactNode }) {
  return (
    <div className="track-status mail-notice">
      <MailWarning aria-hidden="true" />
      <span>
        <strong>{t('common.junk.title')}</strong>
        {t('common.junk.text')}
        {children && <> {children}</>}
      </span>
    </div>
  )
}
