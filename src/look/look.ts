import { type Mode, type SiteSettings, STANDARD_DARK, STANDARD_LIGHT } from '../../shared/types'
import { readableOn } from '../lib'
import { linkColour, quietColour } from './contrast'
import { lettering } from './fonts'
import { turnBackdrop } from './turned'

export const backdropUrl = (key: string) => `/api/public/background/${key}`
/** The uploaded app icon, or the built-in one where there is none. */
export const iconUrl = (key: string, moving = false) =>
  key ? `/api/public/icon/${key}${moving ? '/moving' : ''}` : '/favicon.svg'

/** Points the browser tab and "add to home screen" at the site's icon. */
function showIcon(key: string, moving: boolean) {
  const link = (rel: string) => {
    let el = document.head.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`)
    if (!el) {
      el = document.createElement('link')
      el.rel = rel
      document.head.append(el)
    }

    return el
  }

  const icon = link('icon')
  // A moving icon moves where the browser shows that (Firefox); elsewhere its first frame is shown.
  if (icon.getAttribute('href') !== iconUrl(key, moving)) {
    const uploaded = moving ? 'image/gif' : 'image/png'
    icon.type = key ? uploaded : 'image/svg+xml'
    icon.href = iconUrl(key, moving)
  }

  // Phones want a PNG for the home screen; without an upload they make their own from the page.
  if (key) link('apple-touch-icon').href = iconUrl(key)
  else document.head.querySelector('link[rel="apple-touch-icon"]')?.remove()
}

const CORNERS = { sharp: ['4px', '3px'], soft: ['14px', '10px'], round: ['22px', '15px'] }
const PANELS = { flat: 'none', soft: null, raised: 'var(--shadow)' }

/** Sent on the window whenever the page changes between light and dark. */
export const THEME_EVENT = 'themechange'

/** The mode the page is drawn in right now. */
export const currentTheme = (): Mode => {
  const chosen = document.documentElement.dataset.theme
  return chosen === 'dark' || (chosen !== 'light' && window.matchMedia('(prefers-color-scheme: dark)').matches)
    ? 'dark'
    : 'light'
}

/** Switches this device to light or dark and remembers it. */
export function chooseTheme(mode: Mode) {
  document.documentElement.dataset.theme = mode

  try {
    localStorage.setItem('theme', mode)
  } catch {
    // Private browsing may refuse storage; the switch still works for this visit.
  }

  window.dispatchEvent(new Event(THEME_EVENT))
}

/**
 * Puts the site's look onto the page: colours, shapes, lettering and the background picture.
 * Colours and pictures are handed over for both modes at once (--l-... and --d-...); the style
 * sheet (look.css) picks the pair that fits the mode, so switching needs nothing from here.
 */
export function applyLook({ accent, look }: Pick<SiteSettings, 'accent' | 'look'>) {
  const root = document.documentElement
  const set = (name: string, value: string | null) =>
    value === null ? root.style.removeProperty(name) : root.style.setProperty(name, value)
  const custom = look.colours === 'custom'

  const accentDark = (custom && look.accentDark) || accent

  set('--l-accent', accent)
  set('--l-on-accent', readableOn(accent))
  set('--d-accent', accentDark)
  set('--d-on-accent', readableOn(accentDark))

  root.dataset.colours = look.colours

  for (const [prefix, palette] of [
    ['--l', look.light],
    ['--d', look.dark],
  ] as const) {
    set(`${prefix}-bg`, custom ? palette.background : null)
    set(`${prefix}-surface`, custom ? palette.surface : null)
    set(`${prefix}-ink`, custom ? palette.ink : null)
    set(`${prefix}-muted`, custom ? palette.muted || quietColour(palette) : null)
    set(`${prefix}-line`, (custom && palette.line) || null)
    set(`${prefix}-glow`, (custom && palette.glow) || null)
  }

  // Links and picked items: the artist's own colour, or the accent made readable on these panels.
  const light = custom ? look.light : STANDARD_LIGHT
  const dark = custom ? look.dark : STANDARD_DARK

  set('--l-accent-ink', light.link || linkColour(accent, light, 'light'))
  set('--d-accent-ink', dark.link || linkColour(accentDark, dark, 'dark'))

  set('--radius', CORNERS[look.corners][0])
  set('--radius-sm', CORNERS[look.corners][1])
  set('--pill', look.buttons === 'match' ? 'var(--radius-sm)' : null)
  const fonts = lettering(look)

  set('--display', fonts.display)
  set('--font', fonts.font)
  set('--card-shadow', PANELS[look.panels])
  root.dataset.glow = look.heroGlow ? 'on' : 'off'

  // Remembered so other parts (the light/dark switch) know whether the visitor has a choice.
  root.dataset.look = look.scheme

  if (look.scheme !== 'auto') root.dataset.theme = look.scheme
  else {
    const saved = localStorage.getItem('theme')
    if (saved === 'light' || saved === 'dark') root.dataset.theme = saved
    else delete root.dataset.theme
  }

  // Afterwards, not now: this can run while the page is being drawn.
  queueMicrotask(() => window.dispatchEvent(new Event(THEME_EVENT)))

  showIcon(look.icon, look.iconAnimated)

  // One picture alone is used in both modes.
  const picture = (key: string) => (key ? `url("${backdropUrl(key)}")` : null)
  const any = !!(look.backgroundImage || look.backgroundImageDark)

  set('--l-backdrop', picture(look.backgroundImage || look.backgroundImageDark))
  set('--d-backdrop', picture(look.backgroundImageDark || look.backgroundImage))
  set('--backdrop-size', look.backgroundFit === 'tile' ? 'auto' : 'cover')
  set('--backdrop-position', look.backgroundFit === 'tile' ? null : `${look.backgroundX}% ${look.backgroundY}%`)
  set(
    '--backdrop-zoom',
    look.backgroundFit === 'tile' || look.backgroundZoom === 100 ? null : String(look.backgroundZoom / 100),
  )
  turnBackdrop(look, set)
  root.dataset.column = look.column
  root.dataset.columnLine = look.columnLine
  set('--backdrop-repeat', look.backgroundFit === 'tile' ? 'repeat' : 'no-repeat')
  set('--backdrop-attachment', look.backgroundFixed ? 'fixed' : 'absolute')
  set('--veil', String(look.veil / 100))
  set('--panel', any ? `color-mix(in srgb, var(--surface) ${look.panelOpacity}%, transparent)` : null)

  // The middle of the page, where the text is, always gets enough of the page colour to stay readable.
  set(
    '--column',
    any
      ? `color-mix(in srgb, var(--bg) ${Math.max(look.veil, Math.min(90, look.panelOpacity - 6))}%, transparent)`
      : null,
  )

  set('--panel-blur', any && look.panelBlur && look.panelOpacity < 100 ? 'blur(14px)' : null)
}

/** Shows the background picture while a public page is open. The dashboard stays plain. */
export function showBackdrop(on: boolean) {
  document.body.classList.toggle('has-backdrop', on)
}
