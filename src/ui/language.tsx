import { Languages } from 'lucide-react'
import { LANGUAGES, language, setLanguage, t } from '../i18n'
import { Dropdown } from './dropdown'

/** Lets a visitor read the site in another language. Hidden while there is only one. */
export function LanguagePicker() {
  const options = Object.entries(LANGUAGES).map(([code, name]) => ({ value: code, name, lang: code }))
  if (options.length < 2) return null
  return (
    <Dropdown
      label={t('common.nav.language')}
      icon={Languages}
      compact
      value={language()}
      options={options}
      onPick={setLanguage}
    />
  )
}
