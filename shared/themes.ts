import { cleanLook, DEFAULT_LOOK, type Look } from './look'

/** A set of colours for light and dark mode under a name: the ready-made looks, and the ones an artist saved. */
export interface Theme {
  name: string
  accent: string
  look: Pick<Look, 'colours' | 'light' | 'dark' | 'accentDark'>
}

export const MAX_THEMES = 12

const record = (value: unknown) => (value && typeof value === 'object' ? value : {}) as Record<string, unknown>

/** Whatever was sent, as a valid list of saved themes. Entries without a name or accent are dropped. */
export function cleanThemes(input: unknown): Theme[] {
  const themes: Theme[] = []
  for (const entry of Array.isArray(input) ? input : []) {
    const data = record(entry)
    const name = typeof data.name === 'string' ? data.name.replace(/\s+/g, ' ').trim().slice(0, 30) : ''
    const accent = typeof data.accent === 'string' && /^#[0-9a-fA-F]{6}$/.test(data.accent) ? data.accent : ''
    if (!name || !accent || themes.some((theme) => theme.name.toLowerCase() === name.toLowerCase())) continue
    const { colours, light, dark, accentDark } = cleanLook(data.look, DEFAULT_LOOK)

    themes.push({ name, accent: accent.toLowerCase(), look: { colours, light, dark, accentDark } })
  }

  return themes.slice(0, MAX_THEMES)
}
