import { CARD, type CardLook, stampSpots } from '../../shared/types'
import { label, stripes } from '../look/template-parts'
import { rewardLabel } from './rewards'

/* The guide an artist paints their loyalty card over. It is drawn from their own settings: every circle
   sits exactly where the page puts a stamp, and the rewards are named on theirs. */

const SCALE = 2
const WIDTH = CARD.width * SCALE
const HEIGHT = CARD.height * SCALE
/** The page rounds the card's corners like a bank card's. */
const CORNER = 0.045 * WIDTH
const FONT = '"Segoe UI", system-ui, sans-serif'
const INK = '#2a2433'
const REWARD = '#b4507a'

function text(context: CanvasRenderingContext2D, words: string, x: number, y: number, size: number, colour: string) {
  context.font = `600 ${size}px ${FONT}`
  context.textAlign = 'center'
  context.textBaseline = 'middle'
  context.fillStyle = colour
  context.fillText(words, x, y)
  context.textBaseline = 'alphabetic'
}

function draw(context: CanvasRenderingContext2D, look: CardLook, currency: string) {
  context.fillStyle = '#f7f4fa'
  context.fillRect(0, 0, WIDTH, HEIGHT)

  // What lies outside the rounded corners is cut off on the page.
  context.save()
  context.beginPath()
  context.rect(0, 0, WIDTH, HEIGHT)
  context.roundRect(0, 0, WIDTH, HEIGHT, CORNER)
  context.fillStyle = '#d6cee2'
  context.fill('evenodd')
  context.restore()

  // The writing at the top, when the card shows its name.
  if (look.showName) {
    context.fillStyle = stripes(context)
    context.fillRect(0.06 * WIDTH, 0.065 * HEIGHT, 0.56 * WIDTH, 0.22 * HEIGHT)
    label(context, {
      x: 0.34 * WIDTH,
      y: 0.165 * HEIGHT,
      colour: INK,
      size: 40,
      lines: ['The card name and your name', 'are written here. Keep it calm.'],
    })
  }

  // From the second card on, its number sits in the top right corner.
  context.fillStyle = stripes(context)
  context.fillRect(0.8 * WIDTH, 0.06 * HEIGHT, 0.14 * WIDTH, 0.09 * HEIGHT)
  text(context, 'Card 2, 3 …', 0.87 * WIDTH, 0.105 * HEIGHT, 24, INK)

  for (const [at, spot] of stampSpots(look.size, look.showName).entries()) {
    const reward = look.rewards.find((one) => one.at === at + 1)
    const [x, y, r] = [spot.x * SCALE, spot.y * SCALE, spot.r * SCALE]

    context.setLineDash([14, 10])
    context.lineWidth = 6
    context.strokeStyle = reward ? REWARD : INK
    context.beginPath()
    context.arc(x, y, r, 0, Math.PI * 2)
    context.stroke()
    context.setLineDash([])

    text(context, String(at + 1), x, y, r * 0.8, reward ? REWARD : INK)
    if (reward) text(context, rewardLabel(reward, currency).slice(0, 28), x, y + r + 26, 22, REWARD)
  }

  const notes = [
    `Loyalty card template · ${WIDTH} x ${HEIGHT} pixels · ${look.size} points`,
    'Stamps cover the dashed circles. Paint on a layer above this one, then hide this layer before saving.',
  ]
  context.font = `400 22px ${FONT}`
  context.fillStyle = '#5b5368'
  context.textAlign = 'center'
  notes.forEach((note, row) => {
    context.fillText(note, WIDTH / 2, HEIGHT - 52 + row * 30)
  })
}

/** Draws the template for this card and hands it to the browser as a download. */
export async function downloadCardTemplate(look: CardLook, currency: string): Promise<void> {
  const canvas = document.createElement('canvas')
  canvas.width = WIDTH
  canvas.height = HEIGHT
  const context = canvas.getContext('2d')
  if (!context) throw new Error('This browser cannot draw pictures.')
  draw(context, look, currency)

  const picture = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/png'))
  if (!picture) throw new Error('The template could not be made.')

  const link = document.createElement('a')
  link.href = URL.createObjectURL(picture)
  link.download = 'loyalty-card-template.png'
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 10_000)
}
