import type { Look } from '../../shared/look'

let watching: ResizeObserver | null = null

/**
 * A turned picture has to reach into every corner, so it is drawn as long as the diagonal of what it
 * covers. For a picture that scrolls with the page that is the whole page, which a style sheet cannot
 * measure by itself: its length is handed over from here, and kept up to date.
 */
function measurePage(on: boolean) {
  const root = document.documentElement
  const page = document.getElementById('root')

  if (!on || !page) {
    watching?.disconnect()
    watching = null
    root.style.removeProperty('--backdrop-h')

    return
  }

  if (watching) return

  watching = new ResizeObserver(() => root.style.setProperty('--backdrop-h', `${page.offsetHeight}px`))
  watching.observe(page)
}

/** How far the background picture is turned, and the point its zoom goes towards (see backdrop.css). */
export function turnBackdrop(look: Look, set: (name: string, value: string | null) => void) {
  const turned = look.backgroundRotate !== 0
  const fills = look.backgroundFit !== 'tile'

  document.documentElement.toggleAttribute('data-backdrop-turned', turned)
  set('--backdrop-rotate', turned ? `${look.backgroundRotate}deg` : null)
  set('--backdrop-fx', turned && fills ? `${look.backgroundX - 50}%` : null)
  set('--backdrop-fy', turned && fills ? `${look.backgroundY - 50}%` : null)
  measurePage(turned && !look.backgroundFixed)
}

/** The same for the small picture in the settings: its turn and zoom as one transform. */
export function turnedTransform(look: Look): string {
  const fills = look.backgroundFit !== 'tile'
  const [x, y] = fills ? [look.backgroundX - 50, look.backgroundY - 50] : [0, 0]
  const zoom = fills ? look.backgroundZoom / 100 : 1

  return `rotate(${look.backgroundRotate}deg) translate(${x}%, ${y}%) scale(${zoom}) translate(${-x}%, ${-y}%)`
}
