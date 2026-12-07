import { Languages } from 'lucide-react'
import type { LanguageInfo } from '../../shared/types'
import { LANGUAGES, language, t } from '../i18n'
import { chooseLanguage } from '../languages'
import { Dropdown } from './dropdown'

/** Lets a visitor read the site in another language, built in or added by the artist. Hidden while there is only one. */
export function LanguagePicker({ added = [] }: { added?: LanguageInfo[] }) {
  const options = [
    ...Object.entries(LANGUAGES).map(([code, name]) => ({ value: code, name, lang: code })),
    ...added.map(({ code, name }) => ({ value: code, name, lang: code })),
  ]

  if (options.length < 2) return null

  return (
    <Dropdown
      label={t('common.nav.language')}
      icon={Languages}
      compact
      value={language()}
      options={options}
      onPick={(code) => void chooseLanguage(code)}
    />
  )
}
