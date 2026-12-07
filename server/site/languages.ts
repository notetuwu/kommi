import { cleanTexts, type LanguageInfo, type LanguageSummary } from '../../shared/types'
import { en } from '../../src/locales/en'
import { db } from '../core/db'
import type { Row } from '../core/http'

interface Stored extends LanguageSummary {
  texts: Record<string, unknown>
}

function stored(): Stored[] {
  const row = db.prepare("SELECT value FROM settings WHERE key = 'languages'").get() as Row | undefined
  try {
    const list = row ? JSON.parse(row.value) : []
    return Array.isArray(list) ? (list as Stored[]) : []
  } catch {
    return []
  }
}

const keep = (list: Stored[]) =>
  db
    .prepare(
      "INSERT INTO settings (key, value) VALUES ('languages', ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value",
    )
    .run(JSON.stringify(list))

/** The added languages, for the language menu. */
export const languageNames = (): LanguageInfo[] => stored().map(({ code, name }) => ({ code, name }))

/** The added languages with how much of each is translated, for Settings. */
export const languageSummaries = (): LanguageSummary[] =>
  stored().map(({ code, name, filled, total }) => ({ code, name, filled, total }))

export const languageTexts = (code: string) => stored().find((l) => l.code === code)?.texts ?? null

/** Adds a language, or replaces its texts and name. Texts are checked against the English ones. */
export function saveLanguage(code: string, name: string, texts: unknown): LanguageSummary[] {
  const clean = cleanTexts(texts, en)
  const list = stored().filter((l) => l.code !== code)
  const at = stored().findIndex((l) => l.code === code)
  const next: Stored = { code, name, ...clean }
  if (at < 0) list.push(next)
  else list.splice(at, 0, next)

  keep(list)

  return languageSummaries()
}

export function removeLanguage(code: string): LanguageSummary[] {
  keep(stored().filter((l) => l.code !== code))
  return languageSummaries()
}
