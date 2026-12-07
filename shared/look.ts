import { type AboutLayout, cleanAbout, DEFAULT_ABOUT } from './about'

/** Page, panel and text colour of one mode. The shades in between are worked out from these. */
export interface Palette {
  background: string
  surface: string
  ink: string
  /** Text that stands out: links and whatever is picked. '' works it out from the accent, readable on the panels. */
  link: string
  /** Quieter text, such as hints. '' works it out from the text and panel colours. */
  muted: string
  /** Borders and dividers. '' works them out from the text and panel colours. */
  line: string
  /** The wash of colour at the top of the home page. '' uses the accent, with a touch of warm orange beside it. */
  glow: string
}

export type Mode = 'light' | 'dark'

/** How the site looks: colours, shapes, lettering and the picture behind the pages. */
export interface Look {
  /** auto: light or dark after the visitor's device, with a switch in the header. light / dark: always that one. */
  scheme: 'auto' | Mode
  /** standard: the built-in light and dark colours. custom: the two palettes below. */
  colours: 'standard' | 'custom'
  light: Palette
  dark: Palette
  /** Accent colour in dark mode with custom colours. '' uses the same accent as in light mode. */
  accentDark: string
  headings: 'serif' | 'sans' | 'rounded'
  corners: 'sharp' | 'soft' | 'round'
  /** pill: fully rounded buttons. match: buttons follow the corners. */
  buttons: 'pill' | 'match'
  /** How much panels lift off the page. */
  panels: 'flat' | 'soft' | 'raised'
  /** The soft glow of colour at the top of the home page. */
  heroGlow: boolean
  /**
   * Keys of the uploaded background pictures, '' when there is none. Set by uploading, not by saving settings.
   * Where only one of the two exists, it is used in both modes.
   */
  backgroundImage: string
  backgroundImageDark: string
  /** Key of the uploaded app icon (the small picture in the browser tab and on a phone's home screen), '' for the built-in one. Set by uploading. */
  icon: string
  /** The icon was uploaded as a moving GIF, and is kept as one beside its still picture. Set by uploading. */
  iconAnimated: boolean
  backgroundFit: 'cover' | 'tile'
  /** Which part of a picture that fills the screen is kept in view, in percent from its left and from its top. */
  backgroundX: number
  backgroundY: number
  /** How far a picture that fills the screen is zoomed in, in percent: 100 shows as much of it as fits. */
  backgroundZoom: number
  /**
   * The column of page colour down the middle, which the page's contents sit on. soft: fades out at its
   * sides. straight: clean edges from top to bottom. floating: a rounded panel with room around it.
   * none: no column, only the panels themselves.
   */
  column: 'soft' | 'straight' | 'floating' | 'none'
  /** A line along the column's edges: none, down its two sides, or all the way round. */
  columnLine: 'none' | 'sides' | 'around'
  /** The picture stays in place while the page scrolls over it. */
  backgroundFixed: boolean
  about: AboutLayout
  /** How much of the page colour is laid over the picture, in percent (0 shows it as it is). */
  veil: number
  /** How solid the panels are, in percent (100 hides the picture behind them completely). */
  panelOpacity: number
  /** Panels blur what is behind them, like frosted glass. */
  panelBlur: boolean
}

/** The built-in colours (the same values as in src/styles/base/tokens.css), where custom colours start from. */
const WORKED_OUT = { link: '', muted: '', line: '', glow: '' }

export const STANDARD_LIGHT: Palette = { background: '#faf7f3', surface: '#ffffff', ink: '#1f1a24', ...WORKED_OUT }
export const STANDARD_DARK: Palette = { background: '#151218', surface: '#1e1a23', ink: '#f2edf5', ...WORKED_OUT }

export const DEFAULT_LOOK: Look = {
  scheme: 'auto',
  colours: 'standard',
  light: STANDARD_LIGHT,
  dark: STANDARD_DARK,
  accentDark: '',
  headings: 'serif',
  corners: 'soft',
  buttons: 'pill',
  panels: 'soft',
  heroGlow: true,
  backgroundImage: '',
  backgroundImageDark: '',
  icon: '',
  iconAnimated: false,
  backgroundFit: 'cover',
  backgroundX: 50,
  backgroundY: 0,
  backgroundZoom: 100,
  column: 'soft',
  columnLine: 'none',
  backgroundFixed: true,
  about: DEFAULT_ABOUT,
  veil: 40,
  panelOpacity: 92,
  panelBlur: true,
}

