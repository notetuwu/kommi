// Draws public/background-template.png: the guide artists paint their background picture over.
// It marks which parts of a wide screen the page's panels cover. Run again if the page width changes:
//   npx tsx scripts/make-template.ts
import sharp from 'sharp'

// A 1920 pixel wide screen, drawn at 2560 x 1440 so the picture made from it is sharp.
const W = 2560
const H = 1440
const SCALE = W / 1920
const HEADER = Math.round(64 * SCALE)
const COLUMN = Math.round(1120 * SCALE) // the widest the page content gets
const LEFT = Math.round((W - COLUMN) / 2)
const SIDE = LEFT

const text = (x: number, y: number, size: number, body: string, fill = '#2b2530', weight = 600) =>
  `<text x="${x}" y="${y}" font-family="Segoe UI, DejaVu Sans, Arial, sans-serif" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="middle">${body}</text>`

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
  <defs>
    <pattern id="hatch" width="28" height="28" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
      <rect width="28" height="28" fill="#e9e3ee"/>
      <rect width="10" height="28" fill="#d9d0e2"/>
    </pattern>
  </defs>
  <rect width="${W}" height="${H}" fill="#f6fbf4"/>
  <rect x="0" y="0" width="${W}" height="${HEADER}" fill="url(#hatch)"/>
  <rect x="${LEFT}" y="${HEADER}" width="${COLUMN}" height="${H - HEADER}" fill="url(#hatch)"/>
  <rect x="${LEFT}" y="${HEADER}" width="${COLUMN}" height="${H - HEADER}" fill="none" stroke="#8d7aa3" stroke-width="4" stroke-dasharray="18 12"/>
  <rect x="6" y="${HEADER + 6}" width="${SIDE - 12}" height="${H - HEADER - 12}" fill="none" stroke="#4f9a6c" stroke-width="6"/>
  <rect x="${LEFT + COLUMN + 6}" y="${HEADER + 6}" width="${SIDE - 12}" height="${H - HEADER - 12}" fill="none" stroke="#4f9a6c" stroke-width="6"/>

  ${text(W / 2, HEADER / 2 + 12, 32, 'Menu bar: lightly covered')}
  ${text(W / 2, 560, 72, 'Covered by the page')}
  ${text(W / 2, 640, 38, 'Text and panels sit here. Keep this part calm:', '#2b2530', 400)}
  ${text(W / 2, 692, 38, 'colour, texture or the quiet middle of your picture.', '#2b2530', 400)}
  ${text(W / 2, 860, 34, 'On phones and small windows the page covers almost everything.', '#5c5266', 400)}
  ${text(W / 2, 908, 34, 'Wider screens show more of the sides than this.', '#5c5266', 400)}
  ${text(SIDE / 2, 600, 52, 'Stays visible', '#2f6e49')}
  ${text(SIDE / 2, 660, 30, 'Put what matters', '#2f6e49', 400)}
  ${text(SIDE / 2, 700, 30, 'in your picture here', '#2f6e49', 400)}
  ${text(W - SIDE / 2, 600, 52, 'Stays visible', '#2f6e49')}
  ${text(W - SIDE / 2, 660, 30, 'Put what matters', '#2f6e49', 400)}
  ${text(W - SIDE / 2, 700, 30, 'in your picture here', '#2f6e49', 400)}
  ${text(W / 2, H - 60, 30, `Background template · ${W} x ${H} pixels · paint on a layer above this one, then hide this layer before saving`, '#5c5266', 400)}
</svg>`

await sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toFile('public/background-template.png')
console.log('public/background-template.png written')
