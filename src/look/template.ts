import type { Look } from '../../shared/look'
import { label, stripes } from './template-parts'

/* The guide an artist paints their background picture over. It is drawn from their own settings, so it
   marks where the page lies for the column they picked, and which part of the picture a phone shows. */

const WIDTH = 2560
const HEIGHT = 1440
/** The template stands for a screen 1920 wide, the most common size of a desktop screen. */
const SCALE = WIDTH / 1920
const HEADER = 64 * SCALE
const PAGE = 1200 * SCALE
const LEFT = (WIDTH - PAGE) / 2
/** A phone held upright, in the same units as the screen above. */
const PHONE = { width: 390, height: 844 }

const INK = '#2a2433'
const COVERED = '#8a78a8'
const SEEN = '#2f7a52'

const NAMES: Record<Look['column'], string> = {
  soft: 'a column with soft edges',
  straight: 'a straight column',
  floating: 'a floating page',
  none: 'no column',
}

/** The part of the screen the page lies on, as a path, for the column the artist picked. */
function pagePath(context: CanvasRenderingContext2D, column: Look['column']) {
  context.beginPath()
  if (column === 'floating') context.roundRect(LEFT, HEADER + 28 * SCALE, PAGE, HEIGHT, 18 * SCALE)
  else context.rect(LEFT, HEADER, PAGE, HEIGHT)
}

function draw(context: CanvasRenderingContext2D, look: Look) {
  const { column } = look
  const pattern = stripes(context)

  // Everything is visible until something covers it.
  context.fillStyle = '#f5fbf5'
  context.fillRect(0, 0, WIDTH, HEIGHT)

  // A soft column reaches a little further out and fades; it is drawn first, under the page itself.
  if (column === 'soft') {
    const reach = 72 * SCALE
    const fade = context.createLinearGradient(LEFT - reach, 0, LEFT + PAGE + reach, 0)
    const edge = (120 * SCALE) / (PAGE + reach * 2)
    fade.addColorStop(0, '#e8e3ee00')
    fade.addColorStop(edge, '#e8e3ee')
    fade.addColorStop(1 - edge, '#e8e3ee')
    fade.addColorStop(1, '#e8e3ee00')
    context.fillStyle = fade
    context.fillRect(LEFT - reach, HEADER, PAGE + reach * 2, HEIGHT)
  }

  // The page. Without a column only the panels cover the picture, so the stripes are faint.
  context.save()
  pagePath(context, column)
  context.globalAlpha = column === 'none' ? 0.45 : 1
  context.fillStyle = pattern
  context.fill()
  context.restore()

  context.setLineDash([22, 14])
  context.lineWidth = 4
  context.strokeStyle = COVERED
  pagePath(context, column)
  context.stroke()

  // The menu bar lets some of the picture through.
  context.save()
  context.globalAlpha = 0.7
  context.fillStyle = pattern
  context.fillRect(0, 0, WIDTH, HEADER)
  context.restore()
  context.setLineDash([])

  // The sides, which stay in view.
  context.strokeStyle = '#4a9a6a'
  context.lineWidth = 6
  for (const x of [0, LEFT + PAGE]) context.strokeRect(x + 7, HEADER + 7, LEFT - 14, HEIGHT - HEADER - 14)
  for (const x of [LEFT / 2, WIDTH - LEFT / 2])
    label(context, {
      x,
      y: HEIGHT * 0.4,
      colour: SEEN,
      size: 50,
      lines: ['Stays visible', 'Put what matters', 'in your picture here'],
    })

  // What a phone shows: a strip as tall as the picture, around the part that is kept in view.
  const strip = (HEIGHT * PHONE.width) / PHONE.height
  const phoneLeft = ((WIDTH - strip) * look.backgroundX) / 100
  context.setLineDash([10, 10])
  context.lineWidth = 5
  context.strokeStyle = INK
  context.beginPath()
  context.roundRect(phoneLeft, 10, strip, HEIGHT - 20, 44)
  context.stroke()
  context.setLineDash([])

  const middle = WIDTH / 2
  const menuBar = phoneLeft + strip / 2 > middle ? LEFT / 2 : WIDTH - LEFT / 2
  label(context, { x: menuBar, y: HEADER * 0.66, colour: INK, size: 32, lines: ['Menu bar: lightly covered'] })

  const covered =
    column === 'none'
      ? [
          'Partly covered by the page',
          'Your panels lie here, with the picture between them.',
          'Keep it calm enough to read on.',
        ]
      : [
          'Covered by the page',
          'Text and panels sit here. Keep this part calm:',
          'colour, texture or the quiet middle of your picture.',
        ]
  label(context, { x: middle, y: HEIGHT * 0.3, colour: INK, size: 72, lines: covered })

  label(context, {
    x: phoneLeft + strip / 2,
    y: HEIGHT * 0.66,
    colour: INK,
    size: 44,
    lines: ['Dotted outline: what a phone shows', 'The page covers nearly all of it there.'],
  })

  const notes = [
    `Background template for ${NAMES[column]} · ${WIDTH} x ${HEIGHT} pixels`,
    'Paint on a layer above this one, then hide this layer before saving.',
  ]
  if (look.backgroundZoom !== 100)
    notes.push(
      `Drawn for a picture that is not zoomed in. Yours is at ${look.backgroundZoom}%, which shows less of its edges.`,
    )
  label(context, { x: middle, y: HEIGHT - 60 - notes.length * 40, colour: '#5b5368', size: 28, lines: notes })
}

/** Draws the template for these settings and hands it to the browser as a download. */
export async function downloadTemplate(look: Look): Promise<void> {
  const canvas = document.createElement('canvas')
  canvas.width = WIDTH
  canvas.height = HEIGHT
  const context = canvas.getContext('2d')
  if (!context) throw new Error('This browser cannot draw pictures.')
  draw(context, look)

  const picture = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/png'))
  if (!picture) throw new Error('The template could not be made.')

  const link = document.createElement('a')
  link.href = URL.createObjectURL(picture)
  link.download = 'background-template.png'
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 10_000)
}
