import { useEffect } from 'react'
import type { LanguageInfo } from '../shared/types'
import { addLanguage, inDashboard, LANGUAGES, setLanguage, wantedLanguages } from './i18n'

const loaded = new Set<string>()

async function load(code: string): Promise<boolean> {
  if (loaded.has(code)) return true

  try {
    const res = await fetch(`/api/public/languages/${encodeURIComponent(code)}`)
    if (!res.ok) return false
    addLanguage(code, await res.json())
    loaded.add(code)

    return true
  } catch {
    return false
  }
}

/** Switches to a language, fetching an added one first. */
export async function chooseLanguage(code: string) {
  if (!(code in LANGUAGES) && !(await load(code))) return
  setLanguage(code)
}

/**
 * On the public pages: when the visitor picked an added language before, or their browser asks for one,
 * fetches it and switches to it. Built-in languages are there from the start.
 */
export function useAddedLanguages(languages: LanguageInfo[]) {
  const codes = languages.map((l) => l.code).join(',')
  useEffect(() => {
    if (!codes || inDashboard()) return
    const offered = codes.split(',')
    for (const wanted of wantedLanguages()) {
      const match = offered.find((code) => code === wanted || code === wanted.split('-')[0])
      if (wanted.split('-')[0] in LANGUAGES || wanted in LANGUAGES) return

      if (match) {
        void load(match).then((ok) => ok && setLanguage(match))
        return
      }
    }
  }, [codes])
}
