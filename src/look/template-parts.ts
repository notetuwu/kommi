/* The pieces the background template is drawn with: the stripes that mean "covered", and its labels. */

const FONT = '"Segoe UI", system-ui, sans-serif'

/** Diagonal stripes: the sign for "the page covers this". */
export function stripes(context: CanvasRenderingContext2D): CanvasPattern {
  const tile = document.createElement('canvas')
  tile.width = 40
  tile.height = 40
  const draw = tile.getContext('2d')
  if (!draw) throw new Error('This browser cannot draw pictures.')

  draw.fillStyle = '#e8e3ee'
  draw.fillRect(0, 0, 40, 40)
  draw.strokeStyle = '#d6cee2'
  draw.lineWidth = 9
  for (const shift of [-40, 0, 40]) {
    draw.beginPath()
    draw.moveTo(shift, 40)
    draw.lineTo(shift + 40, 0)
    draw.stroke()
  }

  const pattern = context.createPattern(tile, 'repeat')
  if (!pattern) throw new Error('This browser cannot draw pictures.')
  return pattern
}

interface Label {
  x: number
  y: number
  colour: string
  /** The height of the first line; the lines under it are half that. */
  size: number
  lines: string[]
}

/**
 * Lines of text centred on a point, the first one large, on a plate of their own so that the outlines
 * drawn underneath do not run through the words.
 */
export function label(context: CanvasRenderingContext2D, { x, y, colour, size, lines }: Label) {
  const small = Math.max(26, size / 2)
  const step = small * 1.45
  const fonts = lines.map((_, row) => (row === 0 ? `600 ${size}px ${FONT}` : `400 ${small}px ${FONT}`))

  context.textAlign = 'center'
  const width = Math.max(
    ...lines.map((line, row) => {
      context.font = fonts[row]
      return context.measureText(line).width
    }),
  )

  context.fillStyle = '#f4f1f8e6'
  context.beginPath()
  context.roundRect(x - width / 2 - 28, y - size - 14, width + 56, size + 28 + (lines.length - 1) * step + 10, 18)
  context.fill()

  context.fillStyle = colour
  lines.forEach((line, row) => {
    context.font = fonts[row]
    context.fillText(line, x, row === 0 ? y : y + 16 + row * step)
  })
}
