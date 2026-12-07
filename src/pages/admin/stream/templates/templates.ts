import { STREAM_FORMATS } from '../../../../../shared/types'
import type { Part } from './presets'

export interface Template {
  name: string
  about: string
  width: number
  height: number
  parts: Part[]
}

const [wide, phone] = STREAM_FORMATS
const wideSize = { width: wide.width, height: wide.height }
const phoneSize = { width: phone.width, height: phone.height }
/** What belongs together moves together. */
const grouped = (group: string, parts: Part[]): Part[] => parts.map((part) => ({ ...part, group }))

/** A panel with the piece, its stage and a bar. */
const nowDrawing = (x: number, y: number, w: number): Part[] =>
  grouped('now', [
    { kind: 'box', x, y, w, h: 180, backgroundAlpha: 80, radius: 24 },
    { kind: 'text', x: x + 40, y: y + 25, w: w - 80, h: 36, size: 26, weight: 600, text: 'Now drawing · {status}' },
    { kind: 'text', x: x + 40, y: y + 62, w: w - 80, h: 64, size: 48, text: '{title}' },
    { kind: 'progress', x: x + 40, y: y + 138, w: w - 80, h: 18, radius: 9 },
  ])

/** What the groups above are called. */
export const GROUP_NAMES = [
  { id: 'now', name: 'Now drawing' },
  { id: 'queue', name: 'Queue' },
  { id: 'order', name: 'Order' },
]

const queue = (x: number, y: number, w: number): Part[] =>
  grouped('queue', [
    { kind: 'text', x, y, w, h: 60, size: 40, text: 'Queue' },
    { kind: 'queue', x, y: y + 70, w, h: 320 },
  ])

const backdrop = (size: { width: number; height: number }): Part => ({
  kind: 'box',
  locked: true,
  x: 0,
  y: 0,
  w: size.width,
  h: size.height,
  backgroundAlpha: 100,
  radius: 0,
})

/** Ready-made layouts to start from. On a phone, the top is free: chat and buttons cover the bottom. */
export const TEMPLATES: Template[] = [
  { name: 'Now drawing', about: 'What you are working on, in a corner', ...wideSize, parts: nowDrawing(60, 840, 820) },
  {
    name: 'Queue and QR code',
    about: 'Who is next, and a code to order',
    ...wideSize,
    parts: [
      ...queue(1300, 60, 560),
      ...grouped('order', [
        { kind: 'qr', x: 1620, y: 780 },
        { kind: 'text', x: 1120, y: 780, w: 470, h: 240, size: 38, align: 'right', text: 'Commissions {open}' },
      ]),
    ],
  },
  {
    name: 'Break screen',
    about: 'Covers everything while you are away',
    ...wideSize,
    parts: [
      backdrop(wideSize),
      { kind: 'text', x: 260, y: 360, w: 1400, h: 160, size: 120, align: 'center', text: 'Back soon', shadow: false },
      { kind: 'text', x: 260, y: 540, w: 1400, h: 70, size: 44, weight: 500, align: 'center', text: '{site}' },
    ],
  },
  { name: 'Phone: now drawing', about: 'For TikTok, at the top', ...phoneSize, parts: nowDrawing(60, 220, 960) },
  {
    name: 'Phone: queue',
    about: 'For TikTok, with the piece above',
    ...phoneSize,
    parts: [...nowDrawing(60, 220, 960), ...queue(60, 440, 960)],
  },
  { name: 'Empty', about: 'Start from nothing', ...wideSize, parts: [] },
]
