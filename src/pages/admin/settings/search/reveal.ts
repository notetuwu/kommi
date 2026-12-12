/** How long to keep looking for a card that loads its data first. */
const PATIENCE = 3000
/** How long a found card stays marked. */
const MARKED = 1800

/** The card on the Settings page whose heading reads `title`, if it is showing. */
function findCard(title: string) {
  const headings = document.querySelectorAll<HTMLElement>('.settings-layout .card h3')
  const wanted = title.trim().toLowerCase()

  for (const heading of headings) {
    if (heading.textContent?.trim().toLowerCase() === wanted) return heading.closest<HTMLElement>('.card')
  }

  return null
}

function mark(card: HTMLElement, scroll: boolean) {
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches

  card.classList.remove('search-found')
  void card.offsetWidth
  card.classList.add('search-found')
  if (scroll) card.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'start' })
  window.setTimeout(() => card.classList.remove('search-found'), MARKED)
}

/**
 * Scrolls to the card with this heading and marks it for a moment. The tab may only just have been opened, and
 * some cards show once their data has loaded, so it keeps looking for a short while. Without `scroll` the
 * card is only marked. Returns a way to stop looking.
 */
export function revealCard(title: string, scroll = true): () => void {
  const started = performance.now()
  let frame = 0

  const look = () => {
    const card = findCard(title)
    if (card) return mark(card, scroll)

    if (performance.now() - started < PATIENCE) frame = requestAnimationFrame(look)
  }

  frame = requestAnimationFrame(look)

  return () => cancelAnimationFrame(frame)
}
