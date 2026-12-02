// Languages for the pages clients see. The visitor's browser language is used when there is a
// translation for it, English otherwise; the choice in the header is remembered on their device.
import i18n from 'i18next'
import LanguageDetector from 'i18next-browser-languagedetector'
import { useLayoutEffect, useSyncExternalStore } from 'react'
import { de } from './locales/de'
import { en } from './locales/en'

/** Every language on offer, by the name its speakers call it. */
export const LANGUAGES: Record<string, string> = { en: 'English', de: 'Deutsch' }

const STORAGE_KEY = 'language'
// The dashboard and the setup page are not translated yet, so they stay in English as a whole.
const isEnglish = (path: string) => /^\/(admin|setup)(\/|$)/.test(path)

void i18n.use(LanguageDetector).init({
  resources: { en: { translation: en }, de: { translation: de } },
  lng: isEnglish(window.location.pathname) ? 'en' : undefined,
  fallbackLng: 'en',
  supportedLngs: Object.keys(LANGUAGES),
  load: 'languageOnly',
  interpolation: { escapeValue: false }, // React escapes text itself
  detection: { order: ['localStorage', 'navigator'], lookupLocalStorage: STORAGE_KEY, caches: [] },
  initAsync: false,
})

export const language = (): string => i18n.resolvedLanguage ?? 'en'
const markPage = () => {
  document.documentElement.lang = language()
}
markPage()
i18n.on('languageChanged', markPage)

/** The text for a key such as "home.hero.open", in the visitor's language. */
export const t = (key: string, values?: Record<string, unknown>): string => i18n.t(key, values ?? {})

/** Remembers the choice and shows every text in that language. */
export function setLanguage(next: string) {
  try {
    localStorage.setItem(STORAGE_KEY, next)
  } catch {
    // Private browsing may refuse storage; the language then follows the browser next time.
  }
  void i18n.changeLanguage(next)
}

const onLanguageChange = (changed: () => void) => {
  i18n.on('languageChanged', changed)
  return () => i18n.off('languageChanged', changed)
}

/**
 * Draws a component, and everything inside it, again when the language changes. Used once, around all
 * pages. Moving between the dashboard and the public pages switches between English and the visitor's language.
 */
export function useLanguage(path: string) {
  const english = isEnglish(path)
  useLayoutEffect(() => {
    // Without a language, i18next works out the visitor's own again.
    void i18n.changeLanguage(english ? 'en' : undefined)
  }, [english])
  return useSyncExternalStore(onLanguageChange, language)
}
