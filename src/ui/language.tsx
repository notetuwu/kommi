import { Languages } from 'lucide-react'
import { LANGUAGES, language, setLanguage, t } from '../i18n'

/** Lets a visitor read the site in another language. Hidden while there is only one. */
export function LanguagePicker() {
  const codes = Object.keys(LANGUAGES)
  if (codes.length < 2) return null
  return (
    <label className="language-picker" title={t('common.nav.language')}>
      <Languages />
      <select value={language()} onChange={(e) => setLanguage(e.target.value)} aria-label={t('common.nav.language')}>
        {codes.map((code) => (
          <option key={code} value={code}>
            {LANGUAGES[code]}
          </option>
        ))}
      </select>
    </label>
  )
}
