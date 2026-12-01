// Languages for the pages clients see. The visitor's browser language is used when there is a
// translation for it, English otherwise; the choice in the header is remembered on their device.
import i18n from 'i18next'
import LanguageDetector from 'i18next-browser-languagedetector'
import { de } from './locales/de'
import { en } from './locales/en'

/** Every language on offer, by the name its speakers call it. */
export const LANGUAGES: Record<string, string> = { en: 'English', de: 'Deutsch' }

const STORAGE_KEY = 'language'
// The dashboard and the setup page are not translated yet, so they stay in English as a whole.
const english = /^\/(admin|setup)(\/|$)/.test(window.location.pathname)

void i18n.use(LanguageDetector).init({
  resources: { en: { translation: en }, de: { translation: de } },
  lng: english ? 'en' : undefined,
  fallbackLng: 'en',
  supportedLngs: Object.keys(LANGUAGES),
  load: 'languageOnly',
  interpolation: { escapeValue: false }, // React escapes text itself
  detection: { order: ['localStorage', 'navigator'], lookupLocalStorage: STORAGE_KEY, caches: [] },
  initAsync: false,
})

export const language = (): string => i18n.resolvedLanguage ?? 'en'
document.documentElement.lang = language()

/** The text for a key such as "home.hero.open", in the visitor's language. */
export const t = (key: string, values?: Record<string, unknown>): string => i18n.t(key, values ?? {})

/** Remembers the choice and loads the page again in that language. */
export function setLanguage(next: string) {
  try {
    localStorage.setItem(STORAGE_KEY, next)
  } catch {
    // Private browsing may refuse storage; the language then follows the browser.
  }
  window.location.reload()
}
