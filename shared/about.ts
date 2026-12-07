/** Where the "about you" text sits on the home page, and how. */
export interface AboutLayout {
  /** hero: under the tagline at the top. below: a section of its own under the top. end: after the offers and reviews. */
  place: 'hero' | 'below' | 'end'
  /** narrow: a column that is easy to read. wide: as wide as the rest of the page. */
  width: 'narrow' | 'wide'
  align: 'left' | 'center'
  /** Shown in a panel, like the commission types. */
  panel: boolean
}

export const DEFAULT_ABOUT: AboutLayout = { place: 'below', width: 'narrow', align: 'left', panel: false }

/** Whatever was sent, as a valid layout; anything odd keeps the value it had. */
export function cleanAbout(input: unknown, current: AboutLayout): AboutLayout {
  const data = (input && typeof input === 'object' ? input : {}) as Record<string, unknown>
  const oneOf = <T extends string>(value: unknown, options: readonly T[], fallback: T): T =>
    options.includes(value as T) ? (value as T) : fallback

  return {
    place: oneOf(data.place, ['hero', 'below', 'end'] as const, current.place),
    width: oneOf(data.width, ['narrow', 'wide'] as const, current.width),
    align: oneOf(data.align, ['left', 'center'] as const, current.align),
    panel: typeof data.panel === 'boolean' ? data.panel : current.panel,
  }
}
