/* Where the circles go on a loyalty card. */

/** The card's shape, as on a bank card. Positions below are in these units. */
export const CARD = { width: 1000, height: 625 }

export interface Spot {
  x: number
  y: number
  r: number
}

/**
 * Where each circle sits on a card of `size` points, row by row, the last row centred. The card's
 * picture, the template for drawing one and the page all use this, so they always line up.
 */
export function stampSpots(size: number, showName: boolean): Spot[] {
  const top = showName ? 215 : 70
  const area = { left: 60, width: CARD.width - 120, top, height: CARD.height - 50 - top }
  const rows = rowsFor(size)
  const columns = Math.ceil(size / rows)
  const cell = { width: area.width / columns, height: area.height / rows }
  const r = Math.min(cell.width, cell.height) * 0.36

  return Array.from({ length: size }, (_, at) => {
    const row = Math.floor(at / columns)
    const inRow = Math.min(columns, size - row * columns)
    const shift = ((columns - inRow) * cell.width) / 2

    return {
      x: area.left + shift + cell.width * ((at % columns) + 0.5),
      y: area.top + cell.height * (row + 0.5),
      r,
    }
  })
}

function rowsFor(size: number): number {
  if (size <= 5) return 1
  if (size <= 12) return 2
  if (size <= 20) return 3

  return 4
}