const HEX = /^#[0-9a-fA-F]{6}$/
const KEY = /^[a-f0-9]{16}$/
const oneOf = <T extends string>(value: unknown, options: readonly T[], fallback: T): T =>
  options.includes(value as T) ? (value as T) : fallback
const hex = (value: unknown, fallback: string) =>
  typeof value === 'string' && HEX.test(value) ? value.toLowerCase() : fallback
/** A colour that may also be left to be worked out (''). */
const hexOrNone = (value: unknown, fallback: string) => (value === '' ? '' : hex(value, fallback))
const flag = (value: unknown, fallback: boolean) => (typeof value === 'boolean' ? value : fallback)
const percent = (value: unknown, min: number, max: number, fallback: number) =>
  typeof value === 'number' && Number.isFinite(value) ? Math.round(Math.min(max, Math.max(min, value))) : fallback
const record = (value: unknown) => (value && typeof value === 'object' ? value : {}) as Record<string, unknown>

function palette(input: unknown, current: Palette): Palette {
  const data = record(input)
  return {
    background: hex(data.background, current.background),
    surface: hex(data.surface, current.surface),
    ink: hex(data.ink, current.ink),
    link: hexOrNone(data.link, current.link),
    muted: hexOrNone(data.muted, current.muted),
    line: hexOrNone(data.line, current.line),
    glow: hexOrNone(data.glow, current.glow),
  }
}

/** Whatever was sent, turned into a valid look. The background pictures and the app icon are kept as they are. */
export function cleanLook(input: unknown, current: Look): Look {
  const data = record(input)
  return {
    scheme: oneOf(data.scheme, ['auto', 'light', 'dark'] as const, current.scheme),
    colours: oneOf(data.colours, ['standard', 'custom'] as const, current.colours),
    light: palette(data.light, current.light),
    dark: palette(data.dark, current.dark),
    accentDark: hexOrNone(data.accentDark, current.accentDark),
    headings: oneOf(data.headings, ['serif', 'sans', 'rounded'] as const, current.headings),
    corners: oneOf(data.corners, ['sharp', 'soft', 'round'] as const, current.corners),
    buttons: oneOf(data.buttons, ['pill', 'match'] as const, current.buttons),
    panels: oneOf(data.panels, ['flat', 'soft', 'raised'] as const, current.panels),
    heroGlow: flag(data.heroGlow, current.heroGlow),
    backgroundImage: current.backgroundImage,
    backgroundImageDark: current.backgroundImageDark,
    icon: current.icon,
    iconAnimated: current.iconAnimated,
    backgroundFit: oneOf(data.backgroundFit, ['cover', 'tile'] as const, current.backgroundFit),
    backgroundX: percent(data.backgroundX, 0, 100, current.backgroundX),
    backgroundY: percent(data.backgroundY, 0, 100, current.backgroundY),
    backgroundZoom: percent(data.backgroundZoom, 100, 300, current.backgroundZoom),
    column: oneOf(data.column, ['soft', 'straight', 'floating', 'none'] as const, current.column),
    columnLine: oneOf(data.columnLine, ['none', 'sides', 'around'] as const, current.columnLine),
    backgroundFixed: flag(data.backgroundFixed, current.backgroundFixed),
    about: cleanAbout(data.about, current.about),
    veil: percent(data.veil, 0, 95, current.veil),
    panelOpacity: percent(data.panelOpacity, 40, 100, current.panelOpacity),
    panelBlur: flag(data.panelBlur, current.panelBlur),
  }
}

/** True for a colour dark enough that light text belongs on it. */
function isDark(colour: string): boolean {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(colour.slice(i, i + 2), 16))
  return (r * 299 + g * 587 + b * 114) / 1000 < 128
}

/**
 * The look as it was stored, which may come from an older version. Earlier, custom colours were one
 * set for everyone (scheme 'custom'); that set becomes the palette of the mode it belongs to.
 */
export function storedLook(stored: unknown): Look {
  let data = record(stored)
  if (data.scheme === 'custom') {
    const old = palette(data, STANDARD_LIGHT)
    const mode: Mode = isDark(old.background) ? 'dark' : 'light'
    data = { ...data, scheme: mode, colours: 'custom', [mode]: old }
  }

  const key = (value: unknown) => (typeof value === 'string' && KEY.test(value) ? value : '')

  return {
    ...cleanLook(data, DEFAULT_LOOK),
    backgroundImage: key(data.backgroundImage),
    backgroundImageDark: key(data.backgroundImageDark),
    icon: key(data.icon),
    iconAnimated: data.iconAnimated === true && !!key(data.icon),
  }
}
