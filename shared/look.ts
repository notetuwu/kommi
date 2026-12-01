/** How the site looks: colours, shapes, lettering and the picture behind the pages. */
export interface Look {
  /**
   * auto: light or dark after the visitor's device, with a switch in the header.
   * light / dark: always that one. custom: the three colours below, for everyone.
   */
  scheme: 'auto' | 'light' | 'dark' | 'custom'
  /** Page, panel and text colour. Only used with the custom scheme. */
  background: string
  surface: string
  ink: string
  headings: 'serif' | 'sans'
  corners: 'sharp' | 'soft' | 'round'
  /** Key of the uploaded background picture, '' when there is none. Set by uploading, not by saving settings. */
  backgroundImage: string
  backgroundFit: 'cover' | 'tile'
  /** The picture stays in place while the page scrolls over it. */
  backgroundFixed: boolean
  /** How much of the page colour is laid over the picture, in percent (0 shows it as it is). */
  veil: number
  /** How solid the panels are, in percent (100 hides the picture behind them completely). */
  panelOpacity: number
  /** Panels blur what is behind them, like frosted glass. */
  panelBlur: boolean
}

export const DEFAULT_LOOK: Look = {
  scheme: 'auto',
  background: '#faf7f3',
  surface: '#ffffff',
  ink: '#1f1a24',
  headings: 'serif',
  corners: 'soft',
  backgroundImage: '',
  backgroundFit: 'cover',
  backgroundFixed: true,
  veil: 40,
  panelOpacity: 92,
  panelBlur: true,
}

const HEX = /^#[0-9a-fA-F]{6}$/
const oneOf = <T extends string>(value: unknown, options: readonly T[], fallback: T): T => (options.includes(value as T) ? (value as T) : fallback)
const hex = (value: unknown, fallback: string) => (typeof value === 'string' && HEX.test(value) ? value.toLowerCase() : fallback)
const percent = (value: unknown, min: number, max: number, fallback: number) =>
  typeof value === 'number' && Number.isFinite(value) ? Math.round(Math.min(max, Math.max(min, value))) : fallback

/** Whatever was sent, turned into a valid look. The background picture is kept as it is. */
export function cleanLook(input: unknown, current: Look): Look {
  const data = (input && typeof input === 'object' ? input : {}) as Record<string, unknown>
  return {
    scheme: oneOf(data.scheme, ['auto', 'light', 'dark', 'custom'] as const, current.scheme),
    background: hex(data.background, current.background),
    surface: hex(data.surface, current.surface),
    ink: hex(data.ink, current.ink),
    headings: oneOf(data.headings, ['serif', 'sans'] as const, current.headings),
    corners: oneOf(data.corners, ['sharp', 'soft', 'round'] as const, current.corners),
    backgroundImage: current.backgroundImage,
    backgroundFit: oneOf(data.backgroundFit, ['cover', 'tile'] as const, current.backgroundFit),
    backgroundFixed: typeof data.backgroundFixed === 'boolean' ? data.backgroundFixed : current.backgroundFixed,
    veil: percent(data.veil, 0, 95, current.veil),
    panelOpacity: percent(data.panelOpacity, 40, 100, current.panelOpacity),
    panelBlur: typeof data.panelBlur === 'boolean' ? data.panelBlur : current.panelBlur,
  }
}
