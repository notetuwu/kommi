import type { SiteSettings } from '../shared/types'
import { readableOn } from './lib'

export const backdropUrl = (key: string) => `/api/public/background/${key}`

const CORNERS = { sharp: ['4px', '3px'], soft: ['14px', '10px'], round: ['22px', '15px'] }

/** True when a colour is dark enough that light text belongs on it. */
const isDark = (hex: string) => readableOn(hex) === '#ffffff'

/** Puts the site's look onto the page: colours, shapes, lettering and the background picture. */
export function applyLook({ accent, look }: Pick<SiteSettings, 'accent' | 'look'>) {
  const root = document.documentElement
  const set = (name: string, value: string | null) => (value === null ? root.style.removeProperty(name) : root.style.setProperty(name, value))

  set('--accent', accent)
  set('--on-accent', readableOn(accent))
  set('--radius', CORNERS[look.corners][0])
  set('--radius-sm', CORNERS[look.corners][1])
  set('--display', look.headings === 'sans' ? 'var(--font)' : null)

  // Remembered so other parts (the light/dark switch) know whether the visitor has a choice.
  root.dataset.look = look.scheme
  const custom = look.scheme === 'custom'
  set('--bg', custom ? look.background : null)
  set('--surface', custom ? look.surface : null)
  set('--ink', custom ? look.ink : null)
  if (custom) root.dataset.theme = isDark(look.background) ? 'dark' : 'light'
  else if (look.scheme !== 'auto') root.dataset.theme = look.scheme
  else {
    const saved = localStorage.getItem('theme')
    if (saved === 'light' || saved === 'dark') root.dataset.theme = saved
    else delete root.dataset.theme
  }

  set('--backdrop', look.backgroundImage ? `url("${backdropUrl(look.backgroundImage)}")` : null)
  set('--backdrop-size', look.backgroundFit === 'tile' ? 'auto' : 'cover')
  set('--backdrop-repeat', look.backgroundFit === 'tile' ? 'repeat' : 'no-repeat')
  set('--backdrop-attachment', look.backgroundFixed ? 'fixed' : 'absolute')
  set('--veil', String(look.veil / 100))
  set('--panel', look.backgroundImage ? `color-mix(in srgb, var(--surface) ${look.panelOpacity}%, transparent)` : null)
  // The middle of the page, where the text is, always gets enough of the page colour to stay readable.
  set('--column', look.backgroundImage ? `color-mix(in srgb, var(--bg) ${Math.max(look.veil, Math.min(90, look.panelOpacity - 6))}%, transparent)` : null)
  set('--panel-blur', look.backgroundImage && look.panelBlur && look.panelOpacity < 100 ? 'blur(14px)' : null)
}

/** Shows the background picture while a public page is open. The dashboard stays plain. */
export function showBackdrop(on: boolean) {
  document.body.classList.toggle('has-backdrop', on)
}
