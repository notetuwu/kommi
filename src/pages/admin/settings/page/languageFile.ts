import { de } from '../../../../locales/de'
import { en } from '../../../../locales/en'

/** The languages a new translation can start from. */
export const STARTS = { en: { name: 'English', texts: en }, de: { name: 'Deutsch', texts: de } }

/** What a language file holds: its name and code (filled in by whoever translates it), and the texts. */
export interface LanguageFile {
  name: string
  code: string
  texts: unknown
}

/** Saves a language file to the computer. */
export function downloadLanguage(file: LanguageFile, fileName: string) {
  const blob = new Blob([`${JSON.stringify(file, null, 2)}\n`], { type: 'application/json' })
  const link = document.createElement('a')

  link.href = URL.createObjectURL(blob)
  link.download = fileName
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 1000)
}

/** Reads a language file someone uploads. A file of only the texts works too. */
export async function readLanguage(file: File): Promise<LanguageFile | null> {
  try {
    const data = JSON.parse(await file.text()) as Record<string, unknown>
    if (!data || typeof data !== 'object') return null
    const wrapped = data.texts && typeof data.texts === 'object'

    return {
      name: typeof data.name === 'string' ? data.name : '',
      code: typeof data.code === 'string' ? data.code : '',
      texts: wrapped ? data.texts : data,
    }
  } catch {
    return null
  }
}
