/* Languages an artist adds by uploading a translated copy of the site's texts. */

export interface LanguageInfo {
  /** As in a browser's language setting: "fr", "pt-br". */
  code: string
  /** In the language itself: "Français". */
  name: string
}

export interface LanguageSummary extends LanguageInfo {
  /** How many of the texts are translated; the rest show in English. */
  filled: number
  total: number
}

export const MAX_LANGUAGES = 6
/** The languages that come with the site, which an upload cannot replace. */
export const BUILT_IN_LANGUAGES = ['en', 'de']
export const isLanguageCode = (code: string) => /^[a-z]{2,3}(-[a-z0-9]{2,8})?$/.test(code)

type Tree = { [key: string]: string | Tree }

/**
 * The texts of an uploaded file, shaped like the English ones: only texts English has are kept, each a
 * string of reasonable length. Says how many of the English texts it covers.
 */
export function cleanTexts(input: unknown, english: Tree): { texts: Tree; filled: number; total: number } {
  let filled = 0
  let total = 0
  const walk = (given: unknown, model: Tree): Tree => {
    const source = (given && typeof given === 'object' ? given : {}) as Record<string, unknown>
    const out: Tree = {}
    for (const [key, value] of Object.entries(model)) {
      if (typeof value === 'string') {
        total++
        const text = source[key]
        if (typeof text === 'string' && text.trim()) {
          out[key] = text.slice(0, 2000)
          filled++
        }
      } else {
        const branch = walk(source[key], value)
        if (Object.keys(branch).length) out[key] = branch
      }
    }

    return out
  }

  return { texts: walk(input, english), filled, total }
}
