import { type BlockKind, STREAM_HEIGHT, STREAM_WIDTH, type StreamBlock } from '../../../../shared/types'

export const newId = () => Math.random().toString(36).slice(2, 10) || 'a'

const base = (accent: string): Omit<StreamBlock, 'id' | 'kind'> => ({
  x: 100,
  y: 100,
  w: 600,
  h: 90,
  text: '',
  font: '',
  size: 44,
  weight: 700,
  align: 'left',
  valign: 'middle',
  color: '#ffffff',
  accent,
  background: '#151218',
  backgroundAlpha: 0,
  border: 0,
  borderColor: '#ffffff',
  radius: 18,
  padding: 0,
  shadow: false,
  opacity: 100,
  animation: 'none',
  steps: false,
  count: 5,
  cover: true,
  picture: '',
  link: '',
})

export const KIND_LABEL: Record<BlockKind, string> = {
  text: 'Text',
  progress: 'Progress',
  queue: 'Queue',
  preview: 'Current picture',
  picture: 'Your own picture',
  qr: 'QR code',
  box: 'Box',
}

const START: Record<BlockKind, Partial<StreamBlock>> = {
  text: { text: 'Now drawing: {title}', shadow: true, w: 900 },
  progress: { w: 700, h: 26, radius: 13 },
  queue: { w: 620, h: 340, size: 34, weight: 600, valign: 'top', padding: 24, backgroundAlpha: 75 },
  preview: { w: 420, h: 420 },
  picture: { w: 420, h: 420, cover: false },
  qr: { w: 240, h: 240, color: '#151218', background: '#ffffff', backgroundAlpha: 100, padding: 8 },
  box: { w: 620, h: 220, backgroundAlpha: 75 },
}

/** A new block in the middle of the canvas. */
export function makeBlock(kind: BlockKind, accent: string): StreamBlock {
  const block = { ...base(accent), ...START[kind], id: newId(), kind }
  return {
    ...block,
    x: Math.round((STREAM_WIDTH - block.w) / 2),
    y: Math.round((STREAM_HEIGHT - block.h) / 2),
  }
}

type Part = Partial<StreamBlock> & { kind: BlockKind }
const PANEL: Part = { kind: 'box', x: 60, y: 840, w: 820, h: 180, backgroundAlpha: 80, radius: 24 }

/** Ready-made layouts to start from. */
export const TEMPLATES: { name: string; parts: Part[] }[] = [
  {
    name: 'Now drawing',
    parts: [
      PANEL,
      { kind: 'text', x: 100, y: 865, w: 740, h: 36, size: 26, weight: 600, text: 'Now drawing · {status}' },
      { kind: 'text', x: 100, y: 902, w: 740, h: 64, size: 48, text: '{title}' },
      { kind: 'progress', x: 100, y: 978, w: 740, h: 18, radius: 9 },
    ],
  },
  {
    name: 'Queue and QR code',
    parts: [
      { kind: 'text', x: 1300, y: 60, w: 560, h: 60, size: 40, text: 'Queue', shadow: true },
      { ...START.queue, kind: 'queue', x: 1300, y: 130, w: 560, h: 340 },
      { ...START.qr, kind: 'qr', x: 1620, y: 780 },
      {
        kind: 'text',
        x: 1120,
        y: 780,
        w: 470,
        h: 240,
        size: 38,
        align: 'right',
        text: 'Commissions {open}',
        shadow: true,
      },
    ],
  },
  {
    name: 'Break screen',
    parts: [
      { kind: 'box', x: 0, y: 0, w: 1920, h: 1080, backgroundAlpha: 100, radius: 0 },
      { kind: 'text', x: 260, y: 360, w: 1400, h: 160, size: 120, align: 'center', text: 'Back soon' },
      { kind: 'text', x: 260, y: 540, w: 1400, h: 70, size: 44, weight: 500, align: 'center', text: '{site}' },
      { kind: 'progress', x: 610, y: 680, w: 700, h: 20, radius: 10 },
    ],
  },
  { name: 'Empty', parts: [] },
]

export const fromTemplate = (parts: Part[], accent: string): StreamBlock[] =>
  parts.map((part) => ({ ...base(accent), ...part, id: newId() }))
