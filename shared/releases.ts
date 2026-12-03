/** One published version of Kommi. */
export interface Release {
  version: string
  date: string | null
  /** Written in Markdown. */
  notes: string
  url: string
}

export interface Changelog {
  /** The version this site runs. */
  current: string
  /** The newest version, when this site does not have it yet. */
  update: string | null
  /** Newest first; null when GitHub could not be reached. */
  releases: Release[] | null
}
